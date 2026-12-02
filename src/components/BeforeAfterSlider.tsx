import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { PLACES, PLACE_INDEX, placeById } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import CitedText from './CitedText';
import { IconClose, IconPin, IconToday } from './icons';
import { Shanyrak } from './ornaments';
import s from './BeforeAfterSlider.module.css';

/**
 * Then → Now comparison: a draggable (and keyboard-operable) divider that
 * reveals the historical-style map on the left and present-day satellite
 * imagery on the right, plus the "What is here today?" card.
 */
export default function BeforeAfterSlider() {
  const { t } = useTranslation();
  const L = useL();
  const on = useApp((st) => st.thenNow);
  const swipe = useApp((st) => st.swipe);
  const gl = useApp((st) => st.glMap);
  const storedMode = useApp((st) => st.compareMode);
  const mode = gl ? 'fade' : storedMode;
  const setSwipe = useApp((st) => st.setSwipe);
  const setMode = useApp((st) => st.setCompareMode);
  const setThenNow = useApp((st) => st.setThenNow);
  const selectedId = useApp((st) => st.selectedId);
  const goToStop = useApp((st) => st.goToStop);
  const overlay = useRef<HTMLDivElement>(null);
  const place = placeById(selectedId);
  const pct = Math.round(swipe * 100);

  const fromPointer = (e: PointerEvent) => {
    const r = overlay.current?.getBoundingClientRect();
    if (r) setSwipe((e.clientX - r.left) / r.width);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.05;
    const next: Record<string, number> = { ArrowLeft: swipe - step, ArrowRight: swipe + step, Home: 0, End: 1, PageUp: swipe + 0.25, PageDown: swipe - 0.25 };
    if (e.key in next) {
      e.preventDefault();
      setSwipe(next[e.key]);
    }
  };

  return (
    <AnimatePresence>
      {on && (
        <motion.div key="then-now" className={s.root} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
          <div className={s.overlay} ref={overlay}>
            {mode === 'swipe' && (
              <div className={s.divider} style={{ left: `${pct}%` }}>
                <span className={s.side} data-side="then">
                  {t('thenNow.then')}
                  <small>{t('thenNow.thenHint')}</small>
                </span>
                <div
                  className={s.handle}
                  role="slider"
                  tabIndex={0}
                  aria-label={t('thenNow.slider')}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  aria-valuetext={`${t('thenNow.then')} ${pct}% · ${t('thenNow.now')} ${100 - pct}%`}
                  onKeyDown={onKey}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    fromPointer(e);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e);
                  }}
                >
                  <Shanyrak className={s.handleIcon} />
                </div>
                <span className={s.side} data-side="now">
                  {t('thenNow.now')}
                  <small>{t('thenNow.nowHint')}</small>
                </span>
              </div>
            )}
          </div>

          <section className={`card card--corners ${s.card}`} aria-labelledby="today-title">
            <header className={s.cardHead}>
              <h2 id="today-title">
                <IconToday /> {t('place.today')}
              </h2>
              <button type="button" className="btn btn--icon btn--small" onClick={() => setThenNow(false)} aria-label={t('thenNow.close')}>
                <IconClose />
              </button>
            </header>

            <label className="visually-hidden" htmlFor="then-now-place">
              {t('thenNow.pick')}
            </label>
            <select
              id="then-now-place"
              className={s.select}
              value={selectedId ?? ''}
              onChange={(e) => goToStop(PLACE_INDEX.get(e.target.value) ?? 0)}
            >
              {PLACES.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {i + 1}. {L(p.name)}
                </option>
              ))}
            </select>

            {place ? (
              <div className={s.today}>
                <p>
                  <CitedText text={L(place.today)} />
                </p>
                <p className={s.coords}>
                  <IconPin /> {place.coordsApproximate ? t('place.approx') : t('place.exact')} · {place.coords[0].toFixed(2)}°N{' '}
                  {place.coords[1].toFixed(2)}°E
                </p>
              </div>
            ) : (
              <p>{t('thenNow.pick')}</p>
            )}

            {!gl && <div className={s.modes} role="group" aria-label={t('thenNow.mode')}>
              <button type="button" className="chip" aria-pressed={mode === 'swipe'} onClick={() => setMode('swipe')}>
                {t('thenNow.swipe')}
              </button>
              <button type="button" className="chip" aria-pressed={mode === 'fade'} onClick={() => setMode('fade')}>
                {t('thenNow.fade')}
              </button>
            </div>}
            {mode === 'fade' && (
              <div className={s.fade}>
                <span aria-hidden="true">{t('thenNow.then')}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={pct}
                  onChange={(e) => setSwipe(Number(e.target.value) / 100)}
                  aria-label={t('thenNow.slider')}
                  aria-valuetext={`${t('thenNow.now')} ${pct}%`}
                />
                <span aria-hidden="true">{t('thenNow.now')}</span>
              </div>
            )}
            <p className={s.imagery}>{t('thenNow.imagery')}</p>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
