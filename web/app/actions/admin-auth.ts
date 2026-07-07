'use server';

import { cookies } from 'next/headers';

export async function adminLogin(password: string): Promise<{ ok: boolean }> {
  const adminPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!adminPassword || password !== adminPassword) {
    return { ok: false };
  }

  const sessionValue = process.env.ADMIN_SESSION_SECRET ?? '';
  const cookieStore = await cookies();
  cookieStore.set('admin_session', sessionValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 8, // 8 hours
    path: '/',
  });

  return { ok: true };
}

export async function adminLogout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('admin_session');
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session')?.value;
  const expected = process.env.ADMIN_SESSION_SECRET ?? '';
  return !!expected && session === expected;
}
