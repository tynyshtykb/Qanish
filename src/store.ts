import { create } from 'zustand';
import { LAST_STOP, PLACES, placeById } from './lib/data';

export type CameraSpec =
  | { kind: 'place'; id: string; zoom?: number }
  | { kind: 'segment'; from: number; to: number }
  | { kind: 'enter'; id: string }
  | { kind: 'exit'; id: string }
  | { kind: 'all' };
export type CameraRequest = CameraSpec & { nonce: number };

export type Sheet = 'peek' | 'half' | 'full';
export type Theme = 'light' | 'dark';
export type CompareMode = 'swipe' | 'fade';

export const DEFAULT_PLACE_ZOOM = 7;
const THEN_NOW_FALLBACK = 'zhezkazgan';

interface AppState {
  theme: Theme;
  selectedId: string | null;
  /** Position on the route: 0 … LAST_STOP; integer = at a stop. */
  progress: number;
  playing: boolean;
  speed: number;
  /** When set, the route engine animates `progress` towards this stop. */
  target: number | null;
  camera: CameraRequest | null;
  thenNow: boolean;
  swipe: number;
  compareMode: CompareMode;
  sourcesOpen: boolean;
  sourceFocus: number | null;
  tourActive: boolean;
  sheet: Sheet;
  /** The immersive place scene that is open (after the 3D fly-in). */
  sceneId: string | null;
  /** A place the camera is currently flying into. */
  entering: string | null;
  /** true = MapLibre/WebGL map in use, false = 2D Leaflet fallback, null = not decided yet. */
  glMap: boolean | null;
  /** Symbolic bus excursion. */
  busMode: boolean;
  busPlaying: boolean;
  busSpeed: number;
  busKm: number;
  busStop: number;
  busState: 'idle' | 'driving' | 'stopped';
  busPassengers: string[];

  toggleTheme(): void;
  select(id: string | null): void;
  goToStop(index: number, opts?: { fly?: boolean; zoom?: number }): void;
  showAll(): void;
  scrub(progress: number): void;
  play(): void;
  pause(): void;
  togglePlay(): void;
  reset(): void;
  setSpeed(speed: number): void;
  requestCamera(spec: CameraSpec): void;
  setThenNow(on: boolean): void;
  setSwipe(v: number): void;
  setCompareMode(m: CompareMode): void;
  openSources(id?: number | null): void;
  closeSources(): void;
  startTour(): void;
  stopTour(): void;
  setSheet(s: Sheet): void;
  enterPlace(index: number): void;
  exitScene(): void;
  setGl(v: boolean): void;
  _sceneReady(id: string): void;
  setBusMode(on: boolean): void;
  busPlay(): void;
  busPause(): void;
  busReset(): void;
  busSetSpeed(v: number): void;
  _bus(p: Partial<Pick<AppState, 'busKm' | 'busStop' | 'busState' | 'busPassengers' | 'busPlaying'>>): void;
  /** Engine-only setters (RouteAnimation). */
  _setProgress(p: number): void;
  _arrive(index: number): void;
  _clearTarget(): void;
}

let nonce = 0;
const initialTheme = (): Theme =>
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

const zoomFor = (id: string, thenNow: boolean, zoom?: number) =>
  thenNow ? placeById(id)?.nowZoom ?? 12 : zoom ?? DEFAULT_PLACE_ZOOM;

