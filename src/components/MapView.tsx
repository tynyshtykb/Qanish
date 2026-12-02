import 'maplibre-gl/dist/maplibre-gl.css';
import '../styles/map.css';
import { useEffect, useRef, useState } from 'react';
import maplibregl, { type LngLatBoundsLike, type StyleSpecification } from 'maplibre-gl';
import GLMap, { Marker, useMap } from 'react-map-gl/maplibre';
import { useTranslation } from 'react-i18next';
import { PLACES, PLACE_INDEX } from '../lib/data';
import { startRouteEngine } from '../lib/engine';
import { buildRoute } from '../lib/geo';
import { prefersReducedMotion, useL } from '../lib/l10n';
import { useApp, type CameraRequest } from '../store';
import { EXPEDITION_HTML, placeMarkerHtml } from './ornaments';
import BusRoute from './BusRoute';
import MapViewLeaflet from './MapViewLeaflet';

const OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const ESRI_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTR = 'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community';
const TERRAIN_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

/** MapLibre zoom = Leaflet zoom − 1 (512 px vs 256 px tiles). */
const ml = (z: number) => z - 1;

const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: { type: 'raster', tiles: [OSM_URL], tileSize: 256, maxzoom: 19, attribution: OSM_ATTR },
    sat: { type: 'raster', tiles: [ESRI_URL], tileSize: 256, maxzoom: 18, attribution: ESRI_ATTR },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#efe4cd' } },
    { id: 'osm', type: 'raster', source: 'osm' },
    { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-opacity': 0 } },
  ],
};

const THEME_PAINT = {
  light: { 'raster-saturation': -0.45, 'raster-contrast': -0.08, 'raster-brightness-min': 0.04, 'raster-brightness-max': 1, 'raster-hue-rotate': 8 },
  dark: { 'raster-saturation': -0.55, 'raster-contrast': 0.05, 'raster-brightness-min': 0, 'raster-brightness-max': 0.42, 'raster-hue-rotate': 190 },
} as const;
const ROUTE_COLORS = {
  light: { line: '#b5532b', casing: '#f6efe0' },
  dark: { line: '#e9a066', casing: '#0f2f57' },
};

export function webglSupported() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/* ---------------- markers ---------------- */

function PlaceMarkers({ zoom }: { zoom: number }) {
  const { t } = useTranslation();
  const L10 = useL();
  const selectedId = useApp((s) => s.selectedId);
  const reached = useApp((s) => Math.floor(s.progress + 1e-6));
  const enterPlace = useApp((s) => s.enterPlace);
  const big = zoom >= 5;
  const labels = zoom >= 7;
  const size = big ? 48 : 22;

  return (
    <>
      {PLACES.map((p, i) => {
        const cls = `${p.id === selectedId ? 'is-selected' : ''} ${i <= reached ? 'is-visited' : ''}`;
        const label = t('map.marker', { n: i + 1, name: L10(p.name), year: p.year ?? '' });
        return (
          <Marker
            key={p.id}
            longitude={p.coords[1]}
            latitude={p.coords[0]}
            anchor="center"
            style={{ zIndex: p.id === selectedId ? 5 : 1 }}
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              enterPlace(i);
            }}
          >
            <div
              className="pm-wrap gl-pm"
              role="button"
              tabIndex={0}
              aria-label={label}
              title={label}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  enterPlace(i);
                }
              }}
            >
              <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: placeMarkerHtml(i + 1, big, cls) }} />
              {labels && <span className="pm-label">{L10(p.name)}</span>}
            </div>
          </Marker>
        );
      })}
    </>
  );
}

/* ---------------- expedition route (self-drawing line + compass) ---------------- */

