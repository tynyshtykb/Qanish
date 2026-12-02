import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { L10n, Lang } from '../types';

export function useLang(): Lang {
  const { i18n } = useTranslation();
  const l = i18n.resolvedLanguage ?? i18n.language;
  return l === 'en' || l === 'ru' ? l : 'kk';
}

/** Returns a picker for localised data objects: `L(place.name)`. */
export function useL() {
  const lang = useLang();
  return useCallback((o: L10n | undefined) => (o ? o[lang] || o.kk : ''), [lang]);
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
