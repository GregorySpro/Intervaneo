import type { I18nRecord } from '@/types';
import { getLocales } from 'expo-localization';

const SUPPORTED = ['fr', 'en', 'es'];

/** Detect device locale, mapped to a supported one (default: 'fr'). */
export function getDeviceLocale(): string {
  const lang = getLocales()[0]?.languageCode ?? 'fr';
  return SUPPORTED.includes(lang) ? lang : 'fr';
}

/**
 * Pick the right translation from a JSON i18n field.
 * Falls back: device locale → 'fr' → original text.
 */
export function localized(
  i18nField: I18nRecord | null | undefined,
  fallback: string,
  locale?: string,
): string {
  if (!i18nField) return fallback;
  const l = locale ?? getDeviceLocale();
  return i18nField[l] ?? i18nField['fr'] ?? fallback;
}
