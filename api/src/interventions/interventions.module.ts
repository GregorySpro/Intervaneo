import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { InterventionsController } from './interventions.controller';
import { InterventionsService } from './interventions.service';
import { InterventionsGateway } from '../gateway/interventions.gateway';
import { TranslationModule } from '../translation/translation.module';
import { NotificationModule } from '../notification/notification.module';
import { ActivityLogModule } from '../activity-log/activity-log.module';

@Module({
  imports: [JwtModule.register({}), TranslationModule, NotificationModule, ActivityLogModule],
  controllers: [InterventionsController],
  providers: [InterventionsService, InterventionsGateway],
})
export class InterventionsModule {}
