import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { PLACE_INDEX, SOURCE_BY_ID, placeById } from '../lib/data';
import { mercatorBox } from '../lib/geo';
import { useCreditLine } from '../lib/credit';
import { useL } from '../lib/l10n';
import { photoSrc, photoUsable, photosForPlace } from '../lib/photos';
import { useApp } from '../store';
import CitedText from './CitedText';
import CompareSlider from './CompareSlider';
import ConfidenceBadge from './ConfidenceBadge';
import PhotoCard from './PhotoCard';
import SceneFallback from './SceneFallback';
import VariantsBox from './VariantsBox';
import { IconLeft, IconSpark, IconToday } from './icons';
import s from './PlaceScene.module.css';

/** Esri World Imagery as a single static picture of the place ("now"). */
function esriExport(coords: [number, number], zoom: number) {
  const box = mercatorBox(coords, zoom, 1000, 640).map((v) => Math.round(v)).join(',');
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${box}&bboxSR=3857&imageSR=3857&size=1000,640&format=jpg&f=image`;
}

/**
 * The immersive place scene, opened after the 3D fly-in. The "then" layer is the place's photograph
 * (or an original SVG scene if there is none yet); the "now" layer is satellite imagery.
 */
export default function PlaceScene() {
  const { t } = useTranslation();
  const L = useL();
  const credit = useCreditLine();
  const sceneId = useApp((st) => st.sceneId);
  const exitScene = useApp((st) => st.exitScene);
  const openSources = useApp((st) => st.openSources);
  const sourcesOpen = useApp((st) => st.sourcesOpen);
  const head = useRef<HTMLHeadingElement>(null);
  const [satFailed, setSatFailed] = useState(false);
  const place = placeById(sceneId);

  useEffect(() => {
    if (!sceneId) return;
    setSatFailed(false);
    head.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !useApp.getState().sourcesOpen && !document.querySelector('[role="dialog"][aria-modal="true"]')) exitScene();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sceneId, exitScene, sourcesOpen]);

  const photos = place ? photosForPlace(place.id) : [];
  const photo = photos.find(photoUsable);
  const index = place ? (PLACE_INDEX.get(place.id) ?? 0) + 1 : 0;

  return (
    <AnimatePresence>
      {place && (
        <motion.section
          key={place.id}
          className={s.scene}
          aria-label={L(place.name)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        >
          <header className={s.top}>
            <button type="button" className="btn btn--gold" onClick={exitScene}>
              <IconLeft /> {t('scene.back')}
            </button>
            <nav aria-label={t('scene.breadcrumb')} className={s.crumbs}>
              <span>{t('nav.map')}</span> <span aria-hidden="true">›</span> <strong aria-current="page">{L(place.name)}</strong>
            </nav>
            <span className={s.esc}>{t('scene.esc')}</span>
          </header>

          <div className={s.body}>
            <div className={s.media}>
              {/* "develops" like a photograph: sepia → colour */}
              <div className={s.develop}>
                <CompareSlider
                  thenLabel={photo?.year ? `${t('thenNow.then')} · ${photo.year}` : t('thenNow.then')}
                  nowLabel={t('thenNow.now')}
                  then={
                    photo ? (
                      <img src={photoSrc(photo)} alt={L(photo.title)} className={s.thenImg} />
                    ) : (
                      <SceneFallback label={`${L(place.name)} — ${t('scene.noPhoto')}`} />
                    )
                  }
                  now={
                    satFailed ? (
                      <SceneFallback label={t('scene.satFailed')} />
                    ) : (
                      <img src={esriExport(place.coords, (place.nowZoom ?? 12) + 1)} alt={`${L(place.name)} — ${t('thenNow.nowHint')}`} onError={() => setSatFailed(true)} />
                    )
                  }
                />
              </div>
              <p className={s.credits}>
                {photo ? credit(photo) : t('scene.noPhoto')} · {t('thenNow.imagery')}
              </p>
            </div>

            <article className={s.text}>
              <p className="eyebrow">{t(`place.kind.${place.kind}`)} · {t('place.stop', { n: index, total: 10 })}</p>
              <h2 ref={head} tabIndex={-1} className={s.title}>
                {L(place.name)}
              </h2>
              <div className={s.meta}>
                {place.year && <span className="stamp">{place.year}</span>}
                <ConfidenceBadge level={place.dateConfidence} />
              </div>
              <p className={s.story}>
                <CitedText text={L(place.story)} />
              </p>
              {place.variants?.length ? <VariantsBox ids={place.variants} /> : null}
              <section className="callout callout--today">
                <h3>
                  <IconToday /> {t('place.today')}
                </h3>
                <p>
                  <CitedText text={L(place.today)} />
                </p>
              </section>
              <section className="callout callout--why">
                <h3>
                  <IconSpark /> {t('place.why')}
                </h3>
                <p>
                  <CitedText text={L(place.why)} />
                </p>
                <p className="small muted">{t('place.whyNote')}</p>
              </section>
              {photo && photos.length > 0 && <PhotoCard photo={photo} gallery={photos} compact />}
              <ul className={s.srcs}>
                {place.sourceIds.map((n) => (
                  <li key={n}>
                    <button type="button" onClick={() => openSources(n)}>
                      [{n}] {SOURCE_BY_ID.get(n)?.title}
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
