import { useEffect } from 'react'
import { LABELS } from '../data/seed.js'
import { useStore } from '../data/store.jsx'

const paths = {
  overview: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  videos: 'M3 5h13v14H3zM16 10l5-3v10l-5-3',
  problems: 'M12 3l10 18H2zM12 10v5M12 18v.01',
  review: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  accuracy: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM12 11v2',
  admin: 'M12 2l8 4v6c0 5-3.5 8.5-8 10c-4.5-1.5-8-5-8-10V6z',
  upload: 'M12 16V4M6 10l6-6 6 6M4 20h16',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  check: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM8 12l3 3 5-6',
  alert: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 8v5M12 16v.01',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  chevron: 'M9 6l6 6-6 6',
  logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10',
  live: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  zones: 'M3 3h8v8H3zM13 13h8v8h-8z',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v5M12 8v.01',
  play: 'M8 5v14l11-7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  download: 'M12 4v12M6 10l6 6 6-6M4 20h16',
  x: 'M6 6l12 12M18 6L6 18',
  settings: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3a1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8a1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  key: 'M15 7a4 4 0 1 0-3.9 5L4 19v2h3v-2h2v-2h2l1.9-1.9A4 4 0 0 0 15 7zM16 8h.01',
  user: 'M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8zM4 21a8 8 0 0 1 16 0',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
}

export function Icon({ name, size = 18, fill, ...rest }) {
  const filled = name === 'play' || name === 'pause'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : fill || 'none'} stroke={filled ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={paths[name]} />
    </svg>
  )
}

export function Logo({ light }) {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke={light ? '#FFFFFF' : '#1B2228'} strokeWidth="2" aria-hidden="true">
      <path d="M2 8V2h6M18 2h6v6M24 18v6h-6M8 24H2v-6" />
      <rect x="9" y="9" width="8" height="8" rx="1.5" stroke={light ? '#4ADE80' : '#0B6B55'} />
    </svg>
  )
}

export function TypeChip({ type, children }) {
  const l = LABELS[type]
  return (
    <span className="chip" style={{ color: l.text, background: l.bg, fontSize: 13, padding: '4px 10px' }}>
      <span className="dot" style={{ background: l.color }} />{children || l.name}
    </span>
  )
}

export function StatusChip({ status }) {
  const m = {
    New: ['#1B2228', '#EEF1F3'], Confirmed: ['#B42318', '#FDECEC'], Dismissed: ['#5B6670', '#F4F6F7'],
    Active: ['#0B6B55', '#E7F3EF'], Disabled: ['#5B6670', '#F4F6F7'], Invited: ['#94560A', '#FEF3E2'],
    'Uploads only': ['#5B6670', '#F4F6F7'],
  }[status] || ['#1B2228', '#EEF1F3']
  return <span className="chip" style={{ color: m[0], background: m[1] }}>{status}</span>
}

export function Modal({ title, children, onClose, actions }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="between"><h2>{title}</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
        {children}
        {actions && <div className="actions">{actions}</div>}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts } = useStore()
  return <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}</div>
}

export function Thumb({ time, color }) {
  return (
    <div className="thumb" style={{ width: 76 }}>
      {color && <span style={{ position: 'absolute', left: '30%', top: '22%', width: '30%', height: '45%', border: `2px solid ${color}`, borderRadius: 2 }} />}
      {time ? <span style={{ position: 'absolute', left: 4, bottom: 3, fontSize: 11, fontWeight: 600 }}>{time}</span> : <Icon name="play" size={16} />}
    </div>
  )
}
