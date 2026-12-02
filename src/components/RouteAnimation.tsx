import { useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import { LAST_STOP, PLACES } from '../lib/data';
import { buildRoute } from '../lib/geo';
import { prefersReducedMotion } from '../lib/l10n';
import { useApp } from '../store';
import { EXPEDITION_HTML } from './ornaments';

/** Seconds to travel one segment at 1× speed, and pause at each stop. */
const SEG_SECONDS = 2.6;
const DWELL_SECONDS = 1.8;
const DWELL_REDUCED = 3.2;

/**
 * Expedition route: an SVG path that draws itself (stroke-dashoffset), a moving
 * compass marker that turns along the route, and the playback engine
 * (play / pause / speed / scrub / animate-to-stop). Layers are created
 * imperatively so 60 fps updates never re-render React.
 */
export default function RouteAnimation() {
  const map = useMap();

  useEffect(() => {
    const route = buildRoute(PLACES.map((p) => p.coords));
    const opts = { interactive: false, noClip: true, smoothFactor: 0 } as L.PolylineOptions;
    const planned = L.polyline(route.latlngs, { ...opts, className: 'route-planned' }).addTo(map);
    const casing = L.polyline(route.latlngs, { ...opts, className: 'route-casing' }).addTo(map);
    const drawn = L.polyline(route.latlngs, { ...opts, className: 'route-drawn' }).addTo(map);
    const marker = L.marker(route.pointAt(0).latlng, {
      icon: L.divIcon({ className: 'exp-wrap', html: EXPEDITION_HTML, iconSize: [44, 44], iconAnchor: [22, 22] }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 1000,
    }).addTo(map);

    const dash = (line: L.Polyline, frac: number) => {
      const el = line.getElement() as SVGPathElement | undefined;
      if (!el || typeof el.getTotalLength !== 'function') return;
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len} ${len}`;
      el.style.strokeDashoffset = `${len * (1 - frac)}`;
    };

    const render = (p: number) => {
      const { latlng, bearing } = route.pointAt(p);
      marker.setLatLng(latlng);
      const rot = marker.getElement()?.querySelector<SVGElement>('.exp-rot');
      if (rot) rot.style.transform = `rotate(${bearing}deg)`;
      const frac = route.fractionAt(p);
      dash(drawn, frac);
      dash(casing, frac);
    };

    render(useApp.getState().progress);
    const unsub = useApp.subscribe((s, prev) => {
      if (s.progress !== prev.progress) render(s.progress);
    });
    const rerender = () => render(useApp.getState().progress);
    map.on('zoomend viewreset resize', rerender);

    // ---- playback engine
    let raf = 0;
    let last = performance.now();
    let dwell = 0;
    let wasPlaying = false;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = useApp.getState();
      const reduced = prefersReducedMotion();

      if (s.playing && !wasPlaying) dwell = 0; // fresh start: move at once
      wasPlaying = s.playing;

      if (s.target !== null) {
        const diff = s.target - s.progress;
        if (reduced || Math.abs(diff) < 1e-3) {
          s._setProgress(s.target);
          s._clearTarget();
        } else {
          const rate = Math.max(0.9, Math.abs(diff) / 2.2); // long jumps finish in ~2 s
          s._setProgress(s.progress + Math.sign(diff) * Math.min(Math.abs(diff), rate * dt));
        }
      } else if (s.playing) {
        if (dwell > 0) {
          dwell -= dt * s.speed;
          if (dwell <= 0) {
            const k = Math.round(s.progress);
            if (k < LAST_STOP) s.requestCamera({ kind: 'segment', from: k, to: k + 1 });
          }
        } else {
          const nextStop = Math.floor(s.progress + 1e-6) + 1;
          const next = reduced ? nextStop : s.progress + (dt * s.speed) / SEG_SECONDS;
          if (next >= nextStop - 1e-6) {
            s._arrive(nextStop);
            if (nextStop >= LAST_STOP) s.pause();
            else dwell = reduced ? DWELL_REDUCED : DWELL_SECONDS;
          } else {
            s._setProgress(next);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      unsub();
      map.off('zoomend viewreset resize', rerender);
      [planned, casing, drawn, marker].forEach((l) => l.remove());
    };
  }, [map]);

  return null;
}
