import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class AdminGuard implements CanActivate {
  private readonly adminKey: string;

  constructor(config: ConfigService) {
    this.adminKey = config.getOrThrow<string>('ADMIN_API_KEY');
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const key = req.headers['x-admin-key'];
    if (!key || key !== this.adminKey) {
      throw new UnauthorizedException('Invalid admin key');
    }
    return true;
  }
}
