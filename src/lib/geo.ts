import L from 'leaflet';

const SM = L.Projection.SphericalMercator;

export type Route = {
  latlngs: L.LatLng[];
  /** Point on the route at `progress` (0 … stops-1); bearing in degrees clockwise from north. */
  pointAt(progress: number): { latlng: L.LatLng; bearing: number };
  /** Share (0…1) of the drawn route length at `progress`. */
  fractionAt(progress: number): number;
};

/**
 * Builds a gently curved expedition route through the stops.
 * Geometry is computed in Web-Mercator metres, so "share of length" here equals
 * share of the on-screen SVG path length at any zoom — the drawn line and the
 * moving marker always stay in sync.
 */
export function buildRoute(stops: [number, number][], samples = 40, bend = 0.14): Route {
  const P = stops.map(([lat, lng]) => SM.project(L.latLng(lat, lng)));
  const pts: L.Point[] = [P[0]];
  const stopIdx: number[] = [0];
  for (let k = 0; k < P.length - 1; k++) {
    const a = P[k];
    const b = P[k + 1];
    const mid = a.add(b).divideBy(2);
    const d = b.subtract(a);
    const sign = k % 2 === 0 ? 1 : -1;
    const c = L.point(mid.x - d.y * bend * sign, mid.y + d.x * bend * sign);
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const u = 1 - t;
      pts.push(L.point(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y));
    }
    stopIdx.push(pts.length - 1);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = cum[cum.length - 1] || 1;
  const last = P.length - 1;

  const lengthAt = (progress: number) => {
    const p = Math.max(0, Math.min(last, progress));
    const k = Math.min(Math.floor(p), last - 1);
    const f = p - k;
    if (last === 0) return 0;
    return cum[stopIdx[k]] + f * (cum[stopIdx[k + 1]] - cum[stopIdx[k]]);
  };

  return {
    latlngs: pts.map((p) => SM.unproject(p)),
    fractionAt: (progress) => lengthAt(progress) / total,
    pointAt(progress) {
      const len = lengthAt(progress);
      let lo = 0;
      let hi = cum.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (cum[m] <= len) lo = m;
        else hi = m;
      }
      const seg = cum[hi] - cum[lo] || 1;
      const t = Math.max(0, Math.min(1, (len - cum[lo]) / seg));
      const a = pts[lo];
      const b = pts[hi];
      const pt = L.point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      // Mercator y grows northwards; bearing clockwise from north.
      const bearing = (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI;
      return { latlng: SM.unproject(pt), bearing };
    },
  };
}
