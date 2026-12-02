// Data model for the whole platform.
// Based on the brief's model, with small, documented extensions:
//  - every user-visible text is localised (L10n) instead of a plain string;
//  - `Place.variants` holds IDs of entries in disputes.json (each entry lists
//    ALL variants together with their source IDs);
//  - `Place.why` = the interpretive "Why it matters today" block (no new facts);
//  - `Place.order` = position on the expedition route.

export type Lang = 'kk' | 'en' | 'ru';
export const LANGS: Lang[] = ['kk', 'en', 'ru'];

export type L10n = Record<Lang, string>;

export type SourceType = 'academic' | 'state' | 'museum' | 'press' | 'encyclopedia' | 'print';

export type Source = {
  id: number;
  title: string;
  author?: string;
  publisher: string;
  /** Empty string for print-only sources. */
  url: string;
  type: SourceType;
  lang: Lang;
  /** ISO date, e.g. 2026-12-02 */
  accessed: string;
  note?: L10n;
};

export type Confidence = 'confirmed' | 'sources-differ' | 'unverified';

export type PlaceImage = {
  /** Path relative to /public (e.g. "images/satbayev-1946.jpg") or absolute URL. Empty = placeholder. */
  src: string;
  alt: L10n;
  caption: L10n;
  author: string;
  licence: string;
  licenceUrl?: string;
  sourceUrl: string;
  /** true = archive photo that the author must obtain permission for (shown as placeholder). */
  needsPermission?: boolean;
};

export type PlaceKind = 'birthplace' | 'study' | 'work' | 'research' | 'deposit' | 'event' | 'heritage' | 'science' | 'city';

export type Place = {
  id: string;
  order: number;
  kind: PlaceKind;
  name: L10n;
  coords: [number, number];
  coordsApproximate: boolean;
  /** Zoom used for the Then → Now comparison (satellite detail). */
  nowZoom?: number;
  year?: string;
  /** Short label for the route scrubber tick (defaults to the first year in `year`). */
  tick?: string;
  dateConfidence: Confidence;
  /** IDs of disputes.json entries relevant to this place. */
  variants?: string[];
  story: L10n;
  today: L10n;
  why: L10n;
  sourceIds: number[];
  image?: PlaceImage;
  /** Description of a known archive photo that is NOT free; rendered as a placeholder. */
  archive?: L10n;
  quote?: { text: L10n; sourceId: number };
};

export type Dispute = {
  id: string;
  topic: L10n;
  variants: { value: L10n; sourceIds: number[] }[];
  note?: L10n;
};

export type TimelineItem = {
  id: string;
  year: string;
  title: L10n;
  text: L10n;
  placeId: string | null;
  confidence: Confidence;
  variants?: string[];
  sourceIds: number[];
  final?: boolean;
};

export type QuizQuestion = {
  id: string;
  question: L10n;
  options: L10n[];
  correct: number;
  explain: L10n;
  sourceIds: number[];
};

export type TourStep = {
  id: string;
  placeId: string | null;
  durationMs: number;
  zoom?: number;
  stamp: string;
  caption: L10n;
};

export type SurveyItem = {
  id: string;
  label: L10n;
  before: number | null;
  after: number | null;
};

export type Survey = {
  respondentsBefore: number | null;
  respondentsAfter: number | null;
  collectedOn: string | null;
  items: SurveyItem[];
};

export type UnverifiedItem = {
  id: string;
  topic: L10n;
  note: L10n;
};

/* ---------- photos ---------- */
export type PhotoLicense = 'public-domain' | 'cc-by' | 'cc-by-sa' | 'permission' | 'own';
export type Photo = {
  id: string;
  /** Path under /public, e.g. "photos/zhezkazgan.jpg" (max 1920 px wide). */
  file: string;
  /** Optional responsive variants for srcset. */
  srcset?: { file: string; w: number }[];
  title: L10n;
  caption: L10n;
  year?: string;
  yearApproximate?: boolean;
  placeId?: string;
  author: string;
  collection: string;
  sourceUrl?: string;
  license: PhotoLicense;
  /** Extension: exact licence name, e.g. "CC BY-SA 4.0". */
  licenseLabel?: string;
  licenseUrl?: string;
  permissionNote?: string;
  usedIn: string[];
};

/* ---------- quiz v2 ---------- */
export type QuizTier = 'easy' | 'medium' | 'hard';
export type QuizKind = 'fact' | 'sources-differ' | 'spot-unverified' | 'order';
export type QuizQ = {
  id: string;
  tier: QuizTier;
  type: QuizKind;
  q: L10n;
  /** Answer options (not for `order`). */
  o?: L10n[];
  /** Index of the correct option (not for `order`). */
  a?: number;
  /** For `order`: the events in the CORRECT order. */
  events?: L10n[];
  e: L10n;
  s: number[];
};

export type Person = {
  id: string;
  name: L10n;
  relation: 'reception' | 'review' | 'editor' | 'supporter' | 'sceptic' | 'unknown';
  text: L10n;
  sourceIds: number[];
  confidence: Confidence;
};
