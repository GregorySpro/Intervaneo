'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { CreditCard, CheckCircle2, AlertTriangle, ExternalLink, Zap, Crown, Building2 } from 'lucide-react';
import { toast } from 'sonner';

type Plan = 'STARTER' | 'PRO' | 'ENTERPRISE';
type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'suspended';

interface Subscription {
  plan: Plan;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  isActive: boolean;
}

const PLAN_ICON: Record<Plan, React.ElementType> = {
  STARTER: Zap,
  PRO: Crown,
  ENTERPRISE: Building2,
};

const STATUS_COLOR: Record<SubscriptionStatus, string> = {
  active: '#22c55e',
  trialing: '#6366f1',
  past_due: '#f59e0b',
  canceled: '#9ca3af',
  suspended: '#ef4444',
};

const PLAN_FEATURE_COUNT: Record<Plan, number> = {
  STARTER: 4,
  PRO: 6,
  ENTERPRISE: 6,
};

export default function BillingPage() {
  const t = useTranslations('billing');
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    api.get<Subscription>('/billing/subscription').then(({ data }) => {
      setSub(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const getPlanPrice = (plan: Plan) => {
    if (plan === 'STARTER') return t('priceStarter');
    if (plan === 'PRO') return t('pricePro');
    return t('priceEnterprise');
  };

  const getPlanFeatures = (plan: Plan): string[] => {
    const prefix = plan === 'STARTER' ? 'featuresStarter' : plan === 'PRO' ? 'featuresPro' : 'featuresEnterprise';
    const count = PLAN_FEATURE_COUNT[plan];
    return Array.from({ length: count }, (_, i) => t(`${prefix}${i}` as Parameters<typeof t>[0]));
  };

  const STATUS_KEY: Record<SubscriptionStatus, Parameters<typeof t>[0]> = {
    active: 'statusActive',
    trialing: 'statusTrialing',
    past_due: 'statusPastDue',
    canceled: 'statusCanceled',
    suspended: 'statusSuspended',
  };

  const getStatusLabel = (status: SubscriptionStatus) => t(STATUS_KEY[status]);

  const handleUpgrade = async (plan: Plan) => {
    const priceId = plan === 'PRO'
      ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO
      : process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE;

    if (!priceId) {
      toast.error('Configuration Stripe manquante. Contactez le support.');
      return;
    }
    setRedirecting(true);
    try {
      const { data } = await api.post<{ url: string }>('/billing/checkout', {
        priceId,
        successUrl: `${window.location.origin}/billing?success=1`,
        cancelUrl: `${window.location.origin}/billing`,
      });
      window.location.href = data.url;
    } catch {
      toast.error(t('checkoutError'));
      setRedirecting(false);
    }
  };

  const handlePortal = async () => {
    setRedirecting(true);
    try {
      const { data } = await api.post<{ url: string }>('/billing/portal', {
        returnUrl: `${window.location.origin}/billing`,
      });
      window.location.href = data.url;
    } catch {
      toast.error(t('portalError'));
      setRedirecting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-[#E8E4DC] rounded-xl" />
          <div className="h-32 bg-[#E8E4DC] rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('title')}</h1>
          <p className="text-sm mt-1" style={{ color: '#6B6864' }}>{t('subtitle')}</p>
        </div>
        {sub?.plan !== 'STARTER' && (
          <button
            onClick={handlePortal}
            disabled={redirecting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold hover:bg-[#F3EFE8] transition-colors disabled:opacity-60"
            style={{ borderColor: '#E8E4DC', color: '#0D0F17' }}
          >
            <ExternalLink size={15} />
            {t('managePortal')}
          </button>
        )}
      </div>

      {/* Current plan status */}
      {sub && (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6 mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#FF553318' }}>
                <CreditCard size={22} style={{ color: '#FF5533' }} />
              </div>
              <div>
                <p className="font-black text-lg" style={{ color: '#0D0F17' }}>{t('currentPlan')}: {sub.plan}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: STATUS_COLOR[sub.status] }} />
                  <span className="text-sm font-semibold" style={{ color: STATUS_COLOR[sub.status] }}>
                    {getStatusLabel(sub.status)}
                  </span>
                  {sub.currentPeriodEnd && (
                    <span className="text-xs" style={{ color: '#B0ACA4' }}>
                      · {t('renewsOn')} {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {sub.status === 'past_due' && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: '#fef3c7' }}>
                <AlertTriangle size={16} style={{ color: '#f59e0b' }} />
                <span className="text-sm font-semibold" style={{ color: '#92400e' }}>{t('paymentPastDue')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['STARTER', 'PRO', 'ENTERPRISE'] as Plan[]).map((plan) => {
          const Icon = PLAN_ICON[plan];
          const isCurrent = sub?.plan === plan;
          const isPro = plan === 'PRO';
          const features = getPlanFeatures(plan);

          return (
            <div
              key={plan}
              className={`relative bg-white rounded-2xl border p-6 flex flex-col ${
                isPro ? 'border-[#FF5533] shadow-lg' : 'border-[#E8E4DC]'
              }`}
            >
              {isPro && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold text-white" style={{ background: '#FF5533' }}>
                  {t('recommended')}
                </div>
              )}

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: isPro ? '#FF553318' : '#F3EFE8' }}>
                  <Icon size={18} style={{ color: isPro ? '#FF5533' : '#6B6864' }} />
                </div>
                <div>
                  <p className="font-black" style={{ color: '#0D0F17' }}>{plan}</p>
                  <p className="text-sm font-bold" style={{ color: isPro ? '#FF5533' : '#6B6864' }}>{getPlanPrice(plan)}</p>
                </div>
              </div>

              <ul className="space-y-2 flex-1 mb-6">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm" style={{ color: '#0D0F17' }}>
                    <CheckCircle2 size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="py-2.5 rounded-xl text-center text-sm font-bold" style={{ background: '#F3EFE8', color: '#6B6864' }}>
                  {t('currentBadge')}
                </div>
              ) : plan === 'STARTER' ? (
                <div className="py-2.5 rounded-xl text-center text-sm" style={{ color: '#B0ACA4' }}>
                  {t('freePlan')}
                </div>
              ) : (
                <button
                  onClick={() => handleUpgrade(plan)}
                  disabled={redirecting}
                  className="py-2.5 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ background: isPro ? '#FF5533' : '#0D0F17' }}
                >
                  {redirecting ? t('redirecting') : `${t('upgrade')} ${plan}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
