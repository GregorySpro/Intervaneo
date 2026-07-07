import { redirect } from 'next/navigation';
import { isAdminAuthenticated } from '@/app/actions/admin-auth';
import AdminDashboardClient from './AdminDashboardClient';

const ADMIN_API = process.env.ADMIN_API_KEY ?? '';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

async function fetchAdmin<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/admin/${path}`, {
    headers: { 'X-Admin-Key': ADMIN_API },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Admin API error: ${res.status}`);
  return res.json() as Promise<T>;
}

interface Metrics {
  totalTenants: number;
  activeTenants: number;
  mrr: number;
  byPlan: { plan: string; count: number }[];
  recentTenants: { id: string; name: string; plan: string; isActive: boolean; createdAt: string }[];
}

interface TenantsResponse {
  tenants: {
    id: string;
    name: string;
    plan: string;
    isActive: boolean;
    subscriptionStatus: string;
    createdAt: string;
    _count: { users: number; interventions: number };
  }[];
  total: number;
}

export default async function AdminDashboardPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect('/admin-login');

  let metrics: Metrics | null = null;
  let tenantsData: TenantsResponse | null = null;

  try {
    [metrics, tenantsData] = await Promise.all([
      fetchAdmin<Metrics>('metrics'),
      fetchAdmin<TenantsResponse>('tenants'),
    ]);
  } catch {
    // Admin key not configured — show placeholder
  }

  return (
    <AdminDashboardClient
      metrics={metrics}
      tenants={tenantsData?.tenants ?? []}
      total={tenantsData?.total ?? 0}
    />
  );
}
