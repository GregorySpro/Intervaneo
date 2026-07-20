import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  phone: true,
  isActive: true,
  createdAt: true,
};

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private activityLog: ActivityLogService,
  ) {}

  async findMe(user: JwtPayload) {
    const found = await this.prisma.user.findUnique({
      where: { id: user.sub },
      select: USER_SELECT,
    });
    if (!found) throw new NotFoundException('Utilisateur introuvable');
    return found;
  }

  async findAll(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: USER_SELECT,
      orderBy: { lastName: 'asc' },
    });
  }

  async invite(tenantId: string, invitedById: string, dto: InviteUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId, email: dto.email } },
    });
    if (exists) throw new ConflictException('Email déjà utilisé dans cette entreprise');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { ...dto, tenantId, passwordHash },
      select: USER_SELECT,
    });
    this.activityLog.log(tenantId, invitedById, 'user.invited', 'user', user.id, { email: dto.email, role: dto.role });
    return user;
  }

  async update(tenantId: string, userId: string, dto: UpdateUserDto) {
    await this.assertBelongsToTenant(tenantId, userId);
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: USER_SELECT,
    });
  }

  async exportMe(user: JwtPayload) {
    const profile = await this.prisma.user.findUnique({
      where: { id: user.sub },
      select: USER_SELECT,
    });
    const interventions = await this.prisma.intervention.findMany({
      where: { tenantId: user.tenantId, technicianId: user.sub },
      include: { address: true, client: { select: { id: true, name: true, email: true } } },
      orderBy: { scheduledAt: 'desc' },
    });
    const statusLogs = await this.prisma.interventionStatusLog.findMany({
      where: { changedById: user.sub },
      orderBy: { createdAt: 'desc' },
    });
    return {
      profile,
      interventions,
      statusLogs,
      exportedAt: new Date().toISOString(),
    };
  }

  async deleteMe(user: JwtPayload) {
    const activeCount = await this.prisma.intervention.count({
      where: {
        tenantId: user.tenantId,
        technicianId: user.sub,
        status: { in: ['PLANNED', 'ON_ROUTE', 'IN_PROGRESS'] },
      },
    });
    if (activeCount > 0) {
      throw new ConflictException(
        'Vous avez des interventions en cours. Réassignez-les avant de supprimer votre compte.',
      );
    }

    if (user.role === Role.MANAGER) {
      const otherManagers = await this.prisma.user.count({
        where: { tenantId: user.tenantId, role: Role.MANAGER, id: { not: user.sub } },
      });
      if (otherManagers === 0) {
        throw new ConflictException(
          'Vous êtes le seul gestionnaire. Invitez un autre gestionnaire avant de supprimer votre compte.',
        );
      }
    }

    await this.prisma.user.delete({ where: { id: user.sub } });
    return { deleted: true };
  }

  private async assertBelongsToTenant(tenantId: string, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
  }
}
