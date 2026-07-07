'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Intervention, InterventionStatus } from '@/types';
import { StatusBadge } from '@/components/status-badge';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import { Plus, ArrowRight } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { localized } from '@/lib/localized';
import { useSocket } from '@/lib/socket';

const STAT_CONFIGS: { status: InterventionStatus; color: string }[] = [
  { status: 'PLANNED',     color: '#6366f1' },
  { status: 'ON_ROUTE',    color: '#f59e0b' },
  { status: 'IN_PROGRESS', color: '#3b82f6' },
  { status: 'COMPLETED',   color: '#22c55e' },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const t = useTranslations('dashboard');
  const tStatus = useTranslations('status');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Intervention[]>('/interventions').then(({ data }) => {
      setInterventions(data);
      setLoading(false);
    });
  }, []);

  useSocket((updated) => {
    setInterventions((prev) => prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
  });

  const counts = STAT_CONFIGS.map((c) => ({
    ...c,
    label: tStatus(c.status),
    count: interventions.filter((i) => i.status === c.status).length,
  }));

  const recent = interventions.slice(0, 5);
  const today = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>
            {t('welcome', { name: user?.firstName ?? '' })}
          </h1>
          <p className="text-sm mt-1" style={{ color: '#6B6864' }}>{today}</p>
        </div>
        <Link
          href="/interventions/new"
          className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity"
          style={{ background: '#FF5533' }}
        >
          <Plus size={18} /> {t('newBtn')}
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {counts.map(({ label, color, count, status }) => (
          <Link
            key={status}
            href={`/interventions?status=${status}`}
            className="bg-white rounded-2xl p-5 border border-[#E8E4DC] hover:shadow-md transition-shadow"
          >
            <div className="w-10 h-10 rounded-xl mb-3 flex items-center justify-center" style={{ background: `${color}18` }}>
              <div className="w-4 h-4 rounded-full" style={{ background: color }} />
            </div>
            <p className="text-3xl font-black" style={{ color: '#0D0F17' }}>
              {loading ? '—' : count}
            </p>
            <p className="text-sm mt-0.5" style={{ color: '#6B6864' }}>{label}</p>
          </Link>
        ))}
      </div>

      {/* Recent interventions */}
      <div className="bg-white rounded-2xl border border-[#E8E4DC]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E4DC]">
          <h2 className="font-bold text-base" style={{ color: '#0D0F17' }}>{t('recent')}</h2>
          <Link
            href="/interventions"
            className="text-sm font-semibold flex items-center gap-1 hover:opacity-70 transition-opacity"
            style={{ color: '#FF5533' }}
          >
            {t('viewAll')} <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm" style={{ color: '#6B6864' }}>{tCommon('loading')}</div>
        ) : recent.length === 0 ? (
          <div className="p-8 text-center text-sm" style={{ color: '#6B6864' }}>
            {t('empty')}{' '}
            <Link href="/interventions/new" className="underline hover:opacity-70 transition-opacity" style={{ color: '#FF5533' }}>
              {t('createFirst')}
            </Link>
          </div>
        ) : (
          <ul>
            {recent.map((i, idx) => (
              <li key={i.id} className={idx !== recent.length - 1 ? 'border-b border-[#E8E4DC]' : ''}>
                <Link href={`/interventions/${i.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-[#F3EFE8] transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: '#0D0F17' }}>{localized(i.titleI18n, i.title, locale)}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#6B6864' }}>
                      {i.client?.name ?? tCommon('noClient')} • {new Date(i.scheduledAt).toLocaleDateString(locale)}
                    </p>
                  </div>
                  <StatusBadge status={i.status} />
                  <ArrowRight size={16} style={{ color: '#B0ACA4' }} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
