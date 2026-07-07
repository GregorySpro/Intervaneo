import { IsEnum, IsOptional, IsString } from 'class-validator';
import { InterventionStatus } from '@prisma/client';

export class ChangeStatusDto {
  @IsEnum(InterventionStatus)
  status: InterventionStatus;

  @IsOptional()
  @IsString()
  note?: string;
}
