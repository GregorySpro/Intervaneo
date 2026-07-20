import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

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

  create(tenantId: string, dto: CreateClientDto) {
    return this.prisma.client.create({ data: { ...dto, tenantId } });
  }

  async update(tenantId: string, id: string, dto: UpdateClientDto) {
    const client = await this.prisma.client.findFirst({ where: { id, tenantId } });
    if (!client) throw new NotFoundException('Client introuvable');
    return this.prisma.client.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    const client = await this.prisma.client.findFirst({ where: { id, tenantId } });
    if (!client) throw new NotFoundException('Client introuvable');
    await this.prisma.client.delete({ where: { id } });
    return { deleted: id };
  }
}
