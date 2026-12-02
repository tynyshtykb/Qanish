import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { LAST_STOP, PLACES, PLACE_INDEX, SOURCE_BY_ID, asset, placeById } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import type { L10n, Place, PlaceImage } from '../types';
import CitedText, { Cite } from './CitedText';
import ConfidenceBadge from './ConfidenceBadge';
import OrnamentDivider from './OrnamentDivider';
import VariantsBox from './VariantsBox';
import { IconLeft, IconPin, IconPlay, IconRight, IconSpark, IconToday } from './icons';
import { Shanyrak } from './ornaments';
import s from './PlacePanel.module.css';

/* ---------- figure / placeholders ---------- */

export function Figure({ image, className = '' }: { image: PlaceImage; className?: string }) {
  const { t } = useTranslation();
  const L = useL();
  return (
    <figure className={`${s.figure} ${className}`}>
      <img src={asset(image.src)} alt={L(image.alt)} loading="lazy" decoding="async" />
      <figcaption>
        {L(image.caption)}{' '}
        <span className={s.credit}>
          {t('place.author')}: {image.author} · {t('place.licence')}:{' '}
          {image.licenceUrl ? (
            <a href={image.licenceUrl} target="_blank" rel="noopener noreferrer">
              {image.licence}
            </a>
          ) : (
            image.licence
          )}{' '}
          ·{' '}
          <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
            {t('place.source')}: Wikimedia Commons
          </a>
        </span>
      </figcaption>
    </figure>
  );
}

function Placeholder({ title, text }: { title: string; text?: string }) {
  return (
    <figure className={s.placeholder}>
      <Shanyrak className={s.placeholderIcon} />
      <figcaption>
        <strong>{title}</strong>
        {text ? <span>{text}</span> : null}
      </figcaption>
    </figure>
  );
}

/* ---------- intro (no stop selected) ---------- */

function Intro() {
  const { t } = useTranslation();
  const L = useL();
  const play = useApp((st) => st.play);
  const startTour = useApp((st) => st.startTour);
  const goToStop = useApp((st) => st.goToStop);
  const portrait = placeById('almaty')?.image;

  return (
    <div className={s.intro}>
      <p className={s.projectLine}>{t('app.projectLine')}</p>
      <div className={s.heroRow}>
        <div>
          <span className="stamp">{t('hero.stamp')}</span>
          <h1 className={s.heroTitle}>{t('hero.title')}</h1>
          <p className={s.subtitle}>{t('hero.subtitle')}</p>
        </div>
      </div>
      {portrait && <Figure image={portrait} className={s.portrait} />}
      <p className={s.hook}>{t('hero.hook')}</p>
      <p className="small muted">{t('hero.research')}</p>
      <p>{t('hero.lead')}</p>
      <div className={s.ctas}>
        <button type="button" className="btn btn--primary" onClick={play}>
          <IconPlay /> {t('hero.start')}
        </button>
        <button type="button" className="btn btn--gold" onClick={startTour}>
          <IconPlay /> {t('hero.tour')}
        </button>
      </div>

      <OrnamentDivider />
      <h2 className={s.h2}>{t('hero.stops')}</h2>
      <ol className={s.stops}>
        {PLACES.map((p, i) => (
          <li key={p.id}>
            <button type="button" className={s.stop} onClick={() => goToStop(i)}>
              <span className={s.stopNum}>{i + 1}</span>
              <span className={s.stopText}>
                <span className={s.stopName}>{L(p.name)}</span>
                <span className={s.stopYear}>{p.year}</span>
              </span>
              {p.dateConfidence !== 'confirmed' && <ConfidenceBadge level={p.dateConfidence} compact />}
            </button>
          </li>
        ))}
      </ol>
      <OrnamentDivider />
      <p className={s.closing}>{t('hero.closing')}</p>
    </div>
  );
}

/* ---------- a selected stop ---------- */

