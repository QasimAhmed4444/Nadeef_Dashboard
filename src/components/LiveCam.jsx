import { useEffect, useRef, useState } from 'react'
import { LABELS } from '../data/seed.js'

// A drawn, "live" kitchen camera: four cooks, boxes that follow them,
// and a new dummy problem every few seconds. Swap for a real stream later.
const COOKS = [
  { id: 'P1', cx: 150, amp: 18, speed: 0.9, phase: 0, hat: 'hairnet', skin: '#C99A78', coat: '#F7F9FA' },
  { id: 'P2', cx: 330, amp: 24, speed: 0.7, phase: 1.7, hat: 'chef', skin: '#A0715A', coat: '#EEF2F3' },
  { id: 'P3', cx: 510, amp: 20, speed: 1.1, phase: 3.1, hat: 'cap', skin: '#B9876A', coat: '#F7F9FA' },
  { id: 'P4', cx: 680, amp: 16, speed: 0.8, phase: 4.4, hat: 'hairnet', skin: '#8E6450', coat: '#EEF2F3' },
]
const SLOT = { noGlove: 'hands', maskWrong: 'mask', noMask: 'mask', noHairnet: 'head' }
const GOOD = { hands: ['glove', 'Gloves'], mask: ['mask', 'Mask'] }
const HAT = { hairnet: ['hairnet', 'Hairnet'], chef: ['chefHat', 'Chef hat'], cap: ['cap', 'Cap'] }
const KINDS = ['noGlove', 'noGlove', 'maskWrong', 'noHairnet', 'noMask']

function Cook({ c, x, bad }) {
  const noGlove = bad === 'noGlove', maskWrong = bad === 'maskWrong', noMask = bad === 'noMask', noHat = bad === 'noHairnet'
  return (
    <g transform={`translate(${x - 55},0)`}>
      <path d="M8 380 L16 182 Q55 160 94 182 L102 380 Z" fill={c.coat} />
      <path d="M18 190 Q4 262 30 330" stroke={c.coat} strokeWidth="22" fill="none" strokeLinecap="round" />
      <path d="M92 190 Q106 262 80 330" stroke={c.coat} strokeWidth="22" fill="none" strokeLinecap="round" />
      <rect x="45" y="150" width="20" height="18" fill={c.skin} />
      <circle cx="55" cy="130" r="26" fill={c.skin} />
      {noHat && <path d="M30 124 A25 25 0 0 1 80 124 L80 116 Q55 92 30 116 Z" fill="#2A1C16" />}
      {!noHat && c.hat === 'hairnet' && <g><path d="M28 128 A27 27 0 0 1 82 128 L82 116 Q55 88 28 116 Z" fill="#E9EEF1" opacity=".95" /><path d="M36 110 L74 110M31 120 L79 120M46 100 L42 128M55 98 L55 128M64 100 L68 128" stroke="#AAB6BB" strokeWidth="1" /></g>}
      {!noHat && c.hat === 'chef' && <g><rect x="31" y="96" width="48" height="16" rx="4" fill="#fff" /><circle cx="40" cy="88" r="13" fill="#fff" /><circle cx="55" cy="82" r="15" fill="#fff" /><circle cx="70" cy="88" r="13" fill="#fff" /></g>}
      {!noHat && c.hat === 'cap' && <g><path d="M29 120 A26 26 0 0 1 81 120 Z" fill="#14213D" /><rect x="74" y="116" width="20" height="6" rx="3" fill="#14213D" /></g>}
      <circle cx="46" cy="126" r="2.5" fill="#2A1C16" /><circle cx="64" cy="126" r="2.5" fill="#2A1C16" />
      {!noMask && <rect x="38" y={maskWrong ? 146 : 134} width="34" height="18" rx="6" fill="#9CC9F5" />}
      <ellipse cx="30" cy="336" rx="14" ry="9" fill={noGlove ? c.skin : '#5B9BEA'} />
      <ellipse cx="80" cy="336" rx="14" ry="9" fill={noGlove ? c.skin : '#5B9BEA'} />
    </g>
  )
}

function Box({ x, y, w, h, color, label, below, strong, dark }) {
  const tw = label.length * 6.6 + 12
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill="none" stroke={color} strokeWidth={strong ? 3 : 2} className={strong ? 'ks-alarm' : undefined} />
      <rect x={x - 1} y={below ? y + h : y - 17} width={tw} height="17" rx="2" fill={color} />
      <text x={x + 5} y={below ? y + h + 12.5 : y - 4.5} fontSize="11" fontWeight="600" fill={dark ? '#0B1512' : '#fff'} fontFamily="Inter, sans-serif">{label}</text>
    </g>
  )
}

