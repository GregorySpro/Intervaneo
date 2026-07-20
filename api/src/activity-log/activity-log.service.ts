import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivityLogService {
  constructor(private prisma: PrismaService) {}

  log(
    tenantId: string,
    userId: string,
    action: string,
    entity?: string,
    entityId?: string,
    meta?: Record<string, unknown>,
  ): void {
    void this.prisma.activityLog.create({
      data: { tenantId, userId, action, entity, entityId, meta },
    });
  }

  findAll(tenantId: string, page = 1, limit = 50) {
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;
    return this.prisma.activityLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, role: true },
        },
      },
    });
  }
}
