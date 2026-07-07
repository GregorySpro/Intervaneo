'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

const VALID = ['fr', 'en', 'es'] as const;

export async function setLocale(locale: string) {
  if (!(VALID as readonly string[]).includes(locale)) return;
  (await cookies()).set('locale', locale, {
    maxAge: 365 * 24 * 60 * 60,
    path: '/',
  });
  revalidatePath('/', 'layout');
}
