import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { InterventionsGateway } from '../gateway/interventions.gateway';
import { TranslationService } from '../translation/translation.service';
import { NotificationService } from '../notification/notification.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CreateInterventionDto } from './dto/create-intervention.dto';
import { UpdateInterventionDto } from './dto/update-intervention.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { Role, InterventionStatus, Prisma } from '@prisma/client';

// Status transitions allowed per role
const ALLOWED_TRANSITIONS: Record<InterventionStatus, InterventionStatus[]> = {
  [InterventionStatus.PLANNED]: [InterventionStatus.ON_ROUTE, InterventionStatus.CANCELLED],
  [InterventionStatus.ON_ROUTE]: [InterventionStatus.IN_PROGRESS, InterventionStatus.CANCELLED],
  [InterventionStatus.IN_PROGRESS]: [InterventionStatus.COMPLETED, InterventionStatus.CANCELLED],
  [InterventionStatus.COMPLETED]: [],
  [InterventionStatus.CANCELLED]: [],
};

const INTERVENTION_INCLUDE = {
  technician: { select: { id: true, firstName: true, lastName: true, phone: true } },
  client: { select: { id: true, name: true, email: true, phone: true, company: true } },
  address: true,
  photos: { orderBy: { createdAt: 'asc' as const } },
  statusLogs: {
    include: { changedBy: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
};

@Injectable()
export class InterventionsService {
  constructor(
    private prisma: PrismaService,
    private gateway: InterventionsGateway,
    private translation: TranslationService,
    private notification: NotificationService,
    private activityLog: ActivityLogService,
  ) {}

  findAll(
    tenantId: string,
    filters: { status?: InterventionStatus; technicianId?: string; page?: number; limit?: number },
  ) {
    const take = Math.min(filters.limit ?? 200, 500);
    const skip = ((filters.page ?? 1) - 1) * take;
    return this.prisma.intervention.findMany({
      where: {
        tenantId,
        ...(filters.status && { status: filters.status }),
        ...(filters.technicianId && { technicianId: filters.technicianId }),
      },
      include: {
        technician: { select: { id: true, firstName: true, lastName: true } },
        client: { select: { id: true, name: true, company: true } },
        address: { select: { city: true, street: true } },
      },
      orderBy: { scheduledAt: 'asc' },
      take,
      skip,
    });
  }

  async findOne(tenantId: string, id: string, user: JwtPayload) {
    const intervention = await this.prisma.intervention.findFirst({
      where: { id, tenantId },
      include: INTERVENTION_INCLUDE,
    });
    if (!intervention) throw new NotFoundException('Intervention introuvable');

    // Technician can only see their own interventions
    if (user.role === Role.TECHNICIAN && intervention.technicianId !== user.sub) {
      throw new ForbiddenException();
    }

    return intervention;
  }

  async create(tenantId: string, dto: CreateInterventionDto, userId: string) {
    const { address, ...data } = dto;

    const intervention = await this.prisma.intervention.create({
      data: {
        ...data,
        tenantId,
        scheduledAt: new Date(data.scheduledAt),
        ...(address && { address: { create: address } }),
        statusLogs: {
          create: {
            toStatus: InterventionStatus.PLANNED,
            changedById: userId,
          },
        },
      },
      include: INTERVENTION_INCLUDE,
    });

    const i18n = await this.translation.translateIntervention(
      intervention.title,
      intervention.description,
    );

    this.activityLog.log(tenantId, userId, 'intervention.created', 'intervention', intervention.id, { title: intervention.title });

    if (!i18n) return intervention;

    return this.prisma.intervention.update({
      where: { id: intervention.id },
      data: {
        titleI18n: i18n.titleI18n as Prisma.InputJsonValue,
        ...(i18n.descriptionI18n && {
          descriptionI18n: i18n.descriptionI18n as Prisma.InputJsonValue,
        }),
      },
      include: INTERVENTION_INCLUDE,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateInterventionDto, user: JwtPayload) {
    const intervention = await this.prisma.intervention.findFirst({ where: { id, tenantId } });
    if (!intervention) throw new NotFoundException('Intervention introuvable');
    if (user.role === Role.TECHNICIAN) throw new ForbiddenException();

    const { address, ...data } = dto;

    const updated = await this.prisma.intervention.update({
      where: { id },
      data: {
        ...data,
        ...(data.scheduledAt && { scheduledAt: new Date(data.scheduledAt) }),
        ...(address && {
          address: {
            upsert: {
              create: { street: address.street ?? '', city: address.city ?? '', postalCode: address.postalCode ?? '', country: address.country },
              update: address,
            },
          },
        }),
      },
      include: INTERVENTION_INCLUDE,
    });

    if (data.title || data.description) {
      const i18n = await this.translation.translateIntervention(
        updated.title,
        updated.description,
      );
      if (i18n) {
        return this.prisma.intervention.update({
          where: { id },
          data: {
            titleI18n: i18n.titleI18n as Prisma.InputJsonValue,
            ...(i18n.descriptionI18n && { descriptionI18n: i18n.descriptionI18n as Prisma.InputJsonValue }),
          },
          include: INTERVENTION_INCLUDE,
        });
      }
    }

    return updated;
  }

  async remove(tenantId: string, id: string, user: JwtPayload) {
    if (user.role === Role.TECHNICIAN) throw new ForbiddenException();
    const intervention = await this.prisma.intervention.findFirst({ where: { id, tenantId } });
    if (!intervention) throw new NotFoundException('Intervention introuvable');
    await this.prisma.intervention.delete({ where: { id } });
    this.activityLog.log(tenantId, user.sub, 'intervention.deleted', 'intervention', id, { title: intervention.title });
    return { deleted: id };
  }

  async changeStatus(
    tenantId: string,
    id: string,
    dto: ChangeStatusDto,
    user: JwtPayload,
  ) {
    const intervention = await this.prisma.intervention.findFirst({
      where: { id, tenantId },
    });
    if (!intervention) throw new NotFoundException('Intervention introuvable');

    // Technician can only update their own
    if (user.role === Role.TECHNICIAN && intervention.technicianId !== user.sub) {
      throw new ForbiddenException();
    }

    const allowed = ALLOWED_TRANSITIONS[intervention.status];
    if (!allowed.includes(dto.status)) {
      throw new ForbiddenException(
        `Transition ${intervention.status} → ${dto.status} non autorisée`,
      );
    }

    const updated = await this.prisma.intervention.update({
      where: { id },
      data: {
        status: dto.status,
        statusLogs: {
          create: {
            fromStatus: intervention.status,
            toStatus: dto.status,
            note: dto.note,
            changedById: user.sub,
          },
        },
      },
      include: INTERVENTION_INCLUDE,
    });

    this.activityLog.log(tenantId, user.sub, 'intervention.status_changed', 'intervention', id, { from: intervention.status, to: dto.status });

    // Broadcast via Socket.io
    this.gateway.broadcastStatusChange(tenantId, updated);

    // Client email notifications (fire-and-forget)
    const client = updated.client;
    const technician = updated.technician;
    if (client?.email && technician) {
      const notifPayload = {
        clientEmail: client.email,
        clientName: client.name,
        interventionTitle: updated.title,
        technicianName: `${technician.firstName} ${technician.lastName}`,
        scheduledAt: updated.scheduledAt,
        address: updated.address,
      };
      if (dto.status === InterventionStatus.ON_ROUTE) {
        void this.notification.notifyOnRoute(notifPayload);
      } else if (dto.status === InterventionStatus.COMPLETED) {
        void this.notification.notifyCompleted(notifPayload);
      } else if (dto.status === InterventionStatus.CANCELLED) {
        void this.notification.notifyCancelled(notifPayload);
      }
    }

    return updated;
  }

  async addPhotos(tenantId: string, id: string, user: JwtPayload, filenames: string[]) {
    const intervention = await this.prisma.intervention.findFirst({ where: { id, tenantId } });
    if (!intervention) throw new NotFoundException();
    if (user.role === Role.TECHNICIAN && intervention.technicianId !== user.sub) throw new ForbiddenException();

    const baseUrl = process.env.API_BASE_URL ?? 'http://localhost:3000';
    await this.prisma.interventionPhoto.createMany({
      data: filenames.map((filename) => ({
        interventionId: id,
        url: `${baseUrl}/uploads/${filename}`,
        uploadedById: user.sub,
      })),
    });

    return this.prisma.intervention.findFirst({ where: { id, tenantId }, include: INTERVENTION_INCLUDE });
  }

  async deletePhoto(tenantId: string, id: string, photoId: string, user: JwtPayload) {
    const intervention = await this.prisma.intervention.findFirst({ where: { id, tenantId } });
    if (!intervention) throw new NotFoundException();
    if (user.role === Role.TECHNICIAN && intervention.technicianId !== user.sub) throw new ForbiddenException();

    const photo = await this.prisma.interventionPhoto.findUnique({ where: { id: photoId } });
    if (!photo || photo.interventionId !== id) throw new NotFoundException();

    await this.prisma.interventionPhoto.delete({ where: { id: photoId } });

    const filename = photo.url.split('/uploads/').pop();
    if (filename) {
      const filePath = join(process.cwd(), 'uploads', filename);
      unlink(filePath).catch(() => undefined);
    }

    return { deleted: photoId };
  }

  async saveSignature(tenantId: string, id: string, user: JwtPayload, filename: string) {
    const intervention = await this.prisma.intervention.findFirst({ where: { id, tenantId } });
    if (!intervention) throw new NotFoundException();
    if (user.role === Role.TECHNICIAN && intervention.technicianId !== user.sub) throw new ForbiddenException();

    const baseUrl = process.env.API_BASE_URL ?? 'http://localhost:3000';
    const signatureUrl = `${baseUrl}/uploads/${filename}`;

    return this.prisma.intervention.update({
      where: { id },
      data: { signatureUrl },
      include: INTERVENTION_INCLUDE,
    });
  }
}
