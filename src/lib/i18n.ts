import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import kk from '../i18n/kk.json';
import en from '../i18n/en.json';
import ru from '../i18n/ru.json';
import type { Lang } from '../types';

const KEY = 'satbayev-lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'kk' || saved === 'en' || saved === 'ru') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'kk'; // Kazakh is the default language of the platform
}

void i18n.use(initReactI18next).init({
  resources: { kk: { translation: kk }, en: { translation: en }, ru: { translation: ru } },
  lng: initialLang(),
  fallbackLng: 'kk',
  supportedLngs: ['kk', 'en', 'ru'],
  interpolation: { escapeValue: false },
});

function syncDocument(lng: string) {
  document.documentElement.lang = lng;
  document.title = i18n.t('app.title');
}

i18n.on('languageChanged', (lng) => {
  syncDocument(lng);
  try {
    localStorage.setItem(KEY, lng);
  } catch {
    /* ignore */
  }
});
syncDocument(i18n.language);

export default i18n;