export const useApp = create<AppState>()((set, get) => ({
  theme: initialTheme(),
  selectedId: null,
  progress: 0,
  playing: false,
  speed: 1,
  target: null,
  camera: null,
  thenNow: false,
  swipe: 0.5,
  compareMode: 'swipe',
  sourcesOpen: false,
  sourceFocus: null,
  tourActive: false,
  sheet: 'peek',
  sceneId: null,
  entering: null,
  glMap: null,
  busMode: false,
  busPlaying: false,
  busSpeed: 1,
  busKm: 0,
  busStop: 0,
  busState: 'idle',
  busPassengers: [],

  toggleTheme() {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('satbayev-theme', theme);
    } catch {
      /* ignore */
    }
    set({ theme });
  },

  select(id) {
    set({ selectedId: id });
    if (id) get().requestCamera({ kind: 'place', id, zoom: zoomFor(id, get().thenNow) });
  },

  goToStop(index, opts = {}) {
    const i = Math.max(0, Math.min(LAST_STOP, Math.round(index)));
    const id = PLACES[i].id;
    set({ target: i, playing: false, selectedId: id, sheet: get().sheet === 'peek' ? 'half' : get().sheet });
    if (opts.fly !== false) get().requestCamera({ kind: 'place', id, zoom: zoomFor(id, get().thenNow, opts.zoom) });
  },

  showAll() {
    set({ selectedId: null, playing: false });
    get().requestCamera({ kind: 'all' });
  },

  scrub(progress) {
    const p = Math.max(0, Math.min(LAST_STOP, progress));
    set({ progress: p, playing: false, target: null, selectedId: PLACES[Math.round(p)].id });
  },

  play() {
    let p = get().progress;
    if (p >= LAST_STOP - 1e-6) p = 0;
    const k = Math.floor(p + 1e-6);
    set({ playing: true, target: null, progress: p, selectedId: PLACES[k].id, thenNow: false });
    get().requestCamera({ kind: 'segment', from: k, to: Math.min(k + 1, LAST_STOP) });
  },
  pause() {
    set({ playing: false });
  },
  togglePlay() {
    if (get().playing) get().pause();
    else get().play();
  },
  reset() {
    set({ playing: false, target: null, progress: 0, selectedId: null });
    get().requestCamera({ kind: 'all' });
  },
  setSpeed(speed) {
    set({ speed });
  },

  requestCamera(spec) {
    set({ camera: { ...spec, nonce: ++nonce } as CameraRequest });
  },

  setThenNow(on) {
    if (on) {
      const id = get().selectedId ?? THEN_NOW_FALLBACK;
      set({ thenNow: true, playing: false, selectedId: id });
      get().requestCamera({ kind: 'place', id, zoom: zoomFor(id, true) });
    } else {
      set({ thenNow: false });
      const id = get().selectedId;
      if (id) get().requestCamera({ kind: 'place', id, zoom: DEFAULT_PLACE_ZOOM });
    }
  },
  setSwipe(v) {
    set({ swipe: Math.max(0, Math.min(1, v)) });
  },
  setCompareMode(compareMode) {
    set({ compareMode });
  },

  openSources(id = null) {
    set({ sourcesOpen: true, sourceFocus: id });
  },
  closeSources() {
    set({ sourcesOpen: false });
  },

  startTour() {
    set({ tourActive: true, thenNow: false, sourcesOpen: false, playing: false, target: null, sheet: 'peek' });
  },
  stopTour() {
    set({ tourActive: false, playing: false, target: null });
  },

  setSheet(sheet) {
    set({ sheet });
  },

  enterPlace(index) {
    const i = Math.max(0, Math.min(LAST_STOP, Math.round(index)));
    const id = PLACES[i].id;
    set({ target: i, playing: false, selectedId: id, entering: id, sceneId: null, thenNow: false });
    get().requestCamera({ kind: 'enter', id });
  },
  exitScene() {
    const id = get().sceneId ?? get().entering ?? get().selectedId;
    set({ sceneId: null, entering: null });
    if (id) get().requestCamera({ kind: 'exit', id });
  },
  setGl(glMap) {
    set({ glMap });
  },
  _sceneReady(id) {
    if (get().entering === id) set({ sceneId: id, entering: null });
  },

  setBusMode(on) {
    set({ busMode: on, busPlaying: false, thenNow: false, playing: false, ...(on ? {} : { busState: 'idle' as const }) });
    if (!on) get().requestCamera({ kind: 'all' });
  },
  busPlay() {
    set({ busPlaying: true });
  },
  busPause() {
    set({ busPlaying: false });
  },
  busReset() {
    set({ busPlaying: false, busKm: 0, busStop: 0, busState: 'idle', busPassengers: [], sceneId: null, entering: null });
    get().requestCamera({ kind: 'all' });
  },
  busSetSpeed(busSpeed) {
    set({ busSpeed });
  },
  _bus(p) {
    set(p);
  },

  _setProgress(p) {
    set({ progress: p });
  },
  _arrive(index) {
    set({ progress: index, selectedId: PLACES[index].id });
  },
  _clearTarget() {
    set({ target: null });
  },
}));
