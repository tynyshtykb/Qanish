import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Timeline from '../components/Timeline';
import MapView from '../components/MapViewLeaflet';
import CitedText from '../components/CitedText';
import ConfidenceBadge from '../components/ConfidenceBadge';
import VariantsBox from '../components/VariantsBox';
import { Tumar } from '../components/ornaments';
import { IconPin } from '../components/icons';
import { LAST_STOP, PLACE_INDEX, TIMELINE, placeById } from '../lib/data';
import { useL } from '../lib/l10n';
import { useApp } from '../store';
import type { TimelineItem } from '../types';
import s from './TimelinePage.module.css';

function syncMap(item: TimelineItem) {
  const st = useApp.getState();
  if (item.placeId) st.goToStop(PLACE_INDEX.get(item.placeId) ?? 0, { zoom: 6 });
  else {
    useApp.setState({ target: LAST_STOP, selectedId: null, playing: false });
    st.requestCamera({ kind: 'all' });
  }
}

export default function TimelinePage() {
  const { t } = useTranslation();
  const L = useL();
  const [activeId, setActiveId] = useState(TIMELINE[0].id);
  const item = TIMELINE.find((x) => x.id === activeId) ?? TIMELINE[0];
  const place = placeById(item.placeId);

  const select = (it: TimelineItem) => {
    setActiveId(it.id);
    syncMap(it);
  };

  useEffect(() => {
    syncMap(TIMELINE[0]);
  }, []);

  return (
    <div className="page">
      <div className="page__inner">
        <header className="page__head">
          <span className="eyebrow">{t('timeline.subtitle')}</span>
          <h1>{t('timeline.title')}</h1>
          <p className="lead">{t('timeline.lead')}</p>
        </header>

        <Timeline activeId={activeId} onSelect={select} />

        <div className={s.grid}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={item.id}
              className={`card card--corners ${s.detail} ${item.final ? s.final : ''}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              aria-live="polite"
            >
              <div className={s.meta}>
                <span className="stamp">{item.year}</span>
                {!item.final && <ConfidenceBadge level={item.confidence} />}
              </div>
              <h2>{L(item.title)}</h2>
              {item.final && <Tumar className={s.tumar} />}
              <p className={s.text}>
                <CitedText text={L(item.text)} />
              </p>
              {item.variants?.length ? <VariantsBox ids={item.variants} /> : null}
              <p className={s.place}>
                <IconPin /> {place ? L(place.name) : t('timeline.noPlace')}
              </p>
              <Link to="/" className="btn btn--primary">
                {t('timeline.showOnMap')}
              </Link>
            </motion.article>
          </AnimatePresence>
          <div className={s.mini}>
            <MapView variant="mini" />
          </div>
        </div>
      </div>
    </div>
  );
}
