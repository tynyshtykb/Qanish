import photosJson from '../data/photos.json';
import type { Photo } from '../types';
import { asset } from './data';

export const PHOTOS = photosJson as unknown as Photo[];
const LICENSES = new Set(['public-domain', 'cc-by', 'cc-by-sa', 'permission', 'own']);

/** Why a photo may NOT be rendered (null = fine). A photo never renders without author + licence. */
export function photoProblem(p: Partial<Photo>): string | null {
  if (!p.file) return 'missing file';
  if (!p.author?.trim()) return 'missing author';
  if (!p.license || !LICENSES.has(p.license)) return `licence "${String(p.license)}" is unknown or missing`;
  if (!p.collection?.trim()) return 'missing collection';
  if (p.license === 'permission' && !p.permissionNote?.trim()) return 'licence "permission" needs a permissionNote';
  return null;
}

const warned = new Set<string>();
export function photoUsable(p: Photo): boolean {
  const why = photoProblem(p);
  if (why && !warned.has(p.id)) {
    warned.add(p.id);
    console.warn(`[photos] "${p.id}" is shown as a placeholder: ${why}`);
  }
  return !why;
}

export const photoById = (id: string) => PHOTOS.find((p) => p.id === id);
export const photosForPlace = (placeId: string) => PHOTOS.filter((p) => p.placeId === placeId);
export const photosUsedIn = (key: string) => PHOTOS.filter((p) => p.usedIn.includes(key));

export function photoSrc(p: Photo) {
  return asset(p.file);
}
export function photoSrcSet(p: Photo) {
  return p.srcset?.length ? p.srcset.map((s) => `${asset(s.file)} ${s.w}w`).join(', ') : undefined;
}