function Detail({ place }: { place: Place }) {
  const { t } = useTranslation();
  const L = useL();
  const goToStop = useApp((st) => st.goToStop);
  const showAll = useApp((st) => st.showAll);
  const openSources = useApp((st) => st.openSources);
  const index = PLACE_INDEX.get(place.id) ?? 0;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const L10 = (o: L10n) => L(o);

  return (
    <article className={s.detail} aria-labelledby="place-title">
      <nav className={s.detailNav} aria-label={t('place.stop', { n: index + 1, total: PLACES.length })}>
        <button type="button" className="btn btn--small btn--ghost" onClick={showAll}>
          <IconLeft /> {t('place.all')}
        </button>
        <span className={s.counter}>{t('place.stop', { n: index + 1, total: PLACES.length })}</span>
        <span className={s.prevNext}>
          <button type="button" className="btn btn--icon btn--small" disabled={index === 0} onClick={() => goToStop(index - 1)} aria-label={t('place.prev')}>
            <IconLeft />
          </button>
          <button type="button" className="btn btn--icon btn--small" disabled={index === LAST_STOP} onClick={() => goToStop(index + 1)} aria-label={t('place.next')}>
            <IconRight />
          </button>
        </span>
      </nav>

      <p className="eyebrow">{t(`place.kind.${place.kind}`)}</p>
      <h2 id="place-title" ref={headingRef} tabIndex={-1} className={s.title}>
        {L(place.name)}
      </h2>
      <div className={s.metaRow}>
        {place.year && <span className="stamp">{place.year}</span>}
        <ConfidenceBadge level={place.dateConfidence} />
        <span className={`badge ${place.coordsApproximate ? 'badge--neutral' : 'badge--confirmed'}`} title={place.coordsApproximate ? t('place.approxHint') : undefined}>
          <IconPin /> {place.coordsApproximate ? t('place.approx') : t('place.exact')}
        </span>
      </div>

      {place.image?.src ? (
        <Figure image={place.image} />
      ) : !place.archive ? (
        <Placeholder title={t('place.imageNone')} />
      ) : null}
      {place.archive && <Placeholder title={t('place.archive')} text={L(place.archive)} />}

      <h3 className="visually-hidden">{t('place.story')}</h3>
      <p className={s.story}>
        <CitedText text={L(place.story)} />
      </p>

      {place.variants?.length ? <VariantsBox ids={place.variants} /> : null}

      {place.quote && (
        <blockquote className={s.quote}>
          <p>
            «{L10(place.quote.text)}» <Cite id={place.quote.sourceId} />
          </p>
        </blockquote>
      )}

      <section className="callout callout--today" aria-labelledby="today-h">
        <h3 id="today-h">
          <IconToday /> {t('place.today')}
        </h3>
        <p>
          <CitedText text={L(place.today)} />
        </p>
      </section>

      <section className="callout callout--why" aria-labelledby="why-h">
        <h3 id="why-h">
          <IconSpark /> {t('place.why')}
        </h3>
        <p>
          <CitedText text={L(place.why)} />
        </p>
        <p className={s.whyNote}>{t('place.whyNote')}</p>
      </section>

      <section aria-labelledby="src-h" className={s.sources}>
        <h3 id="src-h">{t('place.sources')}</h3>
        <ul>
          {place.sourceIds.map((n) => {
            const src = SOURCE_BY_ID.get(n);
            if (!src) return null;
            return (
              <li key={n}>
                <button type="button" className={s.srcBtn} onClick={() => openSources(n)}>
                  <span className={s.srcNum}>[{n}]</span> {src.title}
                  <span className={s.srcPub}> — {src.publisher}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}

/** Story panel: sidebar on desktop, bottom sheet on phones (see MapPage). */
export default function PlacePanel() {
  const { t } = useTranslation();
  const L = useL();
  const selectedId = useApp((st) => st.selectedId);
  const place = placeById(selectedId);
  const scroller = useRef<HTMLDivElement>(null);
  const index = place ? (PLACE_INDEX.get(place.id) ?? 0) + 1 : 0;

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [selectedId]);

  return (
    <div className={s.scroll} ref={scroller}>
      <p className="visually-hidden" aria-live="polite">
        {place ? t('map.marker', { n: index, name: L(place.name), year: place.year ?? '' }) : ''}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={place?.id ?? 'intro'}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
        >
          {place ? <Detail place={place} /> : <Intro />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
