import type { CSSProperties, KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LAST_STOP, PLACES } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import { IconPause, IconPlay, IconReset } from './icons';
import s from './RouteControls.module.css';

const SPEEDS = [0.5, 1, 2];
const firstYear = (y?: string) => (y ? y.split(/[–/ ]/)[0] : '');

/** Play / pause / speed / reset + a scrubber whose ticks are the route's years. */
export default function RouteControls() {
  const { t } = useTranslation();
  const L = useL();
  const progress = useApp((st) => st.progress);
  const playing = useApp((st) => st.playing);
  const speed = useApp((st) => st.speed);
  const togglePlay = useApp((st) => st.togglePlay);
  const reset = useApp((st) => st.reset);
  const setSpeed = useApp((st) => st.setSpeed);
  const scrub = useApp((st) => st.scrub);
  const goToStop = useApp((st) => st.goToStop);

  const k = Math.round(progress);
  const reached = Math.floor(progress + 1e-6);
  const fill = `${(progress / LAST_STOP) * 100}%`;

  // Arrow keys jump between stops instead of tiny 0.01 steps.
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const map: Record<string, number> = {
      ArrowRight: Math.floor(progress + 1e-6) + 1,
      ArrowUp: Math.floor(progress + 1e-6) + 1,
      ArrowLeft: Math.ceil(progress - 1e-6) - 1,
      ArrowDown: Math.ceil(progress - 1e-6) - 1,
      Home: 0,
      End: LAST_STOP,
    };
    if (e.key in map) {
      e.preventDefault();
      goToStop(Math.max(0, Math.min(LAST_STOP, map[e.key])));
    }
  };

  return (
    <div className={s.bar} role="group" aria-label={t('controls.group')}>
      <div className={s.buttons}>
        <button type="button" className="btn btn--icon" onClick={reset} aria-label={t('controls.reset')} title={t('controls.reset')}>
          <IconReset />
        </button>
        <button
          type="button"
          className={`btn btn--primary btn--icon ${s.play}`}
          onClick={togglePlay}
          aria-label={playing ? t('controls.pause') : t('controls.play')}
          title={playing ? t('controls.pause') : t('controls.play')}
        >
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <div className={s.speed} role="group" aria-label={t('controls.speed')}>
          {SPEEDS.map((v) => (
            <button key={v} type="button" className="chip" aria-pressed={speed === v} onClick={() => setSpeed(v)}>
              {v}×
            </button>
          ))}
        </div>
      </div>

      <div className={s.track} style={{ '--fill': fill } as CSSProperties}>
        <input
          type="range"
          className={s.range}
          min={0}
          max={LAST_STOP}
          step={0.01}
          value={progress}
          onChange={(e) => scrub(Number(e.target.value))}
          onKeyDown={onKey}
          aria-label={t('controls.scrub')}
          aria-valuetext={t('controls.valueText', { n: k + 1, name: L(PLACES[k].name) })}
        />
        <ol className={s.ticks}>
          {PLACES.map((p, i) => (
            <li key={p.id} style={{ left: `${(i / LAST_STOP) * 100}%` }}>
              <button
                type="button"
                className={`${s.tick} ${i <= reached ? s.done : ''} ${i === k ? s.current : ''}`}
                onClick={() => goToStop(i)}
                aria-label={t('controls.goTo', { n: i + 1, name: L(p.name), year: p.year ?? '' })}
                title={`${L(p.name)} · ${p.year ?? ''}`}
              >
                <span className={s.tickYear}>{p.tick ?? firstYear(p.year)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
