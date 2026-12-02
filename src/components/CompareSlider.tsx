import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shanyrak } from './ornaments';
import s from './CompareSlider.module.css';

/** Then | Now divider: draggable and keyboard-operable (← → Home End). `then` shows on the left. */
export default function CompareSlider({ then, now, thenLabel, nowLabel }: { then: ReactNode; now: ReactNode; thenLabel: string; nowLabel: string }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(50);

  const fromX = (x: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setPct(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 5;
    const next: Record<string, number> = { ArrowLeft: pct - step, ArrowRight: pct + step, Home: 0, End: 100 };
    if (e.key in next) {
      e.preventDefault();
      setPct(Math.max(0, Math.min(100, next[e.key])));
    }
  };

  return (
    <div className={s.box} ref={box}>
      <div className={s.layer}>{now}</div>
      <div className={s.layer} style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
        {then}
      </div>
      <span className={`${s.tag} ${s.tagThen}`}>{thenLabel}</span>
      <span className={`${s.tag} ${s.tagNow}`}>{nowLabel}</span>
      <div className={s.divider} style={{ left: `${pct}%` }}>
        <div
          className={s.handle}
          role="slider"
          tabIndex={0}
          aria-label={t('thenNow.slider')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-valuetext={`${thenLabel} ${Math.round(pct)}% · ${nowLabel} ${Math.round(100 - pct)}%`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fromX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) fromX(e.clientX);
          }}
        >
          <Shanyrak className={s.icon} />
        </div>
      </div>
    </div>
  );
}
