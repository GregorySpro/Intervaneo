'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { User, Client } from '@/types';
import { toast } from 'sonner';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function NewInterventionPage() {
  const router = useRouter();
  const t = useTranslations('interventions');
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    scheduledAt: '',
    estimatedHours: '',
    technicianId: '',
    clientId: '',
    street: '',
    city: '',
    postalCode: '',
  });

  useEffect(() => {
    Promise.all([
      api.get<User[]>('/users').then((r) => setTechnicians(r.data.filter((u) => u.role === 'TECHNICIAN'))),
      api.get<Client[]>('/clients').then((r) => setClients(r.data)),
    ]);
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        title: form.title,
        description: form.description || undefined,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        estimatedHours: form.estimatedHours ? parseFloat(form.estimatedHours) : undefined,
        technicianId: form.technicianId || undefined,
        clientId: form.clientId || undefined,
      };
      if (form.street && form.city && form.postalCode) {
        body.address = { street: form.street, city: form.city, postalCode: form.postalCode };
      }
      const { data } = await api.post('/interventions', body);
      toast.success(t('successCreate'));
      router.push(`/interventions/${data.id}`);
    } catch {
      toast.error(t('errorCreate'));
      setLoading(false);
    }
  };

  const inputCls = 'w-full px-4 py-3 rounded-xl border text-sm outline-none transition-colors bg-white';
  const inputStyle = { borderColor: '#E8E4DC', color: '#0D0F17' };
  const focusHandler = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = '#FF5533');
  const blurHandler = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = '#E8E4DC');

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/interventions" className="p-2 rounded-xl hover:bg-[#E8E4DC] transition-colors">
          <ArrowLeft size={20} style={{ color: '#6B6864' }} />
        </Link>
        <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('newTitle')}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Infos générales */}
        <section className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
          <h2 className="font-bold text-sm uppercase tracking-widest mb-4" style={{ color: '#6B6864' }}>{t('generalInfo')}</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('titleField')} *</label>
              <input required value={form.title} onChange={set('title')} onFocus={focusHandler} onBlur={blurHandler}
                placeholder={t('titlePlaceholder')} className={inputCls} style={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('description')}</label>
              <textarea value={form.description} onChange={set('description')} onFocus={focusHandler} onBlur={blurHandler}
                rows={3} placeholder={t('descriptionPlaceholder')}
                className={`${inputCls} resize-none`} style={inputStyle} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('dateTime')} *</label>
                <input required type="datetime-local" value={form.scheduledAt} onChange={set('scheduledAt')}
                  onFocus={focusHandler} onBlur={blurHandler} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('estimatedHours')}</label>
                <input type="number" min="0" step="0.5" value={form.estimatedHours} onChange={set('estimatedHours')}
                  onFocus={focusHandler} onBlur={blurHandler} placeholder="2" className={inputCls} style={inputStyle} />
              </div>
            </div>
          </div>
        </section>

        {/* Assignation */}
        <section className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
          <h2 className="font-bold text-sm uppercase tracking-widest mb-4" style={{ color: '#6B6864' }}>{t('assignment')}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('technicianField')}</label>
              <select value={form.technicianId} onChange={set('technicianId')} onFocus={focusHandler} onBlur={blurHandler}
                className={inputCls} style={inputStyle}>
                <option value="">{t('noTechnician')}</option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>{tech.firstName} {tech.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('clientField')}</label>
              <select value={form.clientId} onChange={set('clientId')} onFocus={focusHandler} onBlur={blurHandler}
                className={inputCls} style={inputStyle}>
                <option value="">{t('noClient')}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Adresse */}
        <section className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
          <h2 className="font-bold text-sm uppercase tracking-widest mb-4" style={{ color: '#6B6864' }}>{t('address')}</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('street')}</label>
              <input value={form.street} onChange={set('street')} onFocus={focusHandler} onBlur={blurHandler}
                placeholder={t('streetPlaceholder')} className={inputCls} style={inputStyle} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('city')}</label>
                <input value={form.city} onChange={set('city')} onFocus={focusHandler} onBlur={blurHandler}
                  placeholder="Paris" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: '#6B6864' }}>{t('postalCode')}</label>
                <input value={form.postalCode} onChange={set('postalCode')} onFocus={focusHandler} onBlur={blurHandler}
                  placeholder="75001" className={inputCls} style={inputStyle} />
              </div>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-60"
            style={{ background: '#FF5533' }}
          >
            <Save size={18} /> {loading ? t('submitting') : t('submit')}
          </button>
        </div>
      </form>
    </div>
  );
}