function GLRoute() {
  const { current } = useMap();
  const theme = useApp((s) => s.theme);

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;
    const route = buildRoute(PLACES.map((p) => p.coords));
    const lngLat = (pts: [number, number][]) => pts.map(([la, ln]) => [ln, la]);
    const feature = (coords: number[][]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: coords } });
    const c = ROUTE_COLORS[useApp.getState().theme];

    if (!map.getSource('route-planned')) {
      map.addSource('route-planned', { type: 'geojson', data: feature(lngLat(route.latlngs)) });
      map.addSource('route-drawn', { type: 'geojson', data: feature(lngLat(route.sliceAt(0))) });
      map.addLayer({ id: 'route-planned', type: 'line', source: 'route-planned', paint: { 'line-color': c.line, 'line-opacity': 0.5, 'line-width': 2, 'line-dasharray': [0.5, 3] }, layout: { 'line-cap': 'round' } });
      map.addLayer({ id: 'route-casing', type: 'line', source: 'route-drawn', paint: { 'line-color': c.casing, 'line-opacity': 0.9, 'line-width': 8 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      map.addLayer({ id: 'route-drawn', type: 'line', source: 'route-drawn', paint: { 'line-color': c.line, 'line-width': 4 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
    }

    const el = document.createElement('div');
    el.className = 'exp-wrap';
    el.style.cssText = 'width:44px;height:44px;pointer-events:none';
    el.innerHTML = EXPEDITION_HTML;
    const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([route.latlngs[0][1], route.latlngs[0][0]]).addTo(map);

    const render = (p: number) => {
      const { latlng, bearing } = route.pointAt(p);
      marker.setLngLat([latlng[1], latlng[0]]);
      const rot = el.querySelector<SVGElement>('.exp-rot');
      if (rot) rot.style.transform = `rotate(${bearing - map.getBearing()}deg)`;
      (map.getSource('route-drawn') as maplibregl.GeoJSONSource | undefined)?.setData(feature(lngLat(route.sliceAt(p))));
    };
    render(useApp.getState().progress);
    const unsub = useApp.subscribe((s, prev) => {
      if (s.progress !== prev.progress) render(s.progress);
    });
    const onRotate = () => render(useApp.getState().progress);
    map.on('rotate', onRotate);
    const stop = startRouteEngine();
    return () => {
      stop();
      unsub();
      map.off('rotate', onRotate);
      marker.remove();
    };
  }, [current]);

  useEffect(() => {
    const map = current?.getMap();
    if (!map || !map.getLayer('route-drawn')) return;
    const c = ROUTE_COLORS[theme];
    map.setPaintProperty('route-planned', 'line-color', c.line);
    map.setPaintProperty('route-drawn', 'line-color', c.line);
    map.setPaintProperty('route-casing', 'line-color', c.casing);
  }, [current, theme]);

  return null;
}

/* ---------------- satellite crossfade (enter-place and Then → Now) ---------------- */

function SatelliteFade() {
  const { current } = useMap();
  const theme = useApp((s) => s.theme);

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;
    const paint = THEME_PAINT[theme];
    for (const [k, v] of Object.entries(paint)) map.setPaintProperty('osm', k, v);
  }, [current, theme]);

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;
    let lastFull = false;
    const apply = () => {
      const s = useApp.getState();
      const full = !!(s.entering || s.sceneId);
      const target = full ? 1 : s.thenNow ? s.swipe : 0;
      if (full !== lastFull) {
        // slow, cinematic crossfade when a place is entered or left
        map.setPaintProperty('sat', 'raster-opacity-transition', { duration: prefersReducedMotion() ? 0 : 2200, delay: 0 });
        lastFull = full;
      } else map.setPaintProperty('sat', 'raster-opacity-transition', { duration: prefersReducedMotion() ? 0 : 250, delay: 0 });
      map.setPaintProperty('sat', 'raster-opacity', target);
    };
    apply();
    return useApp.subscribe((s, prev) => {
      if (s.entering !== prev.entering || s.sceneId !== prev.sceneId || s.thenNow !== prev.thenNow || s.swipe !== prev.swipe) apply();
    });
  }, [current]);

  return null;
}

/* ---------------- camera ---------------- */

const ALL: LngLatBoundsLike = (() => {
  const lngs = PLACES.map((p) => p.coords[1]);
  const lats = PLACES.map((p) => p.coords[0]);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
})();

function bottomInset() {
  if (document.documentElement.getAttribute('data-tour') === 'on') return Math.round(window.innerHeight * 0.3);
  if (window.innerWidth < 768) {
    const sheet = useApp.getState().sheet;
    const h = sheet === 'peek' ? 150 : sheet === 'half' ? window.innerHeight * 0.5 : 0;
    return Math.round(h + 90);
  }
  return 120;
}

