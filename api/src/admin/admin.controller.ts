import {
  Controller, Get, Patch, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';
import { Plan } from '@prisma/client';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('metrics')
  getMetrics() {
    return this.admin.getMetrics();
  }

  @Get('tenants')
  listTenants(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.admin.listTenants(
      page ? parseInt(page) : 1,
      limit ? Math.min(parseInt(limit), 100) : 20,
    );
  }

  @Get('tenants/:id')
  getTenant(@Param('id') id: string) {
    return this.admin.getTenant(id);
  }

  @Patch('tenants/:id/plan')
  updatePlan(@Param('id') id: string, @Body('plan') plan: Plan) {
    return this.admin.updateTenantPlan(id, plan);
  }

  @Patch('tenants/:id/active')
  setActive(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.admin.setTenantActive(id, isActive);
  }
}
