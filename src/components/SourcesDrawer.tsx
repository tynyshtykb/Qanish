import { useEffect, useRef, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../store';
import { SOURCES } from '../lib/data';
import { IconClose } from './icons';
import SourceList from './SourceList';
import s from './SourcesDrawer.module.css';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Global sources drawer. Opened from the top bar or any [n] citation. */
export default function SourcesDrawer() {
  const { t } = useTranslation();
  const open = useApp((st) => st.sourcesOpen);
  const focusId = useApp((st) => st.sourceFocus);
  const close = useApp((st) => st.closeSources);
  const panelRef = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      if (!returnTo.current) returnTo.current = document.activeElement as HTMLElement | null;
      const id = window.setTimeout(() => {
        const target = focusId != null ? document.getElementById(`drawer-src-${focusId}`) : panelRef.current?.querySelector<HTMLElement>('h2');
        target?.scrollIntoView({ block: focusId != null ? 'center' : 'start' });
        target?.focus({ preventScroll: true });
      }, 60);
      return () => window.clearTimeout(id);
    }
    if (returnTo.current) {
      returnTo.current.focus?.();
      returnTo.current = null;
    }
  }, [open, focusId]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    const nodes = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className={s.backdrop}
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            key="drawer"
            ref={panelRef}
            className={s.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sources-drawer-title"
            onKeyDown={onKeyDown}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', ease: [0.22, 0.8, 0.24, 1], duration: 0.35 }}
          >
            <header className={s.head}>
              <h2 id="sources-drawer-title" tabIndex={-1}>
                {t('sources.title')} <span className={s.count}>{t('sources.count', { count: SOURCES.length })}</span>
              </h2>
              <button type="button" className="btn btn--icon" onClick={close} aria-label={t('sources.close')}>
                <IconClose />
              </button>
            </header>
            <div className={s.scroll}>
              <p className={`callout small ${s.rule}`}>{t('sources.rule')}</p>
              <p className="small">
                <Link to="/sources" onClick={close}>
                  {t('method.sourcesLink')}
                </Link>
                {' · '}
                <Link to="/method" onClick={close}>
                  {t('nav.method')}
                </Link>
              </p>
              <SourceList idPrefix="drawer-src" highlightId={focusId} />
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
