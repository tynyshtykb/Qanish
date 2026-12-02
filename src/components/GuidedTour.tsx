import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LAST_STOP, PLACE_INDEX, TOUR, placeById } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import CitedText from './CitedText';
import { IconClose, IconFullscreen, IconLeft, IconPause, IconPlay, IconReset, IconRight } from './icons';
import { Shanyrak } from './ornaments';
import s from './GuidedTour.module.css';

const TOTAL_MS = TOUR.reduce((a, st) => a + st.durationMs, 0);
const STARTS = TOUR.map((_, i) => TOUR.slice(0, i).reduce((a, st) => a + st.durationMs, 0));

/** "▶ 90-second tour": presentation mode with large captions for a projector. */
export default function GuidedTour() {
  const { t } = useTranslation();
  const L = useL();
  const active = useApp((st) => st.tourActive);
  const stopTour = useApp((st) => st.stopTour);
  const navigate = useNavigate();
  const location = useLocation();
  const [i, setI] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const step = TOUR[i];
  const finished = i === TOUR.length - 1 && elapsed >= step.durationMs;

  const exit = useCallback(() => {
    stopTour();
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined);
  }, [stopTour]);

  // start / stop
  useEffect(() => {
    if (!active) return;
    document.documentElement.setAttribute('data-tour', 'on');
    setI(0);
    setElapsed(0);
    setPaused(false);
    if (location.pathname !== '/') navigate('/');
    return () => document.documentElement.removeAttribute('data-tour');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // enter a step: drive the shared map state
  useEffect(() => {
    if (!active) return;
    const st = useApp.getState();
    const cur = TOUR[i];
    if (cur.placeId) {
      st.goToStop(PLACE_INDEX.get(cur.placeId) ?? 0, { zoom: cur.zoom });
    } else if (i === 0) {
      useApp.setState({ progress: 0, target: null, selectedId: null, playing: false });
      st.requestCamera({ kind: 'all' });
    } else {
      useApp.setState({ target: LAST_STOP, selectedId: null, playing: false });
      st.requestCamera({ kind: 'all' });
    }
    setElapsed(0);
  }, [active, i]);

  // timer
  useEffect(() => {
    if (!active || paused || finished) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      setElapsed((e) => e + dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, paused, finished, i]);

  useEffect(() => {
    if (active && elapsed >= step.durationMs && i < TOUR.length - 1) setI(i + 1);
  }, [active, elapsed, step.durationMs, i]);

  const go = useCallback((n: number) => {
    setI(Math.max(0, Math.min(TOUR.length - 1, n)));
    setElapsed(0);
  }, []);
  const restart = () => {
    setPaused(false);
    if (i === 0) setElapsed(0);
    else go(0);
  };

  // keyboard
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit();
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'ArrowRight') go(i + 1);
      else if (e.key === 'ArrowLeft') go(i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, exit, go, i]);

  const place = placeById(step.placeId);
  const overall = Math.min(TOTAL_MS, STARTS[i] + Math.min(elapsed, step.durationMs));

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          className={s.tour}
          role="region"
          aria-label={t('tour.title')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className={s.top}>
            <span className={s.brand}>
              <Shanyrak className={s.logo} /> {t('app.title')}
            </span>
            <span className={s.hint}>{t('tour.hint')}</span>
            <button type="button" className="btn btn--small" onClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)}>
              <IconFullscreen /> {t('tour.fullscreen')}
            </button>
            <button type="button" className="btn btn--small btn--gold" onClick={exit}>
              <IconClose /> {t('tour.exit')} (Esc)
            </button>
          </div>

          <div className={s.box}>
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                className={s.caption}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }}
              >
                <div className={s.head}>
                  <span className={`stamp ${s.stamp}`}>{step.stamp}</span>
                  {place && <h2 className={s.place}>{L(place.name)}</h2>}
                </div>
                <p className={s.text} aria-live="polite">
                  <CitedText text={L(step.caption)} interactive={false} />
                </p>
              </motion.div>
            </AnimatePresence>

            <div
              className={s.progress}
              role="progressbar"
              aria-label={t('tour.progress')}
              aria-valuemin={0}
              aria-valuemax={Math.round(TOTAL_MS / 1000)}
              aria-valuenow={Math.round(overall / 1000)}
            >
              {TOUR.map((st, n) => (
                <span key={st.id} style={{ flexGrow: st.durationMs }}>
                  <span
                    style={{
                      transform: `scaleX(${n < i ? 1 : n > i ? 0 : Math.min(1, elapsed / st.durationMs)})`,
                    }}
                  />
                </span>
              ))}
            </div>

            <div className={s.controls}>
              <button type="button" className="btn btn--icon" onClick={() => go(i - 1)} disabled={i === 0} aria-label={t('tour.prev')}>
                <IconLeft />
              </button>
              {finished ? (
                <button type="button" className="btn btn--primary" onClick={restart}>
                  <IconReset /> {t('tour.restart')}
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={() => setPaused((p) => !p)}>
                  {paused ? <IconPlay /> : <IconPause />} {paused ? t('tour.resume') : t('tour.pause')}
                </button>
              )}
              <button type="button" className="btn btn--icon" onClick={() => go(i + 1)} disabled={i === TOUR.length - 1} aria-label={t('tour.next')}>
                <IconRight />
              </button>
              <span className={s.counter}>
                {t('tour.step', { n: i + 1, total: TOUR.length })} · {Math.round(overall / 1000)} / {Math.round(TOTAL_MS / 1000)} s
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
