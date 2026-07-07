import { Module } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { BillingController, StripeWebhookController } from './stripe.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [StripeService],
  controllers: [BillingController, StripeWebhookController],
  exports: [StripeService],
})
export class StripeModule {}
