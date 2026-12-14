export function HeroMap() {
  return (
    <svg
      className="hero-map"
      viewBox="0 0 640 620"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="campus-grid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M48 0H0v48" stroke="rgba(255,255,255,.055)" strokeWidth="1" />
        </pattern>
        <radialGradient id="map-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(420 250) rotate(90) scale(340)">
          <stop stopColor="#1b4f86" stopOpacity=".55" />
          <stop offset="1" stopColor="#071a33" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="route-line" x1="120" y1="470" x2="520" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#ffb066" />
        </linearGradient>
      </defs>

      <rect width="640" height="620" fill="url(#campus-grid)" />
      <rect width="640" height="620" fill="url(#map-glow)" />

      <path
        d="M-20 500C90 500 130 420 210 410s130 44 200 0 80-160 210-190"
        stroke="rgba(255,255,255,.09)"
        strokeWidth="1.5"
        strokeDasharray="3 8"
      />
      <path
        d="M-30 180c120 0 150 78 240 92s110-16 190 24 100 112 240 118"
        stroke="rgba(255,255,255,.07)"
        strokeWidth="1.5"
        strokeDasharray="3 8"
      />

      <path
        d="M112 468C190 430 224 330 302 306c82-26 106-128 196-164"
        stroke="url(#route-line)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 12"
        opacity=".95"
      />
      <path
        d="M112 468C190 430 224 330 302 306c82-26 106-128 196-164"
        stroke="rgba(255,122,26,.12)"
        strokeWidth="16"
        strokeLinecap="round"
      />

      <g className="map-node map-node--one">
        <circle cx="112" cy="468" r="26" fill="rgba(255,122,26,.13)" />
        <circle cx="112" cy="468" r="11" fill="#ff7a1a" />
        <circle cx="112" cy="468" r="4" fill="#071a33" />
        <text x="112" y="520" textAnchor="middle" fill="rgba(255,255,255,.72)" fontSize="15" fontWeight="600">Uphill</text>
      </g>

      <g className="map-node map-node--two">
        <circle cx="302" cy="306" r="30" fill="rgba(255,255,255,.06)" />
        <circle cx="302" cy="306" r="12" fill="#ffffff" />
        <circle cx="302" cy="306" r="4.5" fill="#071a33" />
        <text x="302" y="356" textAnchor="middle" fill="rgba(255,255,255,.72)" fontSize="15" fontWeight="600">Downhill</text>
      </g>

      <g className="map-node map-node--three">
        <circle cx="498" cy="142" r="26" fill="rgba(47,107,255,.22)" />
        <circle cx="498" cy="142" r="11" fill="#6c9bff" />
        <circle cx="498" cy="142" r="4" fill="#071a33" />
        <text x="498" y="194" textAnchor="middle" fill="rgba(255,255,255,.72)" fontSize="15" fontWeight="600">Agric</text>
      </g>

      <g transform="translate(360 220)">
        <rect x="-32" y="-20" width="64" height="40" rx="12" fill="#071a33" stroke="rgba(255,255,255,.18)" />
        <path d="M-14 7h20M6 7l-4-11h-9M-4-4l-6 7h14M6-4h7l2 7" stroke="#ff9d57" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="-14" cy="9" r="3.5" stroke="#ff9d57" strokeWidth="2" />
        <circle cx="14" cy="9" r="3.5" stroke="#ff9d57" strokeWidth="2" />
      </g>

      <g transform="translate(470 330)">
        <rect width="130" height="58" rx="14" fill="rgba(8,26,49,.88)" stroke="rgba(255,255,255,.13)" />
        <circle cx="20" cy="22" r="4" fill="#31d17f" />
        <text x="34" y="27" fill="#ffffff" fontSize="13" fontWeight="700">Campus network</text>
        <text x="20" y="45" fill="rgba(255,255,255,.55)" fontSize="11">3 pickup points</text>
      </g>

      <g transform="translate(72 226)">
        <rect width="150" height="66" rx="16" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.12)" />
        <text x="18" y="27" fill="rgba(255,255,255,.55)" fontSize="11" letterSpacing="1.4">PICKUP POINTS</text>
        <text x="18" y="50" fill="#ffffff" fontSize="15" fontWeight="700">Uphill · Downhill · Agric</text>
      </g>

      <circle cx="560" cy="470" r="3" fill="rgba(255,255,255,.3)" />
      <circle cx="80" cy="120" r="2.5" fill="rgba(255,255,255,.22)" />
      <circle cx="600" cy="70" r="2" fill="rgba(255,122,26,.55)" />
    </svg>
  );
}
