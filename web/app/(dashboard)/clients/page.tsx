'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Client } from '@/types';
import { toast } from 'sonner';
import { UserPlus, Phone, Mail, Building2, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ClientsPage() {
  const t = useTranslations('clients');
  const tCommon = useTranslations('common');
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);

  const fetchClients = (q?: string) => {
    const qs = q ? `?search=${encodeURIComponent(q)}` : '';
    api.get<Client[]>(`/clients${qs}`).then(({ data }) => {
      setClients(data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchClients(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchClients(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/clients', form);
      toast.success(t('successCreate'));
      setShowModal(false);
      setForm({ name: '', company: '', email: '', phone: '' });
      fetchClients(search);
    } catch {
      toast.error(t('errorCreate'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'w-full px-4 py-3 rounded-xl border text-sm outline-none bg-white transition-colors';
  const inputStyle = { borderColor: '#E8E4DC', color: '#0D0F17' };
  const focusH = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = '#FF5533');
  const blurH  = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = '#E8E4DC');

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('title')}</h1>
          <p className="text-sm mt-1" style={{ color: '#6B6864' }}>
            {t('clientCount', { count: clients.length })}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer"
          style={{ background: '#FF5533' }}
        >
          <UserPlus size={18} />
          {t('add')}
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#B0ACA4' }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tCommon('search')}
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-colors"
          style={{ borderColor: '#E8E4DC', color: '#0D0F17', background: '#fff' }}
          onFocus={focusH}
          onBlur={blurH}
        />
      </div>

      {/* Grid */}
      {loading ? (
        <p className="text-sm" style={{ color: '#B0ACA4' }}>{tCommon('loading')}</p>
      ) : clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Building2 size={48} className="mb-4 opacity-20" style={{ color: '#0D0F17' }} />
          <p className="text-sm font-medium" style={{ color: '#B0ACA4' }}>{t('noClients')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.map((client) => (
            <div
              key={client.id}
              className="bg-white rounded-2xl border border-[#E8E4DC] p-5 flex flex-col gap-3"
            >
              {/* Avatar + name */}
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{ background: '#FF5533' }}
                >
                  {client.name[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate" style={{ color: '#0D0F17' }}>{client.name}</p>
                  {client.company && (
                    <p className="text-xs flex items-center gap-1 truncate" style={{ color: '#6B6864' }}>
                      <Building2 size={11} /> {client.company}
                    </p>
                  )}
                </div>
              </div>

              {/* Contact */}
              <div className="space-y-1.5 pt-1 border-t border-[#F3EFE8]">
                {client.email && (
                  <a
                    href={`mailto:${client.email}`}
                    className="flex items-center gap-2 text-xs hover:opacity-70 transition-opacity"
                    style={{ color: '#6B6864' }}
                  >
                    <Mail size={12} className="flex-shrink-0" />
                    <span className="truncate">{client.email}</span>
                  </a>
                )}
                {client.phone && (
                  <a
                    href={`tel:${client.phone}`}
                    className="flex items-center gap-2 text-xs hover:opacity-70 transition-opacity"
                    style={{ color: '#6B6864' }}
                  >
                    <Phone size={12} className="flex-shrink-0" />
                    {client.phone}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(13,15,23,0.6)' }}>
          <div className="w-full max-w-md rounded-3xl p-8" style={{ background: '#F3EFE8' }}>
            <h2 className="text-xl font-black tracking-tight mb-6" style={{ color: '#0D0F17' }}>{t('addTitle')}</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: '#6B6864' }}>{t('name')} *</label>
                <input required value={form.name} onChange={set('name')} placeholder={t('namePlaceholder')}
                  className={inputCls} style={inputStyle} onFocus={focusH} onBlur={blurH} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: '#6B6864' }}>{t('company')}</label>
                <input value={form.company} onChange={set('company')} placeholder={t('companyPlaceholder')}
                  className={inputCls} style={inputStyle} onFocus={focusH} onBlur={blurH} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: '#6B6864' }}>{t('email')}</label>
                <input type="email" value={form.email} onChange={set('email')} placeholder={t('emailPlaceholder')}
                  className={inputCls} style={inputStyle} onFocus={focusH} onBlur={blurH} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: '#6B6864' }}>{t('phone')}</label>
                <input type="tel" value={form.phone} onChange={set('phone')} placeholder={t('phonePlaceholder')}
                  className={inputCls} style={inputStyle} onFocus={focusH} onBlur={blurH} />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-2xl font-bold text-sm border hover:bg-[#E8E4DC] transition-colors cursor-pointer"
                  style={{ borderColor: '#E8E4DC', color: '#6B6864' }}
                >
                  {t('cancelAdd')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-2xl font-bold text-sm text-white hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
                  style={{ background: '#FF5533' }}
                >
                  {saving ? t('creating') : t('create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
