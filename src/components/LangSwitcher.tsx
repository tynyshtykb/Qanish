import { useTranslation } from 'react-i18next';
import { LANGS } from '../types';
import { useLang } from '../lib/l10n';
import s from './TopBar.module.css';

const SHORT = { kk: 'ҚАЗ', en: 'ENG', ru: 'РУС' } as const;

export default function LangSwitcher() {
  const { t, i18n } = useTranslation();
  const lang = useLang();
  return (
    <div className={s.lang} role="group" aria-label={t('lang.label')}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          className={s.langBtn}
          aria-pressed={lang === l}
          aria-label={t(`lang.${l}`)}
          title={t(`lang.${l}`)}
          onClick={() => void i18n.changeLanguage(l)}
        >
          {SHORT[l]}
        </button>
      ))}
    </div>
  );
}
