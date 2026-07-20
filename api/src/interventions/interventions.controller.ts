import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { InterventionsService } from './interventions.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { CreateInterventionDto } from './dto/create-intervention.dto';
import { UpdateInterventionDto } from './dto/update-intervention.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { InterventionStatus, Role } from '@prisma/client';

const UPLOADS_DIR = join(process.cwd(), 'uploads');
if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });

const imageStorage = diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

const imageFilter = (_req: unknown, file: Express.Multer.File, cb: (e: Error | null, ok: boolean) => void) => {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new BadRequestException('Only image files are allowed'), false);
};

@Controller('interventions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InterventionsController {
  constructor(private interventionsService: InterventionsService) {}

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('status') status?: InterventionStatus,
    @Query('technicianId') technicianId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const resolvedTechnicianId =
      user.role === Role.TECHNICIAN ? user.sub : technicianId;

    return this.interventionsService.findAll(user.tenantId, {
      status,
      technicianId: resolvedTechnicianId,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.interventionsService.findOne(user.tenantId, id, user);
  }

  @Post()
  @Roles(Role.MANAGER)
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateInterventionDto) {
    return this.interventionsService.create(user.tenantId, dto, user.sub);
  }

  @Patch(':id')
  @Roles(Role.MANAGER)
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateInterventionDto,
  ) {
    return this.interventionsService.update(user.tenantId, id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.MANAGER)
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.interventionsService.remove(user.tenantId, id, user);
  }

  @Patch(':id/status')
  changeStatus(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
  ) {
    return this.interventionsService.changeStatus(user.tenantId, id, dto, user);
  }

  @Post(':id/photos')
  @UseInterceptors(FilesInterceptor('photos', 10, { storage: imageStorage, fileFilter: imageFilter }))
  uploadPhotos(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) throw new BadRequestException('No files uploaded');
    return this.interventionsService.addPhotos(user.tenantId, id, user, files.map((f) => f.filename));
  }

  @Delete(':id/photos/:photoId')
  deletePhoto(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('photoId') photoId: string,
  ) {
    return this.interventionsService.deletePhoto(user.tenantId, id, photoId, user);
  }

  @Post(':id/signature')
  @UseInterceptors(FileInterceptor('signature', { storage: imageStorage, fileFilter: imageFilter }))
  uploadSignature(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.interventionsService.saveSignature(user.tenantId, id, user, file.filename);
  }
}
