/** Route geometry in Web-Mercator metres (no map library needed). */
export type LL = [number, number]; // [lat, lng]

const R = 6378137;
const rad = (d: number) => (d * Math.PI) / 180;
export const project = ([lat, lng]: LL) => ({ x: R * rad(lng), y: R * Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2)) });
export const unproject = (x: number, y: number): LL => [((2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180) / Math.PI, ((x / R) * 180) / Math.PI];

export type Route = {
  latlngs: LL[];
  /** Index in `latlngs` of every stop. */
  stopIdx: number[];
  pointAt(progress: number): { latlng: LL; bearing: number };
  fractionAt(progress: number): number;
  /** The part of the route drawn so far (for the self-drawing line). */
  sliceAt(progress: number): LL[];
};

/** A gently curved route through the stops; `progress` runs 0 … stops-1. */
export function buildRoute(stops: LL[], samples = 40, bend = 0.14): Route {
  const P = stops.map(project);
  const pts: { x: number; y: number }[] = [P[0]];
  const stopIdx = [0];
  for (let k = 0; k < P.length - 1; k++) {
    const a = P[k];
    const b = P[k + 1];
    const d = { x: b.x - a.x, y: b.y - a.y };
    const sign = k % 2 === 0 ? 1 : -1;
    const c = { x: (a.x + b.x) / 2 - d.y * bend * sign, y: (a.y + b.y) / 2 + d.x * bend * sign };
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const u = 1 - t;
      pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
    }
    stopIdx.push(pts.length - 1);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = cum[cum.length - 1] || 1;
  const last = P.length - 1;
  const latlngs = pts.map((p) => unproject(p.x, p.y));

  const lengthAt = (progress: number) => {
    if (last === 0) return 0;
    const p = Math.max(0, Math.min(last, progress));
    const k = Math.min(Math.floor(p), last - 1);
    return cum[stopIdx[k]] + (p - k) * (cum[stopIdx[k + 1]] - cum[stopIdx[k]]);
  };
  const locate = (len: number) => {
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (cum[m] <= len) lo = m;
      else hi = m;
    }
    const t = Math.max(0, Math.min(1, (len - cum[lo]) / (cum[hi] - cum[lo] || 1)));
    return { lo, hi, t };
  };

  return {
    latlngs,
    stopIdx,
    fractionAt: (progress) => lengthAt(progress) / total,
    pointAt(progress) {
      const { lo, hi, t } = locate(lengthAt(progress));
      const a = pts[lo];
      const b = pts[hi];
      return {
        latlng: unproject(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t),
        bearing: (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI,
      };
    },
    sliceAt(progress) {
      const { lo, hi, t } = locate(lengthAt(progress));
      const a = pts[lo];
      const b = pts[hi];
      return [...latlngs.slice(0, lo + 1), unproject(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)];
    },
  };
}

/** Square-pixel Web-Mercator bbox (metres) around a centre at a Leaflet/XYZ zoom — for Esri export. */
export function mercatorBox(center: LL, zoom: number, w: number, h: number) {
  const c = project(center);
  const mpp = (2 * Math.PI * R) / (256 * 2 ** zoom);
  return [c.x - (mpp * w) / 2, c.y - (mpp * h) / 2, c.x + (mpp * w) / 2, c.y + (mpp * h) / 2];
}
