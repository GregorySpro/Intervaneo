'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { User } from '@/types';
import { toast } from 'sonner';
import { UserPlus, Phone, Mail, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function TechniciansPage() {
  const t = useTranslations('technicians');
  const tCommon = useTranslations('common');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: 'Demo1234!', role: 'TECHNICIAN' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = () => {
    api.get<User[]>('/users').then(({ data }) => { setUsers(data); setLoading(false); });
  };

  useEffect(() => { fetchUsers(); }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/users/invite', form);
      toast.success(t('successInvite'));
      setShowModal(false);
      setForm({ firstName: '', lastName: '', email: '', phone: '', password: 'Demo1234!', role: 'TECHNICIAN' });
      fetchUsers();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? t('errorInvite'));
    } finally {
      setSaving(false);
    }
  };

  const technicians = users.filter((u) => u.role === 'TECHNICIAN');
  const managers = users.filter((u) => u.role === 'MANAGER');

  const inputCls = 'w-full px-4 py-3 rounded-xl border text-sm outline-none bg-white transition-colors';
  const inputStyle = { borderColor: '#E8E4DC', color: '#0D0F17' };
  const focusH = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = '#FF5533');
  const blurH  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = '#E8E4DC');

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{t('title')}</h1>
          <p className="text-sm mt-1" style={{ color: '#6B6864' }}>
            {t('memberCount', { count: users.length })}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity"
          style={{ background: '#FF5533' }}
        >
          <UserPlus size={18} /> {t('invite')}
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-sm" style={{ color: '#6B6864' }}>{tCommon('loading')}</div>
      ) : (
        <>
          {/* Managers */}
          {managers.length > 0 && (
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#6B6864' }}>
                <Shield size={12} className="inline mr-1" />{t('managers')}
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {managers.map((u) => <UserCard key={u.id} user={u} t={t} />)}
              </div>
            </div>
          )}

          {/* Techniciens */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#6B6864' }}>{t('techniciansGroup')}</p>
            {technicians.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-[#E8E4DC]">
                <p className="text-sm" style={{ color: '#6B6864' }}>{t('noTechnicians')}</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {technicians.map((u) => <UserCard key={u.id} user={u} t={t} />)}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal invite */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(13,15,23,0.6)' }}>
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-black mb-6" style={{ color: '#0D0F17' }}>{t('inviteTitle')}</h2>
            <form onSubmit={handleInvite} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('firstName')} *</label>
                  <input required value={form.firstName} onChange={set('firstName')} onFocus={focusH} onBlur={blurH} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('lastName')} *</label>
                  <input required value={form.lastName} onChange={set('lastName')} onFocus={focusH} onBlur={blurH} className={inputCls} style={inputStyle} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('email')} *</label>
                <input required type="email" value={form.email} onChange={set('email')} onFocus={focusH} onBlur={blurH} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('phone')}</label>
                <input type="tel" value={form.phone} onChange={set('phone')} onFocus={focusH} onBlur={blurH}
                  placeholder={t('phonePlaceholder')} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('role')}</label>
                <select value={form.role} onChange={set('role')} onFocus={focusH} onBlur={blurH} className={inputCls} style={inputStyle}>
                  <option value="TECHNICIAN">{t('roleTechnician')}</option>
                  <option value="MANAGER">{t('roleManager')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: '#6B6864' }}>{t('tempPassword')} *</label>
                <input required value={form.password} onChange={set('password')} onFocus={focusH} onBlur={blurH} className={inputCls} style={inputStyle} />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-2xl border font-bold text-sm hover:bg-[#F3EFE8] transition-colors"
                  style={{ borderColor: '#E8E4DC', color: '#6B6864' }}
                >
                  {t('cancelInvite')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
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

function UserCard({ user, t }: { user: User; t: ReturnType<typeof useTranslations<'technicians'>> }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E8E4DC] p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
          style={{ background: '#FF5533' }}>
          {user.firstName[0]}{user.lastName[0]}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-sm truncate" style={{ color: '#0D0F17' }}>{user.firstName} {user.lastName}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${user.role === 'MANAGER' ? 'bg-indigo-100 text-indigo-700' : 'bg-[#F3EFE8] text-[#6B6864]'}`}>
            {user.role === 'MANAGER' ? t('roleManager') : t('roleTechnician')}
          </span>
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-xs flex items-center gap-2" style={{ color: '#6B6864' }}>
          <Mail size={12} /> {user.email}
        </p>
        {user.phone && (
          <p className="text-xs flex items-center gap-2" style={{ color: '#6B6864' }}>
            <Phone size={12} /> {user.phone}
          </p>
        )}
      </div>
      {!user.isActive && (
        <div className="mt-2 text-xs px-2 py-1 bg-red-50 text-red-600 rounded-lg">{t('inactive')}</div>
      )}
    </div>
  );
}
