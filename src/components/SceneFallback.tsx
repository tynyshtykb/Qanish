/** Original SVG steppe scene: the fallback "then" layer when a place has no photograph yet. */
export default function SceneFallback({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <defs>
        <linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2cf7f" />
          <stop offset="0.55" stopColor="#e9b27a" />
          <stop offset="1" stopColor="#c98a5a" />
        </linearGradient>
        <filter id="sf-sepia"><feColorMatrix type="matrix" values="0.45 0.5 0.1 0 0  0.35 0.45 0.1 0 0  0.25 0.3 0.1 0 0  0 0 0 1 0" /></filter>
      </defs>
      <rect width="1000" height="640" fill="url(#sf-sky)" />
      <circle cx="760" cy="230" r="70" fill="#fff3c8" opacity="0.9" />
      <path d="M0 400C150 330 260 380 400 345S650 310 800 350 940 340 1000 330V640H0Z" fill="#a8764b" opacity="0.85" />
      <path d="M0 470C180 420 300 470 470 440S760 410 1000 450V640H0Z" fill="#8a5a38" />
      <path d="M0 540C220 500 380 550 560 520S860 500 1000 530V640H0Z" fill="#5f3d27" />
      <g fill="none" stroke="#f6efe0" strokeWidth="2" opacity="0.5" strokeLinecap="round">
        <path d="M80 120C170 90 230 130 320 105" />
        <path d="M560 90C650 60 720 100 810 78" />
      </g>
      <g transform="translate(470 300)" fill="#f6efe0" stroke="#5f3d27" strokeWidth="3">
        <path d="M-50 70v-35q50-40 100 0v35z" />
        <path d="M-50 35q50-40 100 0" fill="none" />
        <path d="M-12 70v-26q12-10 24 0v26z" fill="#5f3d27" />
      </g>
      <g fill="none" stroke="#d9a441" strokeWidth="5" strokeLinecap="round" transform="translate(30 30) scale(1.6)">
        <path d="M20 22V13C20 6 13 3 8.5 5.5C4.5 7.8 5 13.5 9 13.8C11.6 14 12.6 11.4 11 10M20 13C20 6 27 3 31.5 5.5C35.5 7.8 35 13.5 31 13.8C28.4 14 27.4 11.4 29 10" />
      </g>
    </svg>
  );
}
