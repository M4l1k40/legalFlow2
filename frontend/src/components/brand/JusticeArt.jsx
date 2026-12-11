/**
 * Illustration d'en-tête : balance de la justice sous une arche, encadrée de lauriers et d'étoiles.
 * SVG original, dessiné pour LegalFlow (dorures sur fond marine, prévu pour les deux thèmes).
 */
export default function JusticeArt({ className = '' }) {
  const laurel = (side) => {
    const flip = side === 'left' ? 1 : -1;
    const x = side === 'left' ? 86 : 314;
    return (
      <g transform={`translate(${x} 0) scale(${flip} 1)`} stroke="url(#gold)" fill="none" strokeWidth="1.6" strokeLinecap="round">
        <path d="M0 444 C -30 404 -30 344 -2 300" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} transform={`translate(${-22 + i * 3.2} ${430 - i * 22}) rotate(${-26 - i * 3})`}>
            <path d="M0 0 C 10 -8 22 -8 30 0 C 22 7 10 8 0 0 Z" fill="url(#goldSoft)" />
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={`r${i}`} transform={`translate(${-6 - i * 2.4} ${420 - i * 22}) rotate(${204 + i * 2}) scale(-1 1)`}>
            <path d="M0 0 C 10 -8 22 -8 30 0 C 22 7 10 8 0 0 Z" fill="url(#goldSoft)" />
          </g>
        ))}
      </g>
    );
  };

  return (
    <svg viewBox="0 0 400 480" className={className} role="img" aria-label="Balance de la justice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="40" y1="30" x2="360" y2="450">
          <stop offset="0" stopColor="#f3dca0" />
          <stop offset="0.5" stopColor="#d4a64a" />
          <stop offset="1" stopColor="#9a6f2b" />
        </linearGradient>
        <linearGradient id="goldSoft" gradientUnits="userSpaceOnUse" x1="40" y1="30" x2="360" y2="450">
          <stop offset="0" stopColor="#f3dca0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#b8893b" stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="38%" r="55%">
          <stop offset="0" stopColor="#d4a64a" stopOpacity="0.38" />
          <stop offset="0.6" stopColor="#d4a64a" stopOpacity="0.06" />
          <stop offset="1" stopColor="#d4a64a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="blush" cx="50%" cy="100%" r="70%">
          <stop offset="0" stopColor="#e8b4b8" stopOpacity="0.22" />
          <stop offset="1" stopColor="#e8b4b8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="400" height="480" fill="url(#glow)" />
      <rect width="400" height="480" fill="url(#blush)" />

      {/* arche */}
      <path d="M52 452 V196 C52 108 118 40 200 40 C282 40 348 108 348 196 V452" fill="none" stroke="url(#gold)" strokeWidth="2.2" />
      <path d="M68 452 V198 C68 118 126 58 200 58 C274 58 332 118 332 198 V452" fill="none" stroke="url(#gold)" strokeWidth="0.8" opacity="0.7" />
      <path d="M52 452 H348" stroke="url(#gold)" strokeWidth="2.2" />

      {/* étoiles */}
      {[[200, 28, 5], [120, 62, 2.6], [280, 62, 2.6], [78, 120, 2], [322, 120, 2], [150, 36, 1.8], [250, 36, 1.8]].map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6} Z`}
          fill="url(#gold)" opacity={i === 0 ? 1 : 0.8} />
      ))}

      {/* lauriers */}
      {laurel('left')}
      {laurel('right')}

      {/* balance */}
      <g stroke="url(#gold)" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* colonne centrale */}
        <path d="M200 104 V384" strokeWidth="3" />
        <circle cx="200" cy="98" r="9" fill="#131c35" strokeWidth="2.4" />
        <circle cx="200" cy="98" r="3" fill="url(#gold)" stroke="none" />
        {/* fléau */}
        <path d="M104 150 C 150 138 176 136 200 136 C 224 136 250 138 296 150" strokeWidth="3" />
        <circle cx="104" cy="150" r="4.5" fill="url(#gold)" stroke="none" />
        <circle cx="296" cy="150" r="4.5" fill="url(#gold)" stroke="none" />
        {/* chaînes */}
        <path d="M104 154 L80 262 M104 154 L128 262 M104 154 L104 262" strokeWidth="1.1" opacity="0.85" />
        <path d="M296 154 L272 262 M296 154 L320 262 M296 154 L296 262" strokeWidth="1.1" opacity="0.85" />
        {/* plateaux */}
        <path d="M76 262 H132 C 130 288 118 300 104 300 C 90 300 78 288 76 262 Z" fill="url(#goldSoft)" strokeWidth="2" />
        <path d="M268 262 H324 C 322 288 310 300 296 300 C 282 300 270 288 268 262 Z" fill="url(#goldSoft)" strokeWidth="2" />
        {/* socle */}
        <path d="M200 384 C 176 392 162 404 160 424 H240 C 238 404 224 392 200 384 Z" fill="url(#goldSoft)" strokeWidth="2" />
        <path d="M140 424 H260 M128 438 H272" strokeWidth="2.4" />
        <path d="M186 396 H214 M182 408 H218" strokeWidth="1" opacity="0.7" />
      </g>
    </svg>
  );
}
