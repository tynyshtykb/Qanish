import { LAST_STOP } from './data';
import { prefersReducedMotion } from './l10n';
import { useApp } from '../store';

const SEG_SECONDS = 2.6;
const DWELL_SECONDS = 1.8;
const DWELL_REDUCED = 3.2;

/** Expedition playback: animates `progress` (play / pause / speed / animate-to-stop). Returns a stop function. */
export function startRouteEngine(): () => void {
  let raf = 0;
  let last = performance.now();
  let dwell = 0;
  let wasPlaying = false;

  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const s = useApp.getState();
    const reduced = prefersReducedMotion();
    if (s.playing && !wasPlaying) dwell = 0;
    wasPlaying = s.playing;

    if (s.target !== null) {
      const diff = s.target - s.progress;
      if (reduced || Math.abs(diff) < 1e-3) {
        s._setProgress(s.target);
        s._clearTarget();
      } else {
        const rate = Math.max(0.9, Math.abs(diff) / 2.2);
        s._setProgress(s.progress + Math.sign(diff) * Math.min(Math.abs(diff), rate * dt));
      }
    } else if (s.playing) {
      if (dwell > 0) {
        dwell -= dt * s.speed;
        if (dwell <= 0) {
          const k = Math.round(s.progress);
          if (k < LAST_STOP) s.requestCamera({ kind: 'segment', from: k, to: k + 1 });
        }
      } else {
        const nextStop = Math.floor(s.progress + 1e-6) + 1;
        const next = reduced ? nextStop : s.progress + (dt * s.speed) / SEG_SECONDS;
        if (next >= nextStop - 1e-6) {
          s._arrive(nextStop);
          if (nextStop >= LAST_STOP) s.pause();
          else dwell = reduced ? DWELL_REDUCED : DWELL_SECONDS;
        } else s._setProgress(next);
      }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
