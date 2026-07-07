'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Logo } from './logo';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { setLocale } from '@/app/actions/locale';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Building2,
  CalendarDays,
  CreditCard,
  LogOut,
  ChevronRight,
  Globe,
} from 'lucide-react';
import { useState } from 'react';

const LOCALE_META: Record<string, { flag: string; short: string }> = {
  fr: { flag: '🇫🇷', short: 'FR' },
  en: { flag: '🇬🇧', short: 'EN' },
  es: { flag: '🇪🇸', short: 'ES' },
};

const LOCALES = ['fr', 'en', 'es'] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const t = useTranslations('nav');
  const tLang = useTranslations('lang');
  const currentLocale = useLocale();
  const [showLang, setShowLang] = useState(false);

  const NAV = [
    { href: '/dashboard',     label: t('dashboard'),     icon: LayoutDashboard, roles: null },
    { href: '/interventions', label: t('interventions'), icon: ClipboardList,   roles: null },
    { href: '/planning',      label: t('planning'),      icon: CalendarDays,    roles: null },
    { href: '/clients',       label: t('clients'),       icon: Building2,       roles: null },
    { href: '/technicians',   label: t('technicians'),   icon: Users,           roles: null },
    { href: '/billing',       label: t('billing'),       icon: CreditCard,      roles: ['MANAGER'] },
  ].filter(({ roles }) => !roles || (user?.role && roles.includes(user.role)));

  const handleLogout = async () => {
    await logout();
    toast.success(t('logoutSuccess'));
    router.push('/login');
  };

  const handleLocale = async (locale: string) => {
    setShowLang(false);
    await setLocale(locale);
  };

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col h-full" style={{ background: '#0D0F17' }}>
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/8">
        <Logo size={34} />
        <span className="text-white font-bold text-base tracking-tight">intervaneo</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                active
                  ? 'bg-[#FF5533] text-white'
                  : 'text-white/55 hover:text-white hover:bg-white/8'
              }`}
            >
              <Icon size={18} />
              {label}
              {active && <ChevronRight size={14} className="ml-auto opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* User + language */}
      <div className="px-4 py-4 border-t border-white/8 space-y-2">
        {/* Language switcher */}
        <div className="relative">
          <button
            onClick={() => setShowLang((v) => !v)}
            aria-expanded={showLang}
            aria-haspopup="listbox"
            aria-label={`Langue : ${tLang(currentLocale as 'fr' | 'en' | 'es')}`}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-xl hover:bg-white/8 transition-colors group cursor-pointer"
          >
            <Globe size={15} aria-hidden="true" className="text-white/70 flex-shrink-0" />
            <span className="text-xs font-bold text-white transition-colors">
              {LOCALE_META[currentLocale]?.short ?? currentLocale.toUpperCase()}
            </span>
            <ChevronRight
              size={12}
              aria-hidden="true"
              className={`ml-auto text-white/55 group-hover:text-white/80 transition-all ${showLang ? 'rotate-90' : ''}`}
            />
          </button>
          {showLang && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowLang(false)} aria-hidden="true" />
              <ul
                role="listbox"
                aria-label="Sélectionner une langue"
                className="absolute bottom-full left-0 mb-2 w-full rounded-2xl overflow-hidden shadow-2xl border border-white/10 z-20"
                style={{ background: '#1A1D2A' }}
              >
                {LOCALES.map((loc) => {
                  const meta = LOCALE_META[loc];
                  const active = loc === currentLocale;
                  return (
                    <li key={loc} role="option" aria-selected={active}>
                      <button
                        onClick={() => handleLocale(loc)}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                          active
                            ? 'text-white bg-white/8'
                            : 'text-white/80 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <span className="text-base" aria-hidden="true">{meta.flag}</span>
                        <span>{tLang(loc)}</span>
                        {active && (
                          <span className="ml-auto text-[#FF5533] text-xs font-bold" aria-hidden="true">✓</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#FF5533] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-semibold truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-white/40 text-xs truncate">{user?.role === 'MANAGER' ? t('manager') : t('technician')}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-sm text-white/50 hover:text-white hover:bg-white/8 transition-colors"
        >
          <LogOut size={16} />
          {t('logout')}
        </button>
      </div>
    </aside>
  );
}
