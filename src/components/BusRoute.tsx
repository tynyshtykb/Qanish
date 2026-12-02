import { useEffect } from 'react';
import maplibregl from 'maplibre-gl';
import { useMap } from 'react-map-gl/maplibre';
import { BUS_COORDS, BUS_STOPS, BUS_STOP_KM, busAt } from '../lib/bus';
import { PLACE_INDEX } from '../lib/data';
import { prefersReducedMotion } from '../lib/l10n';
import { useApp } from '../store';
import { BUS_HTML } from './Bus';

const BASE_KM_PER_S = 8;
const LNGS = BUS_COORDS.map((c) => c[0]);
const LATS = BUS_COORDS.map((c) => c[1]);

/**
 * The symbolic Satbayev Bus on the MapLibre map: movement along the route with turf.along,
 * camera follows the heading, brakes near stops, doors open, then the 3D fly-in starts.
 */
export default function BusRoute() {
  const { current } = useMap();

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;

    if (!map.getSource('bus-route')) {
      map.addSource('bus-route', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: BUS_COORDS } } });
      map.addLayer({
        id: 'bus-route',
        type: 'line',
        source: 'bus-route',
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#1f5fa8', 'line-width': 5, 'line-opacity': 0.75, 'line-dasharray': [1, 1.6] },
      });
    }
    if (!map.getSource('bus-progress')) {
      map.addSource('bus-progress', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [BUS_COORDS[0], BUS_COORDS[1]] } } });
      map.addLayer({
        id: 'bus-progress',
        type: 'line',
        source: 'bus-progress',
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#d9a441', 'line-width': 6, 'line-opacity': 0.95 },
      });
    }
    const el = document.createElement('div');
    el.className = 'bus-wrap';
    el.innerHTML = BUS_HTML;
    el.style.display = 'none';
    const start = busAt(0);
    const marker = new maplibregl.Marker({ element: el, anchor: 'center', rotationAlignment: 'map', pitchAlignment: 'map' })
      .setLngLat([start.lng, start.lat])
      .setRotation(start.heading)
      .addTo(map);

    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    let camBearing = 0;
    let following = false;
    let raf = 0;
    let last = performance.now();

    const place = (km: number, follow: boolean) => {
      const { lng, lat, heading } = busAt(km);
      marker.setLngLat([lng, lat]).setRotation(heading);
      const prog = map.getSource('bus-progress') as maplibregl.GeoJSONSource | undefined;
      if (prog && km > 0.05) {
        const n = Math.max(2, Math.ceil((km / BUS_STOP_KM[BUS_STOP_KM.length - 1]) * (BUS_COORDS.length - 1)));
        prog.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...BUS_COORDS.slice(0, n), [lng, lat]] } });
      }
      if (follow) {
        let d = heading - camBearing;
        d = ((d + 540) % 360) - 180;
        camBearing += d * 0.05; // smooth turns
        // the camera trails the bus (lerp), so the bus visibly travels across the screen
        const c = map.getCenter();
        const cLng = c.lng + (lng - c.lng) * 0.04;
        const cLat = c.lat + (lat - c.lat) * 0.04;
        const z = map.getZoom() + (10 - map.getZoom()) * 0.04;
        const pt = map.getPitch() + (50 - map.getPitch()) * 0.04;
        map.jumpTo({ center: [cLng, cLat], bearing: camBearing, zoom: z, pitch: pt });
      }
      el.dataset.driving = follow ? '1' : '0';
    };

    const arrive = (i: number) => {
      const s = useApp.getState();
      const id = BUS_STOPS[i];
      following = false;
      s._bus({
        busStop: i,
        busKm: BUS_STOP_KM[i],
        busState: 'stopped',
        busPassengers: s.busPassengers.includes(id) ? s.busPassengers : [...s.busPassengers, id],
      });
      place(BUS_STOP_KM[i], false);
      // brake → doors open → the 3D fly-in begins
      later(() => {
        const st = useApp.getState();
        if (st.busMode && st.busState === 'stopped' && st.busStop === i) st.enterPlace(PLACE_INDEX.get(id) ?? 0);
      }, prefersReducedMotion() ? 250 : 1500);
    };

    const resumeAfterScene = () => {
      const s = useApp.getState();
      if (!s.busMode || s.busState !== 'stopped' || !s.busPlaying) return;
      if (s.busStop >= BUS_STOPS.length - 1) {
        s._bus({ busPlaying: false, busState: 'idle' });
        return;
      }
      later(() => {
        const st = useApp.getState();
        if (st.busMode && st.busPlaying && st.busState === 'stopped' && !st.sceneId && !st.entering) {
          if (prefersReducedMotion()) {
            arrive(st.busStop + 1); // reduced motion: instant jump to the next stop
          } else {
            st._bus({ busState: 'driving' });
            camBearing = map.getBearing();
            following = true;
          }
        }
      }, 700);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = useApp.getState();
      if (s.busMode && s.busPlaying && s.busState === 'driving') {
        const next = Math.min(s.busStop + 1, BUS_STOPS.length - 1);
        const toStop = BUS_STOP_KM[next] - s.busKm;
        const brake = Math.max(0.18, Math.min(1, toStop / 3)); // slow down when a stop is near
        const km = s.busKm + BASE_KM_PER_S * s.busSpeed * brake * dt;
        if (km >= BUS_STOP_KM[next] - 0.02) arrive(next);
        else {
          s._bus({ busKm: km });
          place(km, following);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const unsub = useApp.subscribe((s, prev) => {
      if (s.busMode !== prev.busMode) {
        el.style.display = s.busMode ? '' : 'none';
        map.setLayoutProperty('bus-route', 'visibility', s.busMode ? 'visible' : 'none');
        map.setLayoutProperty('bus-progress', 'visibility', s.busMode ? 'visible' : 'none');
        if (s.busMode) {
          const p = busAt(s.busKm);
          marker.setLngLat([p.lng, p.lat]).setRotation(p.heading);
          map.fitBounds([[Math.min(...LNGS), Math.min(...LATS)], [Math.max(...LNGS), Math.max(...LATS)]], {
            padding: { top: 60, left: 60, right: 60, bottom: 180 }, pitch: 0, bearing: 0, duration: prefersReducedMotion() ? 0 : 1500,
          });
        }
      }
      // Play pressed
      if (s.busPlaying && !prev.busPlaying && s.busMode) {
        if (s.busState === 'idle') {
          if (s.busPassengers.length === 0) arrive(0);
          else if (s.busStop < BUS_STOPS.length - 1) {
            if (prefersReducedMotion()) arrive(s.busStop + 1);
            else {
              s._bus({ busState: 'driving' });
              camBearing = map.getBearing();
              following = true;
            }
          }
        } else if (s.busState === 'stopped' && !s.sceneId && !s.entering) resumeAfterScene();
      }
      if (!s.busPlaying && prev.busPlaying) following = false;
      if (prev.sceneId && !s.sceneId && s.busMode) resumeAfterScene(); // scene closed while the bus waits
      // reset
      if (s.busState === 'idle' && s.busKm === 0 && prev.busKm !== 0) {
        timers.splice(0).forEach(clearTimeout);
        following = false;
        const p = busAt(0);
        marker.setLngLat([p.lng, p.lat]).setRotation(p.heading);
      }
    });

    // "Skip" → jump to the next stop at once
    const onSkip = () => {
      const s = useApp.getState();
      if (!s.busMode || s.sceneId || s.entering) return;
      const next = s.busPassengers.length === 0 ? 0 : Math.min(s.busStop + 1, BUS_STOPS.length - 1);
      if (s.busState === 'stopped' && s.busStop === next) return;
      s._bus({ busPlaying: true });
      arrive(next);
    };
    window.addEventListener('satbayev:bus-skip', onSkip);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      unsub();
      window.removeEventListener('satbayev:bus-skip', onSkip);
      marker.remove();
      if (map.getLayer('bus-progress')) map.removeLayer('bus-progress');
      if (map.getSource('bus-progress')) map.removeSource('bus-progress');
      if (map.getLayer('bus-route')) map.removeLayer('bus-route');
      if (map.getSource('bus-route')) map.removeSource('bus-route');
    };
  }, [current]);

  return null;
}
