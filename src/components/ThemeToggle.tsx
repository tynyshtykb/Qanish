import { useTranslation } from 'react-i18next';
import { useApp } from '../store';
import { IconMoon, IconSun } from './icons';

/** Light = day steppe (ivory/blue), dark = night steppe (blue/gold). */
export default function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useApp((s) => s.theme);
  const toggle = useApp((s) => s.toggleTheme);
  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');
  return (
    <button type="button" className="btn btn--ghost btn--icon" onClick={toggle} aria-label={label} title={label}>
      {theme === 'dark' ? <IconSun /> : <IconMoon />}
    </button>
  );
}
