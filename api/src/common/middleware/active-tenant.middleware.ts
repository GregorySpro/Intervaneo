import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

// Routes exempt from tenant suspension check
const EXEMPT_PATHS = ['/api/v1/auth/', '/api/v1/stripe/webhook', '/api/v1/billing/'];

@Injectable()
export class ActiveTenantMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    // Skip if route is exempt
    if (EXEMPT_PATHS.some((p) => req.path.startsWith(p.replace('/api/v1', '')))) {
      return next();
    }

    // Skip if no tenantId on the JWT (not yet authenticated or public route)
    const tenantId: string | undefined = (req as Request & { user?: { tenantId?: string } }).user?.tenantId;
    if (!tenantId) return next();

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { isActive: true },
    });

    if (tenant && !tenant.isActive) {
      throw new HttpException('Account suspended. Please update your billing information.', HttpStatus.PAYMENT_REQUIRED);
    }

    next();
  }
}
