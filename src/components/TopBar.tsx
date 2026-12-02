import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../store';
import { Shanyrak } from './ornaments';
import { IconBook, IconClose, IconMenu, IconPlay } from './icons';
import LangSwitcher from './LangSwitcher';
import ThemeToggle from './ThemeToggle';
import s from './TopBar.module.css';

const LINKS = [
  { to: '/', key: 'map', end: true },
  { to: '/timeline', key: 'timeline' },
  { to: '/sources', key: 'sources' },
  { to: '/photos', key: 'photos' },
  { to: '/quiz', key: 'quiz' },
  { to: '/method', key: 'method' },
  { to: '/youth', key: 'youth' },
  { to: '/qr', key: 'qr' },
];

export default function TopBar() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const startTour = useApp((st) => st.startTour);
  const openSources = useApp((st) => st.openSources);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <header className={`${s.bar} hide-in-tour`}>
      <NavLink to="/" className={s.brand} aria-label={t('app.title')}>
        <Shanyrak className={s.logo} />
        <span className={s.brandText}>
          <span className={s.brandName}>{t('app.logo')}</span>
          <span className={s.brandSub}>{t('app.fullName')}</span>
        </span>
      </NavLink>

      <nav className={`${s.nav} ${menuOpen ? s.navOpen : ''}`} aria-label={t('nav.main')} id="main-nav">
        <ul>
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.end} className={({ isActive }) => `${s.link} ${isActive ? s.active : ''}`}>
                {t(`nav.${l.key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className={s.actions}>
        <button type="button" className={`btn btn--gold btn--small ${s.tourBtn}`} onClick={startTour} title={t('tour.startLong')}>
          <IconPlay />
          <span className={s.tourLabel}>{t('tour.start')}</span>
        </button>
        <button type="button" className={`btn btn--ghost btn--icon ${s.sourcesBtn}`} onClick={() => openSources(null)} aria-label={t('sources.open')} title={t('sources.open')}>
          <IconBook />
        </button>
        <LangSwitcher />
        <ThemeToggle />
        <button
          type="button"
          className={`btn btn--ghost btn--icon ${s.menuBtn}`}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          aria-label={t('nav.menu')}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <IconClose /> : <IconMenu />}
        </button>
      </div>
    </header>
  );
}
