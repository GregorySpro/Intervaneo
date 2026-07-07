import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, search?: string) {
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
}
