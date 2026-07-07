import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Plan } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async listTenants(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [tenants, total] = await Promise.all([
      this.prisma.tenant.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { users: true, interventions: true } },
        },
      }),
      this.prisma.tenant.count(),
    ]);
    return { tenants, total, page, limit };
  }

  async getTenant(id: string) {
    return this.prisma.tenant.findUniqueOrThrow({
      where: { id },
      include: {
        _count: { select: { users: true, interventions: true, clients: true } },
      },
    });
  }

  async updateTenantPlan(id: string, plan: Plan) {
    return this.prisma.tenant.update({ where: { id }, data: { plan } });
  }

  async setTenantActive(id: string, isActive: boolean) {
    return this.prisma.tenant.update({ where: { id }, data: { isActive } });
  }

  async getMetrics() {
    const [
      totalTenants,
      activeTenants,
      byPlan,
      recentTenants,
    ] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { isActive: true } }),
      this.prisma.tenant.groupBy({ by: ['plan'], _count: { id: true } }),
      this.prisma.tenant.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, plan: true, isActive: true, createdAt: true },
      }),
    ]);

    // Simplified MRR: PRO=$79, ENTERPRISE=$199
    const PLAN_PRICE: Record<string, number> = { STARTER: 0, PRO: 79, ENTERPRISE: 199 };
    const mrr = byPlan.reduce((sum, g) => sum + (PLAN_PRICE[g.plan] ?? 0) * g._count.id, 0);

    return {
      totalTenants,
      activeTenants,
      mrr,
      byPlan: byPlan.map((g) => ({ plan: g.plan, count: g._count.id })),
      recentTenants,
    };
  }
}
