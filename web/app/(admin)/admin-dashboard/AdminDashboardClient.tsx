'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { adminLogout } from '@/app/actions/admin-auth';
import { Logo } from '@/components/logo';
import { LogOut, Users, TrendingUp, DollarSign, Shield, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

type Plan = 'STARTER' | 'PRO' | 'ENTERPRISE';

interface Tenant {
  id: string;
  name: string;
  plan: string;
  isActive: boolean;
  subscriptionStatus: string;
  createdAt: string;
  _count: { users: number; interventions: number };
}

interface Metrics {
  totalTenants: number;
  activeTenants: number;
  mrr: number;
  byPlan: { plan: string; count: number }[];
  recentTenants: { id: string; name: string; plan: string; isActive: boolean; createdAt: string }[];
}

const PLAN_COLOR: Record<string, string> = {
  STARTER: '#6366f1',
  PRO: '#FF5533',
  ENTERPRISE: '#f59e0b',
};

const STATUS_COLOR: Record<string, string> = {
  active: '#22c55e',
  trialing: '#6366f1',
  past_due: '#f59e0b',
  canceled: '#9ca3af',
  suspended: '#ef4444',
};

export default function AdminDashboardClient({
  metrics,
  tenants: initialTenants,
  total,
}: {
  metrics: Metrics | null;
  tenants: Tenant[];
  total: number;
}) {
  const router = useRouter();
  const [tenants, setTenants] = useState(initialTenants);
  const [isPending, startTransition] = useTransition();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleLogout = async () => {
    await adminLogout();
    router.push('/admin-login');
  };

  const updateTenant = async (id: string, body: Record<string, unknown>, endpoint: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/admin/tenants/${id}/${endpoint}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setTenants((prev) => prev.map((t) => (t.id === id ? { ...t, ...updated } : t)));
      toast.success('Mise à jour effectuée');
    } catch {
      toast.error('Erreur lors de la mise à jour');
    } finally {
      setActionLoading(null);
    }
  };

  const notConfigured = !metrics;

  return (
    <div className="min-h-screen" style={{ background: '#0D0F17' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-white/8">
        <div className="flex items-center gap-3">
          <Logo size={32} />
          <div>
            <p className="text-white font-bold text-sm">intervaneo</p>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#FF5533' }}>Admin</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-white/8 transition-colors"
          style={{ color: 'rgba(255,255,255,0.5)' }}
        >
          <LogOut size={15} />
          Déconnexion
        </button>
      </div>

      <div className="p-8 max-w-7xl mx-auto">
        {notConfigured ? (
          <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
            <Shield size={48} style={{ color: 'rgba(255,255,255,0.15)' }} />
            <p className="text-white font-bold text-lg">Admin non configuré</p>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Définissez <code className="px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.1)' }}>ADMIN_API_KEY</code>, <code className="px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.1)' }}>ADMIN_PASSWORD</code> et <code className="px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.1)' }}>ADMIN_SESSION_SECRET</code> dans votre <code>.env</code>
            </p>
          </div>
        ) : (
          <>
            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Entreprises', value: metrics.totalTenants, icon: Users, color: '#6366f1' },
                { label: 'Actives', value: metrics.activeTenants, icon: CheckCircle, color: '#22c55e' },
                { label: 'MRR', value: `${metrics.mrr} €`, icon: DollarSign, color: '#FF5533' },
                { label: 'Churn', value: `${Math.round(((metrics.totalTenants - metrics.activeTenants) / Math.max(metrics.totalTenants, 1)) * 100)}%`, icon: TrendingUp, color: '#f59e0b' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: `${color}20` }}>
                    <Icon size={18} style={{ color }} />
                  </div>
                  <p className="text-2xl font-black text-white">{value}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</p>
                </div>
              ))}
            </div>

            {/* Plans distribution */}
            <div className="rounded-2xl p-6 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h2 className="text-white font-bold mb-4">Répartition des plans</h2>
              <div className="flex gap-4 flex-wrap">
                {metrics.byPlan.map(({ plan, count }) => (
                  <div key={plan} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: PLAN_COLOR[plan] ?? '#9ca3af' }} />
                    <span className="text-sm text-white">{plan}</span>
                    <span className="text-sm font-bold" style={{ color: 'rgba(255,255,255,0.5)' }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tenants table */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                <h2 className="text-white font-bold">Entreprises ({total})</h2>
                <button
                  onClick={() => startTransition(() => router.refresh())}
                  disabled={isPending}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg hover:bg-white/8 transition-colors"
                  style={{ color: 'rgba(255,255,255,0.5)' }}
                >
                  <RefreshCw size={12} className={isPending ? 'animate-spin' : ''} />
                  Actualiser
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      {['Nom', 'Plan', 'Statut', 'Utilisateurs', 'Interventions', 'Créée le', 'Actions'].map((h) => (
                        <th key={h} className="text-left px-6 py-3 text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.35)' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tenants.map((tenant) => (
                      <tr key={tenant.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td className="px-6 py-4">
                          <p className="text-white font-semibold">{tenant.name}</p>
                          <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{tenant.id.slice(0, 8)}…</p>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={tenant.plan}
                            onChange={(e) => updateTenant(tenant.id, { plan: e.target.value }, 'plan')}
                            disabled={actionLoading === tenant.id}
                            className="text-xs font-bold px-2 py-1 rounded-lg border-0 outline-none cursor-pointer"
                            style={{ background: `${PLAN_COLOR[tenant.plan] ?? '#9ca3af'}22`, color: PLAN_COLOR[tenant.plan] ?? '#9ca3af' }}
                          >
                            <option value="STARTER">STARTER</option>
                            <option value="PRO">PRO</option>
                            <option value="ENTERPRISE">ENTERPRISE</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <div className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_COLOR[tenant.subscriptionStatus] ?? '#9ca3af' }} />
                            <span style={{ color: STATUS_COLOR[tenant.subscriptionStatus] ?? '#9ca3af' }}>
                              {tenant.subscriptionStatus}
                            </span>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-white">{tenant._count.users}</td>
                        <td className="px-6 py-4 text-white">{tenant._count.interventions}</td>
                        <td className="px-6 py-4 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                          {new Date(tenant.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => updateTenant(tenant.id, { isActive: !tenant.isActive }, 'active')}
                            disabled={actionLoading === tenant.id}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                            style={{
                              background: tenant.isActive ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)',
                              color: tenant.isActive ? '#ef4444' : '#22c55e',
                            }}
                          >
                            {tenant.isActive
                              ? <><XCircle size={12} /> Suspendre</>
                              : <><CheckCircle size={12} /> Activer</>
                            }
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
