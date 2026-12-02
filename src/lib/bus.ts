import along from '@turf/along';
import bearing from '@turf/bearing';
import length from '@turf/length';
import { lineString, point } from '@turf/helpers';
import { PLACES, PLACE_INDEX } from './data';
import { buildRoute } from './geo';

/** Symbolic excursion stops (a school-trip route, NOT a historical vehicle route). */
export const BUS_STOPS = ['karsakpay', 'zhezdy', 'zhezkazgan', 'satbayev', 'ulytau'] as const;

const route = buildRoute(BUS_STOPS.map((id) => PLACES[PLACE_INDEX.get(id) ?? 0].coords), 30, 0.05);
export const BUS_COORDS: number[][] = route.latlngs.map(([la, ln]) => [ln, la]);
export const BUS_LINE = lineString(BUS_COORDS);
export const BUS_STOP_KM = route.stopIdx.map((i) => (i === 0 ? 0 : length(lineString(BUS_COORDS.slice(0, i + 1)))));
export const BUS_TOTAL_KM = BUS_STOP_KM[BUS_STOP_KM.length - 1];

/** Position and heading (degrees clockwise from north) at `km` along the route, via turf.along. */
export function busAt(km: number) {
  const k = Math.max(0, Math.min(BUS_TOTAL_KM, km));
  const p = along(BUS_LINE, k, { units: 'kilometers' });
  const ahead = along(BUS_LINE, Math.min(BUS_TOTAL_KM, k + 0.4), { units: 'kilometers' });
  const behind = along(BUS_LINE, Math.max(0, k - 0.4), { units: 'kilometers' });
  const [lng, lat] = p.geometry.coordinates;
  const heading = bearing(point(behind.geometry.coordinates), point(ahead.geometry.coordinates));
  return { lng, lat, heading };
}
