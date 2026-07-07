'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Intervention, InterventionStatus } from '@/types';
import { StatusBadge } from '@/components/status-badge';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { localized } from '@/lib/localized';
import { useSocket } from '@/lib/socket';

const STATUS_DOT: Record<InterventionStatus, string> = {
  PLANNED:     '#6366f1',
  ON_ROUTE:    '#f59e0b',
  IN_PROGRESS: '#3b82f6',
  COMPLETED:   '#22c55e',
  CANCELLED:   '#9ca3af',
};

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

export default function PlanningPage() {
  const t = useTranslations('planning');
  const tStatus = useTranslations('status');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [techFilter, setTechFilter] = useState<string>('');

  useEffect(() => {
    setLoading(true);
    api.get<Intervention[]>('/interventions').then(({ data }) => {
      setInterventions(data);
      setLoading(false);
    });
  }, []);

  useSocket((updated) => {
    setInterventions((prev) => prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
  });

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const technicians = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    interventions.forEach((i) => {
      if (i.technician) {
        map.set(i.technician.id, {
          id: i.technician.id,
          name: `${i.technician.firstName} ${i.technician.lastName}`,
        });
      }
    });
    return Array.from(map.values());
  }, [interventions]);

  const filtered = useMemo(
    () => techFilter ? interventions.filter((i) => i.technician?.id === techFilter) : interventions,
    [interventions, techFilter],
  );

  const goToday = () => setWeekStart(startOfWeek(new Date()));
  const prevWeek = () => setWeekStart((w) => addDays(w, -7));
  const nextWeek = () => setWeekStart((w) => addDays(w, 7));

  const today = new Date();
  const weekLabel = weekStart.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="p-8 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('title')}</h1>

        <div className="flex items-center gap-3">
          {/* Technician filter */}
          {technicians.length > 0 && (
            <select
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="text-sm px-3 py-2 rounded-xl border outline-none"
              style={{ borderColor: '#E8E4DC', color: '#0D0F17', background: '#fff' }}
            >
              <option value="">{t('allTechnicians')}</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>{tech.name}</option>
              ))}
            </select>
          )}

          {/* Week nav */}
          <div className="flex items-center gap-1 bg-white border border-[#E8E4DC] rounded-2xl px-2 py-1">
            <button
              onClick={prevWeek}
              className="p-1.5 rounded-xl hover:bg-[#F3EFE8] transition-colors"
              aria-label="Semaine précédente"
            >
              <ChevronLeft size={16} style={{ color: '#6B6864' }} />
            </button>
            <span className="text-sm font-semibold px-2" style={{ color: '#0D0F17' }}>
              {weekLabel}
            </span>
            <button
              onClick={nextWeek}
              className="p-1.5 rounded-xl hover:bg-[#F3EFE8] transition-colors"
              aria-label="Semaine suivante"
            >
              <ChevronRight size={16} style={{ color: '#6B6864' }} />
            </button>
          </div>

          <button
            onClick={goToday}
            className="px-4 py-2 rounded-xl text-sm font-bold border border-[#E8E4DC] hover:bg-[#F3EFE8] transition-colors"
            style={{ color: '#0D0F17' }}
          >
            {t('today')}
          </button>
        </div>
      </div>

      {/* Calendar grid */}
      <div className="flex-1 overflow-x-auto">
        <div className="grid min-w-[700px] h-full" style={{ gridTemplateColumns: `repeat(7, minmax(0, 1fr))` }}>
          {days.map((day) => {
            const isToday = isSameDay(day, today);
            const dayInterventions = filtered.filter((i) => isSameDay(new Date(i.scheduledAt), day));

            return (
              <div
                key={day.toISOString()}
                className="flex flex-col border-r border-[#E8E4DC] last:border-r-0"
              >
                {/* Day header */}
                <div
                  className={`px-3 py-3 border-b border-[#E8E4DC] text-center flex-shrink-0 ${isToday ? 'bg-[#FF5533]' : 'bg-white'}`}
                >
                  <p className={`text-xs font-bold uppercase tracking-widest ${isToday ? 'text-white/70' : ''}`}
                    style={isToday ? {} : { color: '#B0ACA4' }}>
                    {day.toLocaleDateString(locale, { weekday: 'short' })}
                  </p>
                  <p className={`text-xl font-black mt-0.5 ${isToday ? 'text-white' : ''}`}
                    style={isToday ? {} : { color: '#0D0F17' }}>
                    {day.getDate()}
                  </p>
                </div>

                {/* Interventions */}
                <div className="flex-1 p-2 space-y-2 overflow-y-auto bg-[#FAFAF8]">
                  {loading ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="w-4 h-4 rounded-full border-2 border-[#FF5533] border-t-transparent animate-spin" />
                    </div>
                  ) : dayInterventions.length === 0 ? (
                    <p className="text-xs text-center mt-4" style={{ color: '#D0CCC4' }}>
                      —
                    </p>
                  ) : (
                    dayInterventions.map((intervention) => (
                      <Link
                        key={intervention.id}
                        href={`/interventions/${intervention.id}`}
                        className="block rounded-xl p-2.5 border border-[#E8E4DC] bg-white hover:shadow-sm transition-shadow group"
                      >
                        {/* Color dot + time */}
                        <div className="flex items-center gap-1.5 mb-1">
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: STATUS_DOT[intervention.status] }}
                          />
                          <span className="text-[10px] font-semibold" style={{ color: '#B0ACA4' }}>
                            {new Date(intervention.scheduledAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Title */}
                        <p className="text-xs font-bold leading-tight group-hover:text-[#FF5533] transition-colors" style={{ color: '#0D0F17' }}>
                          {localized(intervention.titleI18n, intervention.title, locale)}
                        </p>

                        {/* Technician */}
                        {intervention.technician && (
                          <p className="text-[10px] mt-1 truncate" style={{ color: '#6B6864' }}>
                            {intervention.technician.firstName} {intervention.technician.lastName}
                          </p>
                        )}

                        {/* Status */}
                        <div className="mt-1.5">
                          <span
                            className="inline-block px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide"
                            style={{ background: `${STATUS_DOT[intervention.status]}18`, color: STATUS_DOT[intervention.status] }}
                          >
                            {tStatus(intervention.status)}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