function Camera() {
  const { current } = useMap();

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;
    const run = (c: CameraRequest | null) => {
      if (!c) return;
      const reduced = prefersReducedMotion();
      const bottom = bottomInset();
      const dur = (ms: number) => (reduced ? 0 : ms);
      if (c.kind === 'all') {
        map.fitBounds(ALL, { padding: { top: 40, left: 40, right: 40, bottom }, pitch: 0, bearing: 0, duration: dur(1500) });
      } else if (c.kind === 'segment') {
        const a = PLACES[c.from].coords;
        const b = PLACES[c.to].coords;
        map.fitBounds([[Math.min(a[1], b[1]), Math.min(a[0], b[0])], [Math.max(a[1], b[1]), Math.max(a[0], b[0])]], {
          padding: { top: 70, left: 70, right: 70, bottom: bottom + 40 }, maxZoom: ml(7), pitch: 0, bearing: 0, duration: dur(1500),
        });
      } else if (c.kind === 'place') {
        const p = PLACES[PLACE_INDEX.get(c.id) ?? 0];
        map.flyTo({ center: [p.coords[1], p.coords[0]], zoom: ml(c.zoom ?? 7), pitch: 0, bearing: 0, padding: { top: 0, left: 0, right: 0, bottom }, duration: dur(1800), essential: true });
      } else if (c.kind === 'enter') {
        // Signature move: dive into the place in 3D, crossfading to satellite on the way.
        const p = PLACES[PLACE_INDEX.get(c.id) ?? 0];
        const id = c.id;
        map.once('moveend', () => useApp.getState()._sceneReady(id));
        map.flyTo({ center: [p.coords[1], p.coords[0]], zoom: 13, pitch: 65, bearing: 20, padding: { top: 0, left: 0, right: 0, bottom: 0 }, duration: dur(3500), essential: true });
        if (reduced) window.setTimeout(() => useApp.getState()._sceneReady(id), 60);
      } else if (c.kind === 'exit') {
        const p = PLACES[PLACE_INDEX.get(c.id) ?? 0];
        map.flyTo({ center: [p.coords[1], p.coords[0]], zoom: ml(7.5), pitch: 0, bearing: 0, padding: { top: 0, left: 0, right: 0, bottom }, duration: dur(2600), essential: true });
      }
    };
    run(useApp.getState().camera);
    const unsub = useApp.subscribe((s, prev) => {
      if (s.camera !== prev.camera) run(s.camera);
    });
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(map.getContainer());
    return () => {
      unsub();
      ro.disconnect();
    };
  }, [current]);

  return null;
}

/* ---------------- view ---------------- */

function GLView({ onFail }: { onFail: () => void }) {
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(5);
  const lastZoomBucket = useRef(5);

  return (
    <GLMap
      mapLib={maplibregl}
      mapStyle={STYLE}
      initialViewState={{ bounds: ALL, fitBoundsOptions: { padding: 40 } }}
      maxPitch={80}
      minZoom={2}
      maxZoom={17}
      style={{ position: 'absolute', inset: 0, background: 'var(--bg-deep)' }}
      attributionControl
      onLoad={(e) => {
        const map = e.target;
        // 3D terrain (free Terrarium DEM tiles), added after the style has loaded
        if (!map.getSource('terrain')) {
          map.addSource('terrain', { type: 'raster-dem', tiles: [TERRAIN_TILES], encoding: 'terrarium', tileSize: 256, maxzoom: 14 });
        }
        map.setTerrain({ source: 'terrain', exaggeration: 1.5 });
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
        setZoom(map.getZoom());
        setReady(true);
      }}
      onZoom={(e) => {
        const b = Math.round(e.viewState.zoom);
        if (b !== lastZoomBucket.current) {
          lastZoomBucket.current = b;
          setZoom(e.viewState.zoom);
        }
      }}
      onError={(e) => {
        const msg = String((e as { error?: Error }).error?.message ?? '');
        if (/webgl/i.test(msg)) onFail();
        else console.warn('[map]', msg);
      }}
    >
      {ready && (
        <>
          <SatelliteFade />
          <GLRoute />
          <PlaceMarkers zoom={zoom} />
          <BusRoute />
          <Camera />
        </>
      )}
    </GLMap>
  );
}

/** MapLibre 3D map; falls back to the 2D Leaflet map (with a clear message) when WebGL is unavailable. */
export default function MapView() {
  const { t } = useTranslation();
  const setGl = useApp((s) => s.setGl);
  const [failed, setFailed] = useState(false);
  const [gl] = useState(() => webglSupported() && !/[?&]map=2d/.test(window.location.search + window.location.hash));
  const ok = gl && !failed;

  useEffect(() => {
    setGl(ok);
  }, [ok, setGl]);

  if (!ok) {
    return (
      <>
        <MapViewLeaflet variant="full" />
        <div className="gl-banner" role="status">
          {t('map.noWebgl')}
        </div>
      </>
    );
  }
  return <GLView onFail={() => setFailed(true)} />;
}
