import 'leaflet/dist/leaflet.css';
import '../styles/map.css';
import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import { PLACES, PLACE_INDEX } from '../lib/data';
import { prefersReducedMotion, useL } from '../lib/l10n';
import { useApp, type CameraRequest } from '../store';
import { placeMarkerHtml } from './ornaments';
import RouteAnimation from './RouteAnimation';

export const ALL_BOUNDS = L.latLngBounds(PLACES.map((p) => p.coords));

// OpenStreetMap standard tiles; the "historical" (sepia) and "night" looks are CSS filters (map.css).
const OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const ESRI_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
export const ESRI_ATTR =
  'Imagery &copy; <a href="https://www.esri.com/">Esri</a> — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';

type Variant = 'full' | 'mini';

/* ---------------- markers ---------------- */

const iconCache = new Map<string, L.DivIcon>();
function placeIcon(n: number, big: boolean, cls: string) {
  const key = `${n}|${big}|${cls}`;
  let icon = iconCache.get(key);
  if (!icon) {
    icon = L.divIcon({
      className: 'pm-wrap',
      html: placeMarkerHtml(n, big, cls),
      iconSize: big ? [48, 48] : [22, 22],
      iconAnchor: big ? [24, 24] : [11, 11],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

function PlaceMarkers() {
  const map = useMap();
  const { t } = useTranslation();
  const L10 = useL();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const selectedId = useApp((s) => s.selectedId);
  const reached = useApp((s) => Math.floor(s.progress + 1e-6));
  const enterPlace = useApp((s) => s.enterPlace);
  const big = zoom >= 6;
  const labels = zoom >= 8;

  return (
    <>
      {PLACES.map((p, i) => {
        const selected = p.id === selectedId;
        const cls = `${selected ? 'is-selected' : ''} ${i <= reached ? 'is-visited' : ''}`;
        const label = t('map.marker', { n: i + 1, name: L10(p.name), year: p.year ?? '' });
        return (
          <Marker
            key={`${p.id}|${label}`}
            position={p.coords}
            icon={placeIcon(i + 1, big, cls)}
            title={label}
            keyboard
            riseOnHover
            zIndexOffset={selected ? 600 : 0}
            eventHandlers={{
              click: () => enterPlace(i),
              // Leaflet makes markers focusable (role="button") but Enter/Space do not click a div.
              keypress: (e: L.LeafletKeyboardEvent) => {
                const k = e.originalEvent.key;
                if (k === 'Enter' || k === ' ') {
                  e.originalEvent.preventDefault();
                  enterPlace(i);
                }
              },
            }}
          >
            <Tooltip key={labels ? 'perm' : 'hover'} direction="top" offset={[0, big ? -22 : -10]} opacity={1} className="pm-tip" permanent={labels}>
              {L10(p.name)}
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}

/* ---------------- camera ---------------- */

/** Space taken by overlays at the bottom of the map (route controls, mobile sheet). */
function bottomInset(variant: Variant) {
  if (variant === 'mini') return 20;
  if (document.documentElement.getAttribute('data-tour') === 'on') return Math.round(window.innerHeight * 0.3);
  if (window.innerWidth < 768) {
    const sheet = useApp.getState().sheet;
    const h = sheet === 'peek' ? 150 : sheet === 'half' ? window.innerHeight * 0.5 : 0;
    return Math.round(h + 90);
  }
  return 120;
}

function MapController({ variant }: { variant: Variant }) {
  const map = useMap();

  useEffect(() => {
    const run = (c: CameraRequest | null) => {
      if (!c) return;
      const reduced = prefersReducedMotion();
      const bottom = bottomInset(variant);
      const padTL = L.point(30, 30);
      const padBR = L.point(30, bottom);
      if (c.kind === 'all') {
        const o = { paddingTopLeft: padTL, paddingBottomRight: padBR };
        if (reduced) map.fitBounds(ALL_BOUNDS, { ...o, animate: false });
        else map.flyToBounds(ALL_BOUNDS, { ...o, duration: 1.4 });
      } else if (c.kind === 'segment') {
        const b = L.latLngBounds([PLACES[c.from].coords, PLACES[c.to].coords]);
        const o = { paddingTopLeft: L.point(70, 70), paddingBottomRight: L.point(70, bottom + 40), maxZoom: 7 };
        if (reduced) map.fitBounds(b, { ...o, animate: false });
        else map.flyToBounds(b, { ...o, duration: 1.5 });
      } else if (c.kind === 'enter' || c.kind === 'exit') {
        const p = PLACES[PLACE_INDEX.get(c.id) ?? 0];
        const zoom = c.kind === 'enter' ? p.nowZoom ?? 12 : 7;
        if (c.kind === 'enter') map.once('moveend', () => useApp.getState()._sceneReady(c.id));
        if (reduced) {
          map.setView(p.coords, zoom, { animate: false });
          if (c.kind === 'enter') window.setTimeout(() => useApp.getState()._sceneReady(c.id), 50);
        } else map.flyTo(p.coords, zoom, { duration: c.kind === 'enter' ? 2.2 : 1.6 });
      } else {
        const p = PLACES[PLACE_INDEX.get(c.id) ?? 0];
        const zoom = c.zoom ?? 7;
        // shift the centre so the point sits in the visible area above bottom overlays
        const pt = map.project(p.coords, zoom).add([0, bottom / 2 - 15]);
        const center = map.unproject(pt, zoom);
        if (reduced) map.setView(center, zoom, { animate: false });
        else map.flyTo(center, zoom, { duration: 1.7, easeLinearity: 0.2 });
      }
    };
    run(useApp.getState().camera);
    const unsub = useApp.subscribe((s, prev) => {
      if (s.camera !== prev.camera) run(s.camera);
    });
    const ro = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    ro.observe(map.getContainer());
    return () => {
      unsub();
      ro.disconnect();
    };
  }, [map, variant]);

  return null;
}

/* ---------------- Then → Now (satellite pane) ---------------- */

/**
 * Adds Esri World Imagery in its own pane above the base map and clips it with
 * the swipe position (or fades it). The base map stays underneath, so the
 * left side shows the historical-style map and the right side the present day.
 */
function ThenNowLayer() {
  const map = useMap();
  const on = useApp((s) => s.thenNow);

  useEffect(() => {
    if (!on) return;
    const pane = map.getPane('now') ?? map.createPane('now');
    pane.style.zIndex = '250';
    pane.classList.add('leaflet-now-pane');
    const layer = L.tileLayer(ESRI_URL, { pane: 'now', attribution: ESRI_ATTR, maxZoom: 18 }).addTo(map);

    const update = () => {
      const s = useApp.getState();
      if (s.compareMode === 'swipe') {
        const size = map.getSize();
        const nw = map.containerPointToLayerPoint([0, 0]);
        const se = map.containerPointToLayerPoint(size);
        const x = nw.x + size.x * s.swipe;
        pane.style.clip = `rect(${nw.y}px, ${se.x}px, ${se.y}px, ${x}px)`;
        pane.style.opacity = '1';
      } else {
        pane.style.clip = 'auto';
        pane.style.opacity = String(s.swipe);
      }
    };

    // smooth crossfade in
    pane.style.transition = 'opacity 0.8s ease';
    pane.style.opacity = '0';
    const fadeIn = requestAnimationFrame(() => requestAnimationFrame(update));
    const stopTransition = window.setTimeout(() => (pane.style.transition = ''), 900);

    map.on('move zoom resize', update);
    const unsub = useApp.subscribe((s, prev) => {
      if (s.swipe !== prev.swipe || s.compareMode !== prev.compareMode) update();
    });

    return () => {
      cancelAnimationFrame(fadeIn);
      window.clearTimeout(stopTransition);
      unsub();
      map.off('move zoom resize', update);
      pane.style.transition = 'opacity 0.6s ease';
      pane.style.opacity = '0';
      window.setTimeout(() => {
        layer.remove();
        pane.style.clip = 'auto';
        pane.style.transition = '';
      }, 650);
    };
  }, [map, on]);

  return null;
}

/* ---------------- view ---------------- */

export default function MapViewLeaflet({ variant = 'full' }: { variant?: Variant }) {
  return (
    <MapContainer
      bounds={ALL_BOUNDS}
      boundsOptions={{ padding: [40, 40] }}
      className={`map map--${variant}`}
      zoomControl={false}
      scrollWheelZoom={variant === 'full'}
      minZoom={3}
      maxZoom={18}
      worldCopyJump
    >
      <TileLayer url={OSM_URL} attribution={OSM_ATTR} maxZoom={19} className="tiles-base" />
      <ZoomControl position="topleft" />
      <RouteAnimation />
      <PlaceMarkers />
      <MapController variant={variant} />
      {variant === 'full' && <ThenNowLayer />}
    </MapContainer>
  );
}
