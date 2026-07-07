'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Intervention, InterventionStatus } from '@/types';
import { StatusBadge, STATUS_BORDER } from '@/components/status-badge';
import { Plus, Search, ArrowRight, CalendarDays } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { localized } from '@/lib/localized';
import { useSocket } from '@/lib/socket';

export default function InterventionsPage() {
  const params = useSearchParams();
  const t = useTranslations('interventions');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InterventionStatus | ''>((params.get('status') as InterventionStatus) ?? '');

  const FILTERS: { label: string; value: InterventionStatus | '' }[] = [
    { label: t('filterAll'),        value: '' },
    { label: t('filterPlanned'),    value: 'PLANNED' },
    { label: t('filterOnRoute'),    value: 'ON_ROUTE' },
    { label: t('filterInProgress'), value: 'IN_PROGRESS' },
    { label: t('filterCompleted'),  value: 'COMPLETED' },
    { label: t('filterCancelled'),  value: 'CANCELLED' },
  ];

  useEffect(() => {
    setLoading(true);
    const q = status ? `?status=${status}` : '';
    api.get<Intervention[]>(`/interventions${q}`).then(({ data }) => {
      setInterventions(data);
      setLoading(false);
    });
  }, [status]);

  useSocket((updated) => {
    setInterventions((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      if (!exists) return prev;
      if (status && updated.status !== status) return prev.filter((i) => i.id !== updated.id);
      return prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i));
    });
  });

  const filtered = interventions.filter((i) => {
    if (search === '') return true;
    const displayTitle = localized(i.titleI18n, i.title, locale).toLowerCase();
    return (
      displayTitle.includes(search.toLowerCase()) ||
      i.client?.name?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('title')}</h1>
        <Link
          href="/interventions/new"
          className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity"
          style={{ background: '#FF5533' }}
        >
          <Plus size={18} /> {t('new')}
        </Link>
      </div>

      {/* Filters + search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#B0ACA4' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tCommon('search')}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm outline-none transition-colors"
            style={{ background: '#fff', borderColor: '#E8E4DC', color: '#0D0F17' }}
            onFocus={(e) => (e.target.style.borderColor = '#FF5533')}
            onBlur={(e) => (e.target.style.borderColor = '#E8E4DC')}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatus(f.value)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                status === f.value
                  ? 'text-white hover:opacity-90'
                  : 'text-[#6B6864] bg-white border border-[#E8E4DC] hover:border-[#FF5533] hover:text-[#FF5533]'
              }`}
              style={status === f.value ? { background: '#FF5533' } : {}}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-16 text-sm" style={{ color: '#6B6864' }}>{tCommon('loading')}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-sm mb-3" style={{ color: '#6B6864' }}>{t('empty')}</p>
          <Link href="/interventions/new" className="text-sm font-bold hover:opacity-70 transition-opacity" style={{ color: '#FF5533' }}>
            + {t('newTitle')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((i) => (
            <Link
              key={i.id}
              href={`/interventions/${i.id}`}
              className={`flex items-center gap-4 bg-white rounded-2xl border-l-4 border border-[#E8E4DC] px-5 py-4 hover:shadow-md transition-shadow ${STATUS_BORDER[i.status]}`}
            >
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm" style={{ color: '#0D0F17' }}>{localized(i.titleI18n, i.title, locale)}</p>
                <div className="flex items-center gap-3 mt-1">
                  {i.client && <span className="text-xs" style={{ color: '#6B6864' }}>{i.client.name}</span>}
                  {i.technician && (
                    <span className="text-xs" style={{ color: '#6B6864' }}>
                      • {i.technician.firstName} {i.technician.lastName}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className="flex items-center gap-1.5 text-xs" style={{ color: '#6B6864' }}>
                  <CalendarDays size={13} />
                  {new Date(i.scheduledAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
                </div>
                <StatusBadge status={i.status} />
                <ArrowRight size={16} style={{ color: '#B0ACA4' }} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
