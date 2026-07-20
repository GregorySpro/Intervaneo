import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    private prisma: PrismaService,
    private activityLog: ActivityLogService,
  ) {}

  findAll(tenantId: string, search?: string, page?: number, limit?: number) {
    const take = Math.min(limit ?? 200, 500);
    const skip = ((page ?? 1) - 1) * take;
    return this.prisma.client.findMany({
      where: {
        tenantId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { company: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { name: 'asc' },
      take,
      skip,
    });
  }

  async findOne(tenantId: string, id: string) {
    const client = await this.prisma.client.findFirst({
      where: { id, tenantId },
      include: {
        interventions: {
          select: { id: true, title: true, status: true, scheduledAt: true },
          orderBy: { scheduledAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!client) throw new NotFoundException('Client introuvable');
    return client;
  }

  async create(tenantId: string, userId: string, dto: CreateClientDto) {
    const client = await this.prisma.client.create({ data: { ...dto, tenantId } });
    this.activityLog.log(tenantId, userId, 'client.created', 'client', client.id, { name: client.name });
    return client;
  }

  async update(tenantId: string, userId: string, id: string, dto: UpdateClientDto) {
    const client = await this.prisma.client.findFirst({ where: { id, tenantId } });
    if (!client) throw new NotFoundException('Client introuvable');
    const updated = await this.prisma.client.update({ where: { id }, data: dto });
    this.activityLog.log(tenantId, userId, 'client.updated', 'client', id, { name: client.name });
    return updated;
  }

  async remove(tenantId: string, userId: string, id: string) {
    const client = await this.prisma.client.findFirst({ where: { id, tenantId } });
    if (!client) throw new NotFoundException('Client introuvable');
    await this.prisma.client.delete({ where: { id } });
    this.activityLog.log(tenantId, userId, 'client.deleted', 'client', id, { name: client.name });
    return { deleted: id };
  }
}
