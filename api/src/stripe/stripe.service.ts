import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { Plan } from '@prisma/client';

const PLAN_FROM_PRICE: Record<string, Plan> = {};

@Injectable()
export class StripeService {
  private readonly stripe: Stripe | null = null;
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    if (key) {
      this.stripe = new Stripe(key, { apiVersion: '2026-06-24.dahlia' });
      const proPriceId = this.config.get<string>('STRIPE_PRICE_PRO');
      const enterprisePriceId = this.config.get<string>('STRIPE_PRICE_ENTERPRISE');
      if (proPriceId) PLAN_FROM_PRICE[proPriceId] = Plan.PRO;
      if (enterprisePriceId) PLAN_FROM_PRICE[enterprisePriceId] = Plan.ENTERPRISE;
    } else {
      this.logger.warn('STRIPE_SECRET_KEY not set — Stripe features disabled');
    }
  }

  private requireStripe(): Stripe {
    if (!this.stripe) throw new ServiceUnavailableException('Stripe not configured');
    return this.stripe;
  }

  async getOrCreateCustomer(tenantId: string): Promise<string> {
    const stripe = this.requireStripe();
    const tenant = await this.prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });
    if (tenant.stripeCustomerId) return tenant.stripeCustomerId;

    const customer = await stripe.customers.create({
      name: tenant.name,
      metadata: { tenantId },
    });

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { stripeCustomerId: customer.id },
    });

    return customer.id;
  }

  async createCheckoutSession(tenantId: string, priceId: string, successUrl: string, cancelUrl: string): Promise<string> {
    const stripe = this.requireStripe();
    const customerId = await this.getOrCreateCustomer(tenantId);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { tenantId },
      subscription_data: { metadata: { tenantId } },
    });

    return session.url!;
  }

  async createPortalSession(tenantId: string, returnUrl: string): Promise<string> {
    const stripe = this.requireStripe();
    const customerId = await this.getOrCreateCustomer(tenantId);
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return session.url;
  }

  async getSubscription(tenantId: string) {
    const tenant = await this.prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });
    return {
      plan: tenant.plan,
      status: tenant.subscriptionStatus,
      currentPeriodEnd: tenant.currentPeriodEnd,
      isActive: tenant.isActive,
    };
  }

  constructEvent(rawBody: Buffer, signature: string): Stripe.Event {
    const stripe = this.requireStripe();
    const webhookSecret = this.config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  }

  async handleSubscriptionUpsert(subscription: Stripe.Subscription): Promise<void> {
    const tenantId = subscription.metadata?.tenantId;
    if (!tenantId) return;

    const priceId = subscription.items.data[0]?.price?.id;
    const plan = priceId ? (PLAN_FROM_PRICE[priceId] ?? Plan.STARTER) : Plan.STARTER;

    const isActive = ['active', 'trialing'].includes(subscription.status);

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        plan,
        stripeSubscriptionId: subscription.id,
        subscriptionStatus: subscription.status,
        currentPeriodEnd: new Date((subscription as Stripe.Subscription & { current_period_end: number }).current_period_end * 1000),
        isActive,
      },
    });

    this.logger.log(`Tenant ${tenantId}: plan=${plan} status=${subscription.status} active=${isActive}`);
  }

  async handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
    const tenantId = subscription.metadata?.tenantId;
    if (!tenantId) return;

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        plan: Plan.STARTER,
        subscriptionStatus: 'canceled',
        stripeSubscriptionId: null,
        isActive: false,
      },
    });

    this.logger.warn(`Tenant ${tenantId}: subscription canceled → suspended`);
  }

  async handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
    if (!customerId) return;

    await this.prisma.tenant.updateMany({
      where: { stripeCustomerId: customerId },
      data: { subscriptionStatus: 'past_due' },
    });

    this.logger.warn(`Payment failed for customer ${customerId}`);
  }
}
