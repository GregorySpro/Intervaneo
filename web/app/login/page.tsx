'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/logo';
import { toast } from 'sonner';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { setLocale } from '@/app/actions/locale';

const LOCALES = ['fr', 'en', 'es'] as const;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const t = useTranslations('auth');
  const locale = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#0D0F17' }}>
      {/* Language switcher */}
      <div className="absolute top-4 right-4 flex gap-1 z-10">
        {LOCALES.map((l) => (
          <button
            key={l}
            onClick={() => setLocale(l)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
            style={{
              background: locale === l ? '#FF5533' : 'rgba(255,255,255,0.08)',
              color: locale === l ? '#fff' : 'rgba(255,255,255,0.5)',
            }}
          >
            {l}
          </button>
        ))}
      </div>
      {/* Left — hero */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12">
        <div className="flex items-center gap-3">
          <Logo size={38} />
          <span className="text-white font-bold text-lg">intervaneo</span>
        </div>
        <div>
          <h1 className="text-white font-black text-6xl leading-none tracking-tight mb-4">
            {t('taglineLine1')}<br />
            <span style={{ color: '#FF5533' }}>{t('taglineLine2')}</span><br />
            {t('taglineLine3')}
          </h1>
          <p className="text-white/40 text-lg">{t('taglineSub')}</p>
        </div>
        <p className="text-white/20 text-sm">{t('copyright')}</p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md rounded-3xl p-10" style={{ background: '#F3EFE8' }}>
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <Logo size={34} />
            <span className="font-bold text-base" style={{ color: '#0D0F17' }}>intervaneo</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight mb-1" style={{ color: '#0D0F17' }}>{t('title')}</h2>
          <p className="text-sm mb-8" style={{ color: '#6B6864' }}>{t('subtitle')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#6B6864' }}>
                {t('email')}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@entreprise.fr"
                required
                className="w-full px-4 py-3.5 rounded-2xl border text-sm outline-none transition-colors"
                style={{ background: '#fff', borderColor: '#E8E4DC', color: '#0D0F17' }}
                onFocus={(e) => (e.target.style.borderColor = '#FF5533')}
                onBlur={(e) => (e.target.style.borderColor = '#E8E4DC')}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#6B6864' }}>
                {t('password')}
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3.5 pr-12 rounded-2xl border text-sm outline-none transition-colors"
                  style={{ background: '#fff', borderColor: '#E8E4DC', color: '#0D0F17' }}
                  onFocus={(e) => (e.target.style.borderColor = '#FF5533')}
                  onBlur={(e) => (e.target.style.borderColor = '#E8E4DC')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-white text-base transition-opacity mt-2 hover:opacity-90 disabled:opacity-60"
              style={{ background: '#FF5533' }}
            >
              {loading ? t('loading') : (
                <>{t('submit')} <ArrowRight size={18} /></>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
