import { useTranslation } from 'react-i18next';
import { BUS_STOPS, BUS_STOP_KM, BUS_TOTAL_KM } from '../lib/bus';
import { placeById } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import { BusIcon } from './Bus';
import ConfidenceBadge from './ConfidenceBadge';
import { IconPause, IconPlay, IconReset, IconRight } from './icons';
import s from './BusHud.module.css';

const SPEEDS = [0.5, 1, 2];

/** Controls + "bus window" HUD for the symbolic school-excursion route. */
export default function BusHud() {
  const { t } = useTranslation();
  const L = useL();
  const playing = useApp((st) => st.busPlaying);
  const state = useApp((st) => st.busState);
  const speed = useApp((st) => st.busSpeed);
  const km = useApp((st) => st.busKm);
  const stop = useApp((st) => st.busStop);
  const passengers = useApp((st) => st.busPassengers);
  const glMap = useApp((st) => st.glMap);
  const { busPlay, busPause, busReset, busSetSpeed, setBusMode } = useApp.getState();

  if (glMap === false) {
    return (
      <div className={`card ${s.hud}`} role="status">
        <p className="small">{t('bus.needs3d')}</p>
        <button type="button" className="btn btn--small" onClick={() => setBusMode(false)}>
          {t('bus.close')}
        </button>
      </div>
    );
  }

  const label = state === 'driving' ? t('bus.driving') : state === 'stopped' ? t('bus.stopped') : t('bus.ready');
  return (
    <section className={`card ${s.hud}`} aria-label={t('bus.title')}>
      <header className={s.head}>
        <BusIcon className={s.icon} />
        <div>
          <h2 className={s.title}>{t('bus.title')}</h2>
          <p className={s.symbolic}>{t('bus.symbolic')}</p>
        </div>
        <button type="button" className="btn btn--small btn--ghost" onClick={() => setBusMode(false)}>
          {t('bus.close')}
        </button>
      </header>

      <div className={s.controls} role="group" aria-label={t('bus.controls')}>
        <button type="button" className="btn btn--icon" onClick={busReset} aria-label={t('controls.reset')} title={t('controls.reset')}>
          <IconReset />
        </button>
        <button type="button" className="btn btn--primary btn--icon" onClick={playing ? busPause : busPlay} aria-label={playing ? t('controls.pause') : t('controls.play')}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <button type="button" className="btn btn--small" onClick={() => window.dispatchEvent(new Event('satbayev:bus-skip'))} aria-label={t('bus.skip')}>
          {t('bus.skip')} <IconRight />
        </button>
        <div className={s.speed} role="group" aria-label={t('controls.speed')}>
          {SPEEDS.map((v) => (
            <button key={v} type="button" className="chip" aria-pressed={speed === v} onClick={() => busSetSpeed(v)}>
              {v}×
            </button>
          ))}
        </div>
      </div>

      <p className={s.status} aria-live="polite">
        {label} · {Math.round(km)} / {Math.round(BUS_TOTAL_KM)} {t('common.km')}
      </p>

      <ol className={s.stops} aria-label={t('bus.stops')}>
        {BUS_STOPS.map((id, i) => {
          const p = placeById(id);
          const done = passengers.includes(id);
          return (
            <li key={id} className={`${done ? s.done : ''} ${i === stop && state !== 'idle' ? s.here : ''}`}>
              <span className={s.dot} />
              <span>{p ? L(p.name) : id}</span>
              <span className={s.km}>{Math.round(BUS_STOP_KM[i])} {t('common.km')}</span>
            </li>
          );
        })}
      </ol>

      <div className={s.windows} aria-label={t('bus.passengers')}>
        {BUS_STOPS.map((id) => {
          const p = placeById(id);
          const on = passengers.includes(id);
          return (
            <div key={id} className={`${s.win} ${on ? s.winOn : ''}`}>
              {on && p ? (
                <>
                  <strong>{L(p.name)}</strong>
                  <span>{p.year}</span>
                  <ConfidenceBadge level={p.dateConfidence} compact />
                </>
              ) : (
                <span className="visually-hidden">{t('bus.empty')}</span>
              )}
            </div>
          );
        })}
      </div>
      <p className="small muted">{t('bus.hint')}</p>
    </section>
  );
}
