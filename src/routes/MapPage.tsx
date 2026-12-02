import { useRef, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import MapView from '../components/MapView';
import PlaceScene from '../components/PlaceScene';
import BusHud from '../components/BusHud';
import PlacePanel from '../components/PlacePanel';
import RouteControls from '../components/RouteControls';
import BeforeAfterSlider from '../components/BeforeAfterSlider';
import { CompassRose } from '../components/ornaments';
import { BusIcon } from '../components/Bus';
import { IconLayers } from '../components/icons';
import { useApp, type Sheet } from '../store';
import s from './MapPage.module.css';

const ORDER: Sheet[] = ['peek', 'half', 'full'];

export default function MapPage() {
  const { t } = useTranslation();
  const sheet = useApp((st) => st.sheet);
  const setSheet = useApp((st) => st.setSheet);
  const thenNow = useApp((st) => st.thenNow);
  const setThenNow = useApp((st) => st.setThenNow);
  const busMode = useApp((st) => st.busMode);
  const setBusMode = useApp((st) => st.setBusMode);
  const panelRef = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);

  // Bottom-sheet drag on the handle (phones only).
  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    const el = panelRef.current;
    if (!el || window.innerWidth >= 768) return;
    drag.current = { y: e.clientY, h: el.getBoundingClientRect().height, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    el.style.transition = 'none';
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const el = panelRef.current;
    if (!d || !el) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 6) d.moved = true;
    el.style.height = `${Math.max(110, Math.min(window.innerHeight * 0.9, d.h - dy))}px`;
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const el = panelRef.current;
    drag.current = null;
    if (!d || !el) return;
    el.style.transition = '';
    el.style.height = '';
    if (!d.moved) return; // a tap is handled by onClick
    const h = d.h - (e.clientY - d.y);
    const vh = window.innerHeight;
    const targets: [Sheet, number][] = [['peek', 150], ['half', vh * 0.52], ['full', vh * 0.88]];
    const nearest = targets.reduce((a, b) => (Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a));
    setSheet(nearest[0]);
  };
  const cycle = () => {
    if (drag.current?.moved) return;
    setSheet(ORDER[(ORDER.indexOf(sheet) + 1) % ORDER.length]);
  };

  return (
    <div className={s.page} data-sheet={sheet}>
      <aside ref={panelRef} className={`${s.panel} hide-in-tour`} aria-label={t('panel.label')} id="story-panel">
        <button
          type="button"
          className={s.handle}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onClick={cycle}
          aria-expanded={sheet !== 'peek'}
          aria-controls="story-panel"
          aria-label={sheet === 'full' ? t('panel.collapse') : t('panel.expand')}
        >
          <span className={s.grip} />
        </button>
        <PlacePanel />
      </aside>

      <section className={s.mapArea} aria-label={t('map.label')}>
        <MapView />
        <CompassRose className={`${s.compass} hide-in-tour`} />
        <button
          type="button"
          className={`btn ${s.thenNowBtn} hide-in-tour`}
          aria-pressed={thenNow}
          onClick={() => setThenNow(!thenNow)}
        >
          <IconLayers /> {t('thenNow.toggle')}
        </button>
        <button type="button" className={`btn ${s.busBtn} hide-in-tour`} aria-pressed={busMode} onClick={() => setBusMode(!busMode)}>
          <BusIcon className={s.busIcon} /> {t('bus.toggle')}
        </button>
        {!busMode && <BeforeAfterSlider />}
        {busMode && <BusHud />}
        {!busMode && (
          <div className={`${s.controls} hide-in-tour`}>
            <RouteControls />
          </div>
        )}
        <PlaceScene />
      </section>
    </div>
  );
}
