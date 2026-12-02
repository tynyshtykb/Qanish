import { useTranslation } from 'react-i18next';
import { Shanyrak } from './ornaments';
import s from './ShanyrakLoader.module.css';

/** Loading spinner: a slowly rotating шаңырақ (yurt crown). */
export default function ShanyrakLoader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className={s.wrap} role="status" aria-live="polite">
      <Shanyrak className={s.icon} />
      <span className={s.label}>{label ?? t('app.loading')}</span>
    </div>
  );
}
