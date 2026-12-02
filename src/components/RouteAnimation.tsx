import { useEffect } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';
import { PLACES } from '../lib/data';
import { startRouteEngine } from '../lib/engine';
import { buildRoute } from '../lib/geo';
import { useApp } from '../store';
import { EXPEDITION_HTML } from './ornaments';

/** Leaflet (2D fallback) expedition route: self-drawing SVG path + compass marker. Playback lives in lib/engine. */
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
    const stopEngine = startRouteEngine();

    return () => {
      stopEngine();
      unsub();
      map.off('zoomend viewreset resize', rerender);
      [planned, casing, drawn, marker].forEach((l) => l.remove());
    };
  }, [map]);

  return null;
}
