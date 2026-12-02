const KEY = 'satbayev-site-url';

/** Default public URL: VITE_SITE_URL at build time, otherwise the current page (without the #route). */
export function defaultSiteUrl() {
  const env = import.meta.env.VITE_SITE_URL as string | undefined;
  if (env) return env;
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export function siteUrl() {
  try {
    return localStorage.getItem(KEY) || defaultSiteUrl();
  } catch {
    return defaultSiteUrl();
  }
}

export function saveSiteUrl(url: string | null) {
  try {
    if (url) localStorage.setItem(KEY, url);
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
