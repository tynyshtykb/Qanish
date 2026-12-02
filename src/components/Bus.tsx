/** Vintage-style bus seen from above (blue / gold, ram's-horn accent). Symbolic: never a historical vehicle. */
export const BUS_SVG = `<svg viewBox="0 0 40 84" width="34" height="72" aria-hidden="true" focusable="false">
  <rect x="3" y="2" width="34" height="80" rx="10" fill="#1f5fa8" stroke="#0f2f57" stroke-width="2.2"/>
  <rect x="6" y="9" width="28" height="64" rx="6" fill="#2d70bd" stroke="#d9a441" stroke-width="1.2"/>
  <path d="M7 8c4-5 22-5 26 0v7H7z" fill="#0f2f57"/>
  <path d="M9 9.5c3-3 19-3 22 0v4.5H9z" fill="#f2cf7f" opacity=".85"/>
  <g fill="#0f2f57" stroke="#d9a441" stroke-width=".8">
    <rect x="5.2" y="20" width="4.2" height="9" rx="1.2"/><rect x="5.2" y="33" width="4.2" height="9" rx="1.2"/>
    <rect x="5.2" y="46" width="4.2" height="9" rx="1.2"/><rect x="5.2" y="59" width="4.2" height="9" rx="1.2"/>
    <rect x="30.6" y="20" width="4.2" height="9" rx="1.2"/><rect x="30.6" y="33" width="4.2" height="9" rx="1.2"/>
    <rect x="30.6" y="46" width="4.2" height="9" rx="1.2"/><rect x="30.6" y="59" width="4.2" height="9" rx="1.2"/>
  </g>
  <rect x="18.2" y="18" width="3.6" height="54" rx="1.6" fill="#d9a441"/>
  <g transform="translate(9.5 36) scale(.52)" fill="none" stroke="#d9a441" stroke-width="2.6" stroke-linecap="round">
    <path d="M20 22V13C20 6 13 3 8.5 5.5C4.5 7.8 5 13.5 9 13.8C11.6 14 12.6 11.4 11 10M20 13C20 6 27 3 31.5 5.5C35.5 7.8 35 13.5 31 13.8C28.4 14 27.4 11.4 29 10"/>
  </g>
  <circle cx="9" cy="3.6" r="2" fill="#fff6c8"/><circle cx="31" cy="3.6" r="2" fill="#fff6c8"/>
  <rect x="11" y="76" width="18" height="3" rx="1.5" fill="#d9a441"/>
</svg>`;

/** A real 3D box bus (CSS 3D faces, 34 × 72 × 26): lies on the ground plane of the map and shows its sides when the camera is pitched. */
export const BUS_HTML = `<div class="bus-body">
  <div class="b3 b3-shadow"></div>
  <div class="b3 b3-side b3-left"></div><div class="b3 b3-side b3-right"></div>
  <div class="b3 b3-front"></div><div class="b3 b3-back"></div>
  <div class="b3 b3-roof">${BUS_SVG}</div>
</div>`;

export function BusIcon({ className }: { className?: string }) {
  return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: BUS_SVG }} />;
}
