/**
 * Original ornament motifs inspired by traditional Kazakh ою-өрнек.
 * All shapes are drawn from scratch for this project (no copied artwork):
 *  - қошқар мүйіз (ram's horn): a stem splitting into two outward spirals;
 *  - түйе табан (camel's footprint): a stepped rhombus;
 *  - шаңырақ (yurt crown): ring, crossed arches (күлдіреуіш) and roof poles (уық);
 *  - тұмар (amulet): a triangle under a rectangular cap.
 */
import type { ReactNode, SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { title?: string };

const a11y = (title?: string) =>
  title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const, focusable: 'false' as const };

export const RAM_HORN_D =
  'M20 22V13C20 6 13 3 8.5 5.5C4.5 7.8 5 13.5 9 13.8C11.6 14 12.6 11.4 11 10M20 13C20 6 27 3 31.5 5.5C35.5 7.8 35 13.5 31 13.8C28.4 14 27.4 11.4 29 10';

export function RamHorn({ title, ...rest }: P) {
  return (
    <svg viewBox="0 0 40 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...a11y(title)} {...rest}>
      <path d={RAM_HORN_D} />
    </svg>
  );
}

export function TuyeTaban({ title, ...rest }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" {...a11y(title)} {...rest}>
      <path d="M12 2.5 15 6h3v3l3.5 3-3.5 3v3h-3L12 21.5 9 18H6v-3l-3.5-3L6 9V6h3Z" />
      <path d="M12 8.5 15.5 12 12 15.5 8.5 12Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Shanyrak({ title, ...rest }: P) {
  const poles = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r1 = 46;
    const r2 = 58;
    return (
      <line
        key={i}
        x1={50 + Math.cos(a) * r1}
        y1={50 + Math.sin(a) * r1}
        x2={50 + Math.cos(a) * r2}
        y2={50 + Math.sin(a) * r2}
      />
    );
  });
  return (
    <svg viewBox="-12 -12 124 124" fill="none" stroke="currentColor" strokeLinecap="round" {...a11y(title)} {...rest}>
      <g strokeWidth={5}>{poles}</g>
      <circle cx="50" cy="50" r="42" strokeWidth={7} />
      <circle cx="50" cy="50" r="34" strokeWidth={2.5} />
      <g strokeWidth={4.5}>
        <path d="M17 42Q50 32 83 42" />
        <path d="M17 58Q50 68 83 58" />
        <path d="M42 17Q32 50 42 83" />
        <path d="M58 17Q68 50 58 83" />
      </g>
    </svg>
  );
}

export function Tumar({ title, children, ...rest }: P & { children?: ReactNode }) {
  return (
    <svg viewBox="0 0 200 230" {...a11y(title)} {...rest}>
      <defs>
        <linearGradient id="tumar-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2cf7f" />
          <stop offset="1" stopColor="#c58a25" />
        </linearGradient>
      </defs>
      <path d="M20 10h160v44L100 222 20 54Z" fill="url(#tumar-g)" stroke="#7a5310" strokeWidth={4} strokeLinejoin="round" />
      <path d="M32 22h136v28L100 196 32 50Z" fill="none" stroke="#0f2f57" strokeWidth={3} strokeLinejoin="round" />
      <line x1="32" y1="50" x2="168" y2="50" stroke="#0f2f57" strokeWidth={3} />
      <g transform="translate(62 18) scale(1.9)" fill="none" stroke="#0f2f57" strokeWidth={1.6} strokeLinecap="round">
        <path d={RAM_HORN_D} />
      </g>
      {children}
    </svg>
  );
}

export function CompassRose({ title, ...rest }: P) {
  return (
    <svg viewBox="0 0 100 100" {...a11y(title)} {...rest}>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 3" />
      <path d="M50 6 56 44 50 50 44 44Z" fill="currentColor" />
      <path d="M50 94 44 56 50 50 56 56Z" fill="currentColor" opacity="0.55" />
      <path d="M94 50 56 56 50 50 56 44Z" fill="currentColor" opacity="0.55" />
      <path d="M6 50 44 44 50 50 44 56Z" fill="currentColor" opacity="0.55" />
      <path d="M50 50 70 30 58 50Z M50 50 70 70 50 58Z M50 50 30 70 42 50Z M50 50 30 30 50 42Z" fill="currentColor" opacity="0.3" />
      <text x="50" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="currentColor" dominantBaseline="hanging" style={{ fontFamily: 'var(--font-display)' }}>
        N
      </text>
    </svg>
  );
}

/* ---------- HTML strings for Leaflet divIcons ---------- */

const HORN_TIP = '<path d="M24 10.5c-1.6-2.6-5.2-2.2-4.9.4.2 1.4 1.9 1.6 2.4.6M24 10.5c1.6-2.6 5.2-2.2 4.9.4-.2 1.4-1.9 1.6-2.4.6"/>';

export function placeMarkerHtml(n: number, big: boolean, cls: string) {
  if (!big) return `<div class="pm pm--small ${cls}"><span class="pm-n">${n}</span></div>`;
  const horns = [0, 90, 180, 270].map((r) => `<g transform="rotate(${r} 24 24)">${HORN_TIP}</g>`).join('');
  return `<div class="pm pm--big ${cls}"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path class="pm-frame" d="M24 2.5 45.5 24 24 45.5 2.5 24Z"/><g class="pm-horns">${horns}</g><circle class="pm-core" cx="24" cy="24" r="10.5"/></svg><span class="pm-n">${n}</span></div>`;
}

export const EXPEDITION_HTML =
  '<div class="exp"><span class="exp-pulse"></span><svg class="exp-rot" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle class="exp-ring" cx="20" cy="20" r="15"/><path class="exp-n" d="M20 3.5 25 20 20 17 15 20Z"/><path class="exp-s" d="M20 36.5 15 20 20 23 25 20Z"/><circle class="exp-c" cx="20" cy="20" r="2.6"/></svg></div>';
