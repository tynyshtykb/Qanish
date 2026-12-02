import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CitedText from '../components/CitedText';
import OrnamentDivider from '../components/OrnamentDivider';
import { RamHorn, Shanyrak, TuyeTaban } from '../components/ornaments';
import { IconExternal, IconPin } from '../components/icons';
import { PLACES, PLACE_INDEX } from '../lib/data';
import { haversineKm } from '../lib/distance';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import s from './YouthPage.module.css';

const MUSEUMS = [
  { key: 'museumAlmaty', place: 'almaty' },
  { key: 'museumZhezdy', place: 'zhezdy' },
  { key: 'museumKarsakpay', place: 'karsakpay' },
  { key: 'museumUlytau', place: 'ulytau' },
];
const ULYTAU_PRESET = ['karsakpay', 'zhezdy', 'satbayev', 'zhezkazgan', 'ulytau'];

function TripPlanner() {
  const { t } = useTranslation();
  const L = useL();
  const navigate = useNavigate();
  const goToStop = useApp((st) => st.goToStop);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const stops = picked.map((id) => PLACES[PLACE_INDEX.get(id) ?? 0]);
  const legs = stops.slice(1).map((p, i) => ({ from: stops[i], to: p, km: haversineKm(stops[i].coords, p.coords) }));
  const total = legs.reduce((a, l) => a + l.km, 0);
  const fmt = (n: number) => Math.round(n).toLocaleString();

  return (
    <section className={`card card--corners ${s.trip}`} aria-labelledby="trip-title">
      <h2 id="trip-title">{t('youth.tripTitle')}</h2>
      <p className="muted">{t('youth.tripLead')}</p>
      <fieldset className={s.fieldset}>
        <legend className="visually-hidden">{t('youth.tripChoose')}</legend>
        {PLACES.map((p) => (
          <label key={p.id} className={s.check}>
            <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
            <span>{L(p.name)}</span>
            {picked.includes(p.id) && <span className={s.order}>{picked.indexOf(p.id) + 1}</span>}
          </label>
        ))}
      </fieldset>
      <div className={s.tripBtns}>
        <button type="button" className="chip" onClick={() => setPicked(ULYTAU_PRESET)}>
          {t('youth.tripPreset')}
        </button>
        <button type="button" className="chip" onClick={() => setPicked([])}>
          {t('youth.tripClear')}
        </button>
      </div>
      <div aria-live="polite">
        {legs.length === 0 ? (
          <p className="muted small">{t('youth.tripEmpty')}</p>
        ) : (
          <>
            <ol className={s.legs}>
              {legs.map((l, i) => (
                <li key={i}>
                  <span>{t('youth.tripLeg', { from: L(l.from.name), to: L(l.to.name) })}</span>
                  <b>
                    ≈ {fmt(l.km)} {t('common.km')}
                  </b>
                </li>
              ))}
            </ol>
            <p className={s.total}>{t('youth.tripTotal', { km: fmt(total) })}</p>
            <button
              type="button"
              className="btn btn--primary btn--small"
              onClick={() => {
                goToStop(PLACE_INDEX.get(picked[0]) ?? 0);
                navigate('/');
              }}
            >
              <IconPin /> {t('youth.tripShow')}
            </button>
          </>
        )}
      </div>
      <p className="small muted">{t('youth.tripNote')}</p>
    </section>
  );
}

export default function YouthPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goToStop = useApp((st) => st.goToStop);
  const showOnMap = (id: string) => {
    goToStop(PLACE_INDEX.get(id) ?? 0);
    navigate('/');
  };

  return (
    <div className="page">
      <div className="page__inner">
        <header className="page__head">
          <span className="eyebrow">{t('nav.youth')}</span>
          <h1>{t('youth.title')}</h1>
          <p className="lead">{t('youth.lead')}</p>
        </header>

        <div className="grid-cards">
          <article className="card card--corners">
            <RamHorn className={s.icon} />
            <h2 className={s.h}>{t('youth.clubTitle')}</h2>
            <p>{t('youth.clubText')}</p>
          </article>
          <article className="card card--corners">
            <Shanyrak className={s.icon} />
            <h2 className={s.h}>{t('youth.studyTitle')}</h2>
            <p>
              <CitedText text={t('youth.studyText')} />
            </p>
            <a href="https://satbayev.university/" target="_blank" rel="noopener noreferrer">
              {t('youth.studyLink')} <IconExternal style={{ width: '0.9em', height: '0.9em' }} />
            </a>
          </article>
          <article className="card card--corners">
            <TuyeTaban className={s.icon} />
            <h2 className={s.h}>{t('youth.checkTitle')}</h2>
            <p>{t('youth.checkText')}</p>
            <Link to="/method">{t('youth.checkLink')}</Link>
          </article>
        </div>

        <OrnamentDivider />

        <h2>{t('youth.museumsTitle')}</h2>
        <ul className={s.museums}>
          {MUSEUMS.map((m) => (
            <li key={m.key} className="card">
              <span>
                <CitedText text={t(`youth.${m.key}`)} />
              </span>
              <button type="button" className="btn btn--small" onClick={() => showOnMap(m.place)}>
                <IconPin /> {t('youth.onMap')}
              </button>
            </li>
          ))}
        </ul>

        <OrnamentDivider />
        <TripPlanner />
      </div>
    </div>
  );
}
