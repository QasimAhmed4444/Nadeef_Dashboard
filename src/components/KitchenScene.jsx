// Drawn restaurant kitchen seen through a CCTV camera, with the boxes Nadeef draws.
// Swap for a real photo later: put it in public/ and use <img> instead.
const Box = ({ x, y, w, h, c, label, below, bad }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="4" fill="none" stroke={c} strokeWidth={bad ? 4 : 2.5} className={bad ? 'ks-alarm' : undefined} />
    <rect x={x - 1} y={below ? y + h : y - 20} width={label.length * 7 + 14} height="20" rx="3" fill={c} />
    <text x={x + 6} y={below ? y + h + 14 : y - 6} fontSize="12" fontWeight="600" fill={bad ? '#fff' : '#0B1512'} fontFamily="Inter, sans-serif">{label}</text>
  </g>
)

export default function KitchenScene() {
  return (
    <svg className="kitchen-svg" viewBox="0 0 800 650" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing of a restaurant kitchen camera view: two cooks at a prep counter with coloured boxes around their chef hat, hairnet, masks and gloves; one cook has no glove and a mask under the nose.">
      <defs>
        <pattern id="tiles" width="60" height="30" patternUnits="userSpaceOnUse">
          <rect width="60" height="30" fill="#DDE4E2" />
          <path d="M0 29.5H60M30 0V15M0 15H60M0.5 15V30" stroke="#C3CDCA" strokeWidth="1.5" />
        </pattern>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8C2C6" /><stop offset="1" stopColor="#7E8A90" /></linearGradient>
        <linearGradient id="front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E9AA0" /><stop offset="1" stopColor="#3A4448" /></linearGradient>
        <radialGradient id="lamp" cx="0.5" cy="0" r="1"><stop offset="0" stopColor="#FFB45C" stopOpacity=".55" /><stop offset="1" stopColor="#FFB45C" stopOpacity="0" /></radialGradient>
      </defs>

      {/* wall, hood, lamps */}
      <rect width="800" height="540" fill="url(#tiles)" />
      <polygon points="110,0 690,0 740,120 60,120" fill="url(#steel)" />
      <rect x="60" y="120" width="680" height="14" fill="#6F7B81" />
      <ellipse cx="250" cy="150" rx="150" ry="120" fill="url(#lamp)" />
      <ellipse cx="560" cy="150" rx="150" ry="120" fill="url(#lamp)" />

      {/* shelves with pans */}
      <rect x="20" y="205" width="170" height="8" fill="#8B979C" />
      <rect x="40" y="172" width="44" height="33" rx="4" fill="#A9B4B9" /><rect x="96" y="180" width="70" height="25" rx="4" fill="#9AA6AB" />
      <rect x="620" y="205" width="170" height="8" fill="#8B979C" />
      <circle cx="660" cy="186" r="19" fill="#A9B4B9" /><rect x="690" y="176" width="70" height="29" rx="4" fill="#9AA6AB" />

      {/* back stove with pot and steam */}
      <rect x="0" y="420" width="800" height="120" fill="#2E3639" />
      <rect x="40" y="380" width="110" height="44" rx="6" fill="#9AA6AB" />
      <path d="M70 372c-8-16 10-22 0-40M100 372c-8-16 10-22 0-40M128 372c-8-16 10-22 0-40" stroke="#fff" strokeOpacity=".5" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M55 430q12-18 24 0q12-18 24 0q12-18 24 0" fill="#FF8A3D" />
      <rect x="680" y="392" width="90" height="30" rx="6" fill="#9AA6AB" />

      {/* counter */}
      <polygon points="0,540 800,540 800,600 0,600" fill="#CBD3D6" />
      <rect y="600" width="800" height="50" fill="url(#front)" />
      <path d="M0 600H800" stroke="#E7ECEE" strokeWidth="3" />

      {/* cook 1: chef hat, mask, gloves */}
      <path d="M214 560 L226 330 Q300 292 374 330 L386 560 Z" fill="#F7F9FA" />
      <path d="M268 330 L300 372 L332 330" fill="none" stroke="#D6DDE0" strokeWidth="3" />
      <circle cx="300" cy="392" r="4" fill="#B9C3C7" /><circle cx="300" cy="420" r="4" fill="#B9C3C7" />
      <path d="M236 345 Q212 452 262 546" stroke="#F7F9FA" strokeWidth="34" fill="none" strokeLinecap="round" />
      <path d="M364 345 Q392 452 340 546" stroke="#F7F9FA" strokeWidth="34" fill="none" strokeLinecap="round" />
      <rect x="282" y="282" width="36" height="30" fill="#C99A78" />
      <circle cx="300" cy="250" r="44" fill="#C99A78" />
      <rect x="258" y="196" width="84" height="26" rx="6" fill="#FFFFFF" />
      <circle cx="274" cy="176" r="24" fill="#FFFFFF" /><circle cx="300" cy="164" r="28" fill="#FFFFFF" /><circle cx="326" cy="176" r="24" fill="#FFFFFF" />
      <rect x="258" y="212" width="84" height="12" fill="#E9EDEF" />
      <rect x="270" y="252" width="60" height="30" rx="9" fill="#9CC9F5" />
      <circle cx="284" cy="242" r="3.5" fill="#3A2A22" /><circle cx="316" cy="242" r="3.5" fill="#3A2A22" />
      <ellipse cx="264" cy="556" rx="24" ry="14" fill="#5B9BEA" /><ellipse cx="338" cy="556" rx="24" ry="14" fill="#5B9BEA" />

      {/* board and vegetables */}
      <rect x="214" y="560" width="220" height="30" rx="6" fill="#C8955F" />
      <circle cx="380" cy="572" r="10" fill="#E4572E" /><circle cx="400" cy="577" r="9" fill="#E4572E" />
      <ellipse cx="236" cy="572" rx="16" ry="8" fill="#6BBF59" />
      <rect x="296" y="566" width="62" height="6" rx="3" fill="#E7ECEE" />

      {/* cook 2: hairnet, mask under nose, one bare hand */}
      <path d="M514 560 L526 342 Q600 306 674 342 L686 560 Z" fill="#E9EFF1" />
      <path d="M532 356 Q504 455 540 546" stroke="#E9EFF1" strokeWidth="34" fill="none" strokeLinecap="round" />
      <path d="M668 356 Q700 455 660 546" stroke="#E9EFF1" strokeWidth="34" fill="none" strokeLinecap="round" />
      <rect x="583" y="296" width="34" height="30" fill="#A0715A" />
      <circle cx="600" cy="262" r="42" fill="#A0715A" />
      <path d="M556 262 A44 44 0 0 1 644 262 L644 248 Q600 196 556 248 Z" fill="#1F2A2E" />
      <path d="M566 236 L634 236M560 250 L640 250M578 222 L622 222M580 222 L572 262M600 218 L600 262M620 222 L628 262" stroke="#55646A" strokeWidth="1.5" />
      <circle cx="585" cy="262" r="3.5" fill="#2A1C16" /><circle cx="615" cy="262" r="3.5" fill="#2A1C16" />
      <path d="M600 266 l-5 12 h10 z" fill="#8A5E49" />
      <rect x="574" y="284" width="52" height="24" rx="8" fill="#9CC9F5" />
      <ellipse cx="541" cy="556" rx="22" ry="14" fill="#A0715A" />
      <ellipse cx="660" cy="556" rx="22" ry="14" fill="#5B9BEA" />
      <rect x="600" y="566" width="120" height="16" rx="8" fill="#5B666B" />

      {/* boxes */}
      <rect x="202" y="128" width="196" height="432" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.5" />
      <rect x="202" y="128" width="28" height="20" fill="#fff" /><text x="208" y="143" fontSize="13" fontWeight="700" fill="#0B1512" fontFamily="Inter, sans-serif">P1</text>
      <rect x="502" y="196" width="196" height="364" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.5" />
      <rect x="502" y="196" width="28" height="20" fill="#fff" /><text x="508" y="211" fontSize="13" fontWeight="700" fill="#0B1512" fontFamily="Inter, sans-serif">P2</text>

      <Box x={246} y={138} w={108} h={90} c="#D1D5DB" label="Chef hat 96%" />
      <Box x={264} y={246} w={72} h={42} c="#60A5FA" label="Mask 93%" below />
      <Box x={234} y={536} w={136} h={36} c="#4ADE80" label="Gloves 91%" below />
      <Box x={550} y={214} w={100} h={56} c="#2DD4BF" label="Hairnet 89%" />
      <Box x={566} y={278} w={68} h={36} c="#FBBF24" label="Mask under nose 77%" below />
      <Box x={512} y={534} w={58} h={44} c="#F97316" label="No glove 84% · P2" below bad />

      {/* camera HUD */}
      <path d="M24 70V24h46M776 70V24h-46M24 580v46h46M776 580v46h-46" stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" />
      <rect x="40" y="36" width="190" height="28" rx="14" fill="#000" fillOpacity=".55" />
      <circle cx="58" cy="50" r="5" fill="#F87171" className="ks-rec" />
      <text x="72" y="55" fontSize="13" fill="#fff" fontFamily="Inter, sans-serif" fontWeight="600">CAM 01 · Prep line</text>
      <rect x="652" y="36" width="108" height="28" rx="14" fill="#000" fillOpacity=".55" />
      <text x="668" y="55" fontSize="13" fill="#fff" fontFamily="Inter, sans-serif" fontWeight="600">12:41:09</text>
    </svg>
  )
}
