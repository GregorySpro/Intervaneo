import type { I18nRecord } from '@/types';

/**
 * Pick the right translation from a JSON i18n field.
 * Falls back: preferred locale → 'fr' → original text.
 */
export function localized(
  i18nField: I18nRecord | null | undefined,
  fallback: string,
  locale: string,
): string {
  if (!i18nField) return fallback;
  return i18nField[locale] ?? i18nField['fr'] ?? fallback;
}