export default function LiveCam({ cameraLabel, onEvent, paused }) {
  const [t, setT] = useState(0)
  const [active, setActive] = useState([]) // {cook, type, until}
  const [clock, setClock] = useState(() => new Date())
  const next = useRef(4)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => {
      setT((v) => {
        const nt = v + 0.25
        if (nt >= next.current) {
          next.current = nt + 5 + Math.random() * 5
          const cook = COOKS[Math.floor(Math.random() * COOKS.length)]
          const type = KINDS[Math.floor(Math.random() * KINDS.length)]
          setActive((a) => [...a.filter((x) => x.cook !== cook.id), { cook: cook.id, type, until: nt + 4 }])
          onEventRef.current?.({ type, person: cook.id, conf: 72 + Math.floor(Math.random() * 25) })
        }
        setActive((a) => a.filter((x) => x.until > nt))
        return nt
      })
      setClock(new Date())
    }, 250)
    return () => clearInterval(id)
  }, [paused])

  const now = active.map((a) => a)
  return (
    <div className="livecam">
      <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Live kitchen camera with four cooks and the boxes the AI draws around their gloves, masks and hair covers.">
        <defs>
          <pattern id="lc-tiles" width="50" height="25" patternUnits="userSpaceOnUse">
            <rect width="50" height="25" fill="#D8E0DE" /><path d="M0 24.5H50M25 0V12.5M0 12.5H50M0.5 12.5V25" stroke="#BFCAC7" strokeWidth="1.2" />
          </pattern>
          <linearGradient id="lc-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8C2C6" /><stop offset="1" stopColor="#7E8A90" /></linearGradient>
        </defs>
        <rect width="800" height="450" fill="url(#lc-tiles)" />
        <polygon points="60,0 740,0 780,70 20,70" fill="url(#lc-steel)" /><rect x="20" y="70" width="760" height="10" fill="#6F7B81" />
        <rect x="30" y="150" width="120" height="6" fill="#8B979C" /><rect x="40" y="124" width="34" height="26" rx="3" fill="#A9B4B9" /><rect x="84" y="130" width="54" height="20" rx="3" fill="#9AA6AB" />
        <rect x="650" y="150" width="120" height="6" fill="#8B979C" /><circle cx="690" cy="136" r="14" fill="#A9B4B9" />
        <rect y="250" width="800" height="90" fill="#2E3639" />
        {COOKS.map((c) => <Cook key={c.id} c={c} x={c.cx + c.amp * Math.sin(t * c.speed + c.phase)} bad={now.find((a) => a.cook === c.id)?.type} />)}
        <rect y="340" width="800" height="22" fill="#CBD3D6" /><rect y="362" width="800" height="88" fill="#59646A" />
        <rect x="120" y="344" width="90" height="14" rx="3" fill="#C8955F" /><circle cx="196" cy="351" r="5" fill="#E4572E" />
        <rect x="470" y="344" width="90" height="14" rx="3" fill="#C8955F" /><ellipse cx="490" cy="351" rx="9" ry="4" fill="#6BBF59" />

        {COOKS.map((c) => {
          const x = c.cx + c.amp * Math.sin(t * c.speed + c.phase) - 55
          const bad = now.find((a) => a.cook === c.id)
          const parts = {
            head: [x + 24, 78, 62, 58], mask: [x + 33, 130, 44, 36], hands: [x + 10, 322, 90, 28],
          }
          return (
            <g key={c.id}>
              <rect x={x + 2} y="70" width="106" height="300" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.5" />
              <rect x={x + 2} y="70" width="22" height="16" fill="#fff" /><text x={x + 6} y="82" fontSize="11" fontWeight="700" fill="#0B1512" fontFamily="Inter, sans-serif">{c.id}</text>
              {['head', 'mask', 'hands'].map((part) => {
                const [bx, by, bw, bh] = parts[part]
                const isBad = bad && SLOT[bad.type] === part
                if (isBad) return <Box key={part} x={bx} y={by} w={bw} h={bh} color={LABELS[bad.type].color} label={LABELS[bad.type].name} below={part !== 'head'} strong />
                const [k, name] = part === 'head' ? HAT[c.hat] : GOOD[part]
                return <Box key={part} x={bx} y={by} w={bw} h={bh} color={LABELS[k].color} label={name} below={part !== 'head'} dark={k === 'cap' || k === 'chefHat'} />
              })}
            </g>
          )
        })}

        <rect x="14" y="14" width={46 + cameraLabel.length * 7.6} height="26" rx="13" fill="#000" fillOpacity=".6" />
        <circle cx="30" cy="27" r="5" fill="#F87171" className="ks-rec" />
        <text x="42" y="32" fontSize="12.5" fill="#fff" fontWeight="600" fontFamily="Inter, sans-serif">LIVE · {cameraLabel}</text>
        <rect x="676" y="14" width="110" height="26" rx="13" fill="#000" fillOpacity=".6" />
        <text x="731" y="32" textAnchor="middle" fontSize="12.5" fill="#fff" fontWeight="600" fontFamily="Inter, sans-serif">{clock.toLocaleTimeString('en-GB')}</text>
      </svg>
      <div className="livecam-now">
        {now.length === 0 ? <span className="ok">All gear on</span> : now.map((a) => (
          <span key={a.cook} className="bad"><i style={{ background: LABELS[a.type].color }} />{LABELS[a.type].name} · {a.cook}</span>
        ))}
      </div>
    </div>
  )
}
