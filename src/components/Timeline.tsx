import { useEffect, useRef, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { TIMELINE } from '../lib/data';
import { prefersReducedMotion, useL } from '../lib/l10n';
import type { TimelineItem } from '../types';
import s from './Timeline.module.css';

/** Horizontal animated timeline 1899 → 1964 → 2026. Arrow keys move between milestones. */
export default function Timeline({ activeId, onSelect }: { activeId: string; onSelect: (item: TimelineItem) => void }) {
  const { t } = useTranslation();
  const L = useL();
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-id="${activeId}"]`);
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [activeId]);

  const onKey = (e: KeyboardEvent, idx: number) => {
    const target =
      e.key === 'ArrowRight' ? idx + 1 : e.key === 'ArrowLeft' ? idx - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TIMELINE.length - 1 : null;
    if (target === null) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(TIMELINE.length - 1, target));
    onSelect(TIMELINE[n]);
    scroller.current?.querySelector<HTMLElement>(`[data-id="${TIMELINE[n].id}"]`)?.focus();
  };

  return (
    <div className={s.scroller} ref={scroller}>
      <ol className={s.list} aria-label={t('timeline.listLabel')}>
        {TIMELINE.map((it, idx) => {
          const active = it.id === activeId;
          return (
            <motion.li
              key={it.id}
              className={s.item}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + idx * 0.045, duration: 0.4 }}
            >
              <button
                type="button"
                data-id={it.id}
                className={`${s.node} ${active ? s.active : ''} ${it.final ? s.final : ''}`}
                aria-current={active ? 'step' : undefined}
                tabIndex={active ? 0 : -1}
                onClick={() => onSelect(it)}
                onKeyDown={(e) => onKey(e, idx)}
              >
                <span className={s.dot} data-conf={it.confidence} aria-hidden="true" />
                <span className={s.year}>{it.year}</span>
                <span className={s.title}>{L(it.title)}</span>
                {!it.final && <span className="visually-hidden"> — {t(`confidence.${it.confidence}`)}</span>}
              </button>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
