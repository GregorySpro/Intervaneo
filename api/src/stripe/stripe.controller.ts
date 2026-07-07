import {
  Controller,
  Get,
  Post,
  Body,
  Headers,
  RawBodyRequest,
  Req,
  UseGuards,
  BadRequestException,
  HttpCode,
  Query,
} from '@nestjs/common';
import { Request } from 'express';
import { StripeService } from './stripe.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtPayload } from '../common/types/jwt-payload.type';
import { Role } from '@prisma/client';

@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.MANAGER)
export class BillingController {
  constructor(private stripe: StripeService) {}

  @Get('subscription')
  getSubscription(@CurrentUser() user: JwtPayload) {
    return this.stripe.getSubscription(user.tenantId);
  }

  @Post('checkout')
  async createCheckout(
    @CurrentUser() user: JwtPayload,
    @Body() body: { priceId: string; successUrl: string; cancelUrl: string },
  ) {
    if (!body.priceId || !body.successUrl || !body.cancelUrl) {
      throw new BadRequestException('Missing required fields');
    }
    const url = await this.stripe.createCheckoutSession(
      user.tenantId,
      body.priceId,
      body.successUrl,
      body.cancelUrl,
    );
    return { url };
  }

  @Post('portal')
  async createPortal(
    @CurrentUser() user: JwtPayload,
    @Body() body: { returnUrl: string },
  ) {
    if (!body.returnUrl) throw new BadRequestException('returnUrl required');
    const url = await this.stripe.createPortalSession(user.tenantId, body.returnUrl);
    return { url };
  }
}

@Controller('stripe')
export class StripeWebhookController {
  constructor(private stripe: StripeService) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!signature) throw new BadRequestException('Missing stripe-signature header');
    if (!req.rawBody) throw new BadRequestException('Raw body unavailable');

    let event;
    try {
      event = this.stripe.constructEvent(req.rawBody, signature);
    } catch {
      throw new BadRequestException('Invalid Stripe signature');
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.mode === 'subscription' && session.subscription) {
          // Subscription data will arrive via customer.subscription.created
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await this.stripe.handleSubscriptionUpsert(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await this.stripe.handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.payment_failed':
        await this.stripe.handlePaymentFailed(event.data.object);
        break;
    }

    return { received: true };
  }
}
