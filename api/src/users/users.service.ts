import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InviteUserDto } from './dto/invite-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtPayload } from '../common/types/jwt-payload.type';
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
  constructor(private prisma: PrismaService) {}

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

  async invite(tenantId: string, dto: InviteUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { tenantId_email: { tenantId, email: dto.email } },
    });
    if (exists) throw new ConflictException('Email déjà utilisé dans cette entreprise');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.user.create({
      data: { ...dto, tenantId, passwordHash },
      select: USER_SELECT,
    });
  }

  async update(tenantId: string, userId: string, dto: UpdateUserDto) {
    await this.assertBelongsToTenant(tenantId, userId);
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: USER_SELECT,
    });
  }

  private async assertBelongsToTenant(tenantId: string, userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
  }
}
