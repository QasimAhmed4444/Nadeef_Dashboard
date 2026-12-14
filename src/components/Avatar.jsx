// Small drawn portrait for people without a photo. Same seed gives the same face.
// If a photo URL is given, it is shown instead.
const BG = ['#DCE6F5', '#E7E0F5', '#DDF0E6', '#F5E6D8', '#E3E8EE', '#F3DDE0']
const SKIN = ['#C68B5E', '#A86F48', '#D9A27A', '#8E5A3A', '#E0B08A']
const HAIR = ['#1F1A17', '#2E241E', '#3B2C22']
const TOP = ['#F7F7F5', '#13325F', '#3E4C5E', '#F7F7F5', '#6B4F3A']

function hash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }

export default function Avatar({ seed = 'x', photo, size = 32, alt = '' }) {
  if (photo) return <img src={photo} alt={alt} width={size} height={size} className="av-img" style={{ width: size, height: size }} />
  const h = hash(seed)
  const bg = BG[h % BG.length], skin = SKIN[(h >> 3) % SKIN.length], hair = HAIR[(h >> 5) % HAIR.length]
  const top = TOP[(h >> 7) % TOP.length]
  const head = ['ghutra', 'shemagh', 'hair', 'ghutra', 'hair'][(h >> 9) % 5]
  const beard = (h >> 12) % 3 !== 0
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="av-svg" role="img" aria-label={alt}>
      <circle cx="32" cy="32" r="32" fill={bg} />
      <path d="M10 64c1-12 10-19 22-19s21 7 22 19z" fill={top} />
      {top === '#F7F7F5' && <path d="M32 46v12" stroke="#D5D5CF" strokeWidth="1.5" />}
      <rect x="27" y="36" width="10" height="10" rx="4" fill={skin} />
      {head === 'shemagh' || head === 'ghutra' ? (
        <>
          <path d="M14 50c0-18 7-32 18-32s18 14 18 32c-5-4-9-8-10-14H24c-1 6-5 10-10 14z" fill={head === 'shemagh' ? '#FFFFFF' : '#FAFAF7'} />
          {head === 'shemagh' && <path d="M16 46c1-14 6-26 16-26s15 12 16 26M20 34h24M18 40h28M24 24h16" stroke="#C0392B" strokeWidth="1.6" strokeDasharray="2 2.5" fill="none" />}
        </>
      ) : null}
      <ellipse cx="32" cy="30" rx="10" ry="12" fill={skin} />
      {head === 'hair' && <path d="M21 28c0-9 5-13 11-13s11 4 11 13c-2-4-5-6-11-6s-9 2-11 6z" fill={hair} />}
      {(head === 'shemagh' || head === 'ghutra') && (
        <>
          <path d="M20 27c1-8 6-12 12-12s11 4 12 12c-3-3-7-4-12-4s-9 1-12 4z" fill={head === 'shemagh' ? '#FFFFFF' : '#FAFAF7'} />
          {head === 'shemagh' && <path d="M22 24c3-3 6-4 10-4s7 1 10 4" stroke="#C0392B" strokeWidth="1.4" strokeDasharray="2 2" fill="none" />}
          <path d="M20 21c3-3 7-4 12-4s9 1 12 4" stroke="#1B1B1B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      )}
      {beard && <path d="M23 32c0 7 4 11 9 11s9-4 9-11c-2 3-5 4-9 4s-7-1-9-4z" fill={hair} />}
      <circle cx="28" cy="29" r="1.2" fill="#1B1B1B" />
      <circle cx="36" cy="29" r="1.2" fill="#1B1B1B" />
      {beard ? <path d="M29 36.5c2 1 4 1 6 0" stroke="#F2E7DF" strokeWidth="1.2" fill="none" strokeLinecap="round" /> : <path d="M29 35.5c2 1.5 4 1.5 6 0" stroke="#7A4A33" strokeWidth="1.3" fill="none" strokeLinecap="round" />}
    </svg>
  )
}
