import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ConfidenceBadge from '../components/ConfidenceBadge';
import CitedText, { Cite } from '../components/CitedText';
import OrnamentDivider from '../components/OrnamentDivider';
import ShanyrakLoader from '../components/ShanyrakLoader';
import { DISPUTES, PEOPLE, UNVERIFIED } from '../lib/data';
import { useL } from '../lib/l10n';
import type { Confidence } from '../types';
import s from './MethodPage.module.css';

const SurveyChart = lazy(() => import('../components/SurveyChart'));
const LEVELS: Confidence[] = ['confirmed', 'sources-differ', 'unverified'];

export default function MethodPage() {
  const { t } = useTranslation();
  const L = useL();

  return (
    <div className="page">
      <div className="page__narrow">
        <header className="page__head">
          <span className="eyebrow">{t('nav.method')}</span>
          <h1>{t('method.title')}</h1>
          <p className="lead">{t('method.lead')}</p>
          <p className="small muted">{t('hero.research')}</p>
        </header>

        <ol className={s.rules}>
          {(['r1', 'r2', 'r3', 'r4', 'r5', 'r6'] as const).map((k) => (
            <li key={k}>{t(`method.${k}`)}</li>
          ))}
        </ol>

        <h2>{t('method.legendTitle')}</h2>
        <ul className={s.legend}>
          {LEVELS.map((lv) => (
            <li key={lv}>
              <ConfidenceBadge level={lv} />
              <span>{t(`confidence.hint.${lv}`)}</span>
            </li>
          ))}
        </ul>

        <OrnamentDivider />

        <h2 id="disputed">{t('method.disputedTitle')}</h2>
        <p>{t('method.disputedLead')}</p>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">{t('method.colTopic')}</th>
                <th scope="col">{t('method.colVariants')}</th>
              </tr>
            </thead>
            <tbody>
              {DISPUTES.map((d) => (
                <tr key={d.id}>
                  <th scope="row">
                    {L(d.topic)} <ConfidenceBadge level="sources-differ" compact />
                  </th>
                  <td>
                    <ul className={s.variants}>
                      {d.variants.map((v, i) => (
                        <li key={i}>
                          <strong>{L(v.value)}</strong>{' '}
                          {v.sourceIds.map((n) => (
                            <Cite key={n} id={n} />
                          ))}
                        </li>
                      ))}
                    </ul>
                    {d.note && (
                      <p className={s.note}>
                        <CitedText text={L(d.note)} />
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className={s.spaced}>{t('method.unverifiedTitle')}</h2>
        <ul className={s.unverified}>
          {UNVERIFIED.map((u) => (
            <li key={u.id} className="card">
              <p className={s.uTopic}>
                <ConfidenceBadge level="unverified" /> {L(u.topic)}
              </p>
              <p>
                <CitedText text={L(u.note)} />
              </p>
            </li>
          ))}
        </ul>

        <h2 className={s.spaced}>{t('people.title')}</h2>
        <p className="small muted">{t('people.note')}</p>
        <ul className={s.unverified}>
          {PEOPLE.map((p) => (
            <li key={p.id} className="card">
              <p className={s.uTopic}>
                {L(p.name)} <span className="badge badge--neutral">{t(`people.relation.${p.relation}`)}</span> <ConfidenceBadge level={p.confidence} />
              </p>
              <p>
                <CitedText text={L(p.text)} />
              </p>
            </li>
          ))}
        </ul>

        <OrnamentDivider />

        <h2>{t('method.imagesTitle')}</h2>
        <p>{t('method.imagesText')}</p>
        <h2>{t('method.mapsTitle')}</h2>
        <p>{t('method.mapsText')}</p>
        <p>
          <Link to="/sources">{t('method.sourcesLink')}</Link>
        </p>

        <OrnamentDivider />

        <Suspense fallback={<ShanyrakLoader />}>
          <SurveyChart />
        </Suspense>
      </div>
    </div>
  );
}
