import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { LABELS } from '../data/seed.js'
import { CITIES, BRANCHES, cameraNames } from '../data/analytics.js'
import { IMG, VIEWS, VIEW_ORDER, peopleIn, gearBoxes, flipX } from '../data/kitchen.js'

const LOOKS = ['', 'contrast(1.08) saturate(.9)', 'brightness(.94) saturate(.85)', 'contrast(1.05) brightness(1.04)', 'saturate(.8) brightness(.97)']
const TYPES = ['noGlove', 'noMask', 'maskWrong', 'noHairnet']
export const TYPE_COLOR = { noGlove: '#E5484D', noMask: '#E5484D', maskWrong: '#E08A00', noHairnet: '#E5484D' }
export const MSG = {
  noGlove: (p) => `${p} is handling food without gloves.`,
  noMask: (p) => `${p} is not wearing a mask near open food.`,
  maskWrong: (p) => `${p} has the mask below the nose.`,
  noHairnet: (p) => `${p} has no hair cover on.`,
}
const PAGE = 4

const pad = (n) => String(n).padStart(2, '0')
const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
const dateStr = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const ago = (t, now) => { const s = Math.max(0, Math.round((now - t) / 1000)); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago` }
function rng(seed) { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// Every camera of a branch gets a view of the kitchen, a mirror flag and a colour look.
function branchCams(branch) {
  const bi = BRANCHES.findIndex((b) => b.id === branch.id)
  return cameraNames(branch).map((name, j) => {
    const vk = VIEW_ORDER[(bi * 2 + j) % VIEW_ORDER.length]
    const v = VIEWS[vk]
    const people = peopleIn(v.box).map((p, i) => ({ ...p, tag: 'P' + (i + 1) }))
    return { key: branch.id + '|' + name, name, branch, area: v.area, view: v.box, mirror: (bi + j) % 3 === 1, look: LOOKS[(bi + j) % LOOKS.length], people }
  })
}
export const ALL_CAMS = BRANCHES.flatMap(branchCams)

function Feed({ cam, det, big, paused, onTogglePause, now, onPick, selected, showBranch, branchTile }) {
  const ref = useRef(null)
  const [x, y, w, h] = cam.view
  const fs = w / (big ? 64 : 40)
  const sw = w / (big ? 520 : 360)
  const viol = det?.viol || {}
  const jit = det?.jit || 0
  const j = (v, k) => v + Math.sin(jit * 3.1 + k) * (w / 500)
  const box = (b, color, text, k, strong) => {
    const [bx, by, bw, bh] = b
    return (
      <g key={k} className={strong ? 'lv-hit' : ''}>
        <rect x={j(bx, k)} y={j(by, k + 1)} width={bw} height={bh} fill={strong ? 'rgba(229,72,77,.12)' : 'none'} stroke={color} strokeWidth={strong ? sw * 2.2 : sw * 1.4} rx={sw * 2} />
        {text && (
          <>
            <rect x={j(bx, k)} y={j(by, k + 1) - fs * 1.25} width={text.length * fs * 0.56 + fs * 0.6} height={fs * 1.25} fill={color} rx={sw * 2} />
            <text x={j(bx, k) + fs * 0.3} y={j(by, k + 1) - fs * 0.33} fontSize={fs} fill="#fff" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">{text}</text>
          </>
        )}
      </g>
    )
  }
  const full = () => { const el = ref.current; if (!el) return; document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.() }
  const issues = Object.keys(viol).length

  return (
    <div ref={ref} className={'lv-feed' + (big ? ' big' : '') + (selected ? ' on' : '')} onClick={onPick} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : undefined}
      aria-label={onPick ? `Show ${cam.branch.name} ${cam.name} large` : undefined}
      onKeyDown={(e) => { if (onPick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick() } }}>
      <svg className={'lv-svg' + (paused ? ' paused' : '')} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-label={`${cam.name} live view`}>
        <g transform={cam.mirror ? `translate(${IMG.w},0) scale(-1,1)` : undefined} style={{ filter: cam.look || undefined }}>
          <image href={IMG.src} width={IMG.w} height={IMG.h} />
        </g>
        <g key={det?.tick} className="lv-boxes">
          {cam.people.map((p, i) => {
            const g = gearBoxes(p)
            const v = viol[p.tag]
            const k = i * 10
            const conf = (base) => Math.min(99, base + ((det?.tick || 0) * 7 + i * 3) % 6)
            const out = [box(flipX(p.body, cam.mirror), v ? '#E5484D' : 'rgba(255,255,255,.7)', p.tag, k, false)]
            out.push(box(flipX(g.hair, cam.mirror), v === 'noHairnet' ? '#E5484D' : '#2E90FA', v === 'noHairnet' ? `No hairnet ${conf(78)}%` : null, k + 2, v === 'noHairnet'))
            const mk = v === 'noMask' ? ['#E5484D', `No mask ${conf(80)}%`] : v === 'maskWrong' ? ['#E08A00', `Mask wrong ${conf(74)}%`] : ['#7A5AF8', null]
            out.push(box(flipX(g.mask, cam.mirror), mk[0], mk[1], k + 4, !!mk[1]))
            g.glove.forEach((gb, gi) => {
              const bad = v === 'noGlove' && gi === 0
              out.push(box(flipX(gb, cam.mirror), bad ? '#E5484D' : '#12B76A', bad ? `No glove ${conf(77)}%` : null, k + 6 + gi, bad))
            })
            return out
          })}
        </g>
      </svg>
      <div className="lv-grain" />
      <div className="lv-top">
        <span className="lv-live"><i />LIVE</span>
        <span className="lv-name">{branchTile ? <>{cam.branch.name}<em>{cam.branch.cameras} cameras</em></> : <>{cam.name}{showBranch && <em>{cam.branch.name}</em>}{big && <em>{cam.area}</em>}</>}</span>
      </div>
      <div className={'lv-ai' + (issues ? ' bad' : '')}>{issues ? `${issues} issue` : `${cam.people.length} people`}</div>
      {!big && <div className="lv-ts">{clock(now)}</div>}
      {big && (
        <div className="lv-controls" onClick={(e) => e.stopPropagation()}>
          <button onClick={onTogglePause} aria-label={paused ? 'Play' : 'Pause'}>
            {paused ? <svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4l13 8L7 20z" fill="currentColor" /></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" /></svg>}
          </button>
          <span className="lv-date">{dateStr(now)} · {clock(now)}</span>
          <div className="lv-track">{Array.from({ length: 8 }, (_, i) => <span key={i}>{pad((now.getHours() + 24 - 7 + i) % 24)}:00</span>)}<i /></div>
          <button onClick={full} aria-label="Full screen"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg></button>
        </div>
      )}
    </div>
  )
}

// Small still around one person, for event thumbnails.
export function Snap({ cam, person, type, size = 'sm' }) {
  if (!cam || !person) return <div className={'lv-snap ' + size} />
  const b = flipX(person.body, cam.mirror)
  const padv = person.body[3] * 0.15
  const vw = b[2] + padv * 2, vh = Math.min(person.body[3] * 0.75, b[3]) + padv
  const vb = [Math.max(0, Math.min(IMG.w - vw, b[0] - padv)), Math.max(0, b[1] - padv), vw, vh]
  const g = gearBoxes(person)
  const hb = flipX(type === 'noHairnet' ? g.hair : type === 'noGlove' ? g.glove[0] : g.mask, cam.mirror)
  return (
    <svg className={'lv-snap ' + size} viewBox={vb.join(' ')} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform={cam.mirror ? `translate(${IMG.w},0) scale(-1,1)` : undefined}><image href={IMG.src} width={IMG.w} height={IMG.h} /></g>
      <rect x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} fill="none" stroke={TYPE_COLOR[type]} strokeWidth={vb[2] / 60} rx={vb[2] / 80} />
    </svg>
  )
}

// Short moving clip around the event, for the details panel.
export function Clip({ cam, person, type, now }) {
  if (!cam || !person) return <div className="lv-clip" />
  const b = flipX(person.body, cam.mirror)
  const cx = b[0] + b[2] / 2, cy = person.head[1] + person.body[3] * 0.12
  const w = Math.min(IMG.w, Math.max(220, b[2] * 2.6)), h = w * 9 / 16
  const x = Math.max(0, Math.min(IMG.w - w, cx - w / 2)), y = Math.max(0, Math.min(IMG.h - h, cy - h / 2))
  const g = gearBoxes(person)
  const hb = flipX(type === 'noHairnet' ? g.hair : type === 'noGlove' ? g.glove[0] : g.mask, cam.mirror)
  const sw = w / 240
  return (
    <div className="lv-clip">
      <svg className="lv-svg" viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-label="Event clip">
        <g transform={cam.mirror ? `translate(${IMG.w},0) scale(-1,1)` : undefined} style={{ filter: cam.look || undefined }}><image href={IMG.src} width={IMG.w} height={IMG.h} /></g>
        <rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth={sw} rx={sw * 2} />
        <g className="lv-hit"><rect x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} fill="rgba(229,72,77,.15)" stroke={TYPE_COLOR[type]} strokeWidth={sw * 2} rx={sw * 2} /></g>
      </svg>
      <div className="lv-grain" />
      <span className="lv-clip-tag"><i />Replay · {cam.name}</span>
      <span className="lv-clip-time">{clock(now)}</span>
    </div>
  )
}

// Camera picker: a dropdown with search, grouped by branch.
function CameraPicker({ cams, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const wrap = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const cur = cams.find((c) => c.key === value)
  const multi = new Set(cams.map((c) => c.branch.id)).size > 1
  const hits = cams.filter((c) => `${c.name} ${c.area} ${c.branch.name}`.toLowerCase().includes(q.toLowerCase()))
  const groups = [...new Set(hits.map((c) => c.branch.id))].map((id) => ({ id, name: hits.find((c) => c.branch.id === id).branch.name, cams: hits.filter((c) => c.branch.id === id) }))
  return (
    <div className="lv-pick" ref={wrap}>
      <button className="lux-sel lv-pick-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>Camera</span><b>{cur ? `${cur.name}${multi ? ' · ' + cur.branch.name : ''}` : 'All cameras'}</b>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M6 9l6 6l6-6" /></svg>
      </button>
      {open && (
        <div className="lv-pop" role="listbox" aria-label="Cameras">
          <label className="lv-search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input autoFocus placeholder="Search camera, area or branch" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="lv-pop-list">
            {!q && (
              <button role="option" aria-selected={!value} className={!value ? 'on' : ''} onClick={() => { onChange(null); setOpen(false) }}>
                <span className="lv-cam-ic all"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z" /></svg></span>
                <span className="lv-cam-tx">All cameras<em>{cams.length} cameras</em></span>
              </button>
            )}
            {groups.length === 0 && <p className="lv-empty">No camera matches.</p>}
            {groups.map((g) => (
              <div key={g.id}>
                {multi && <h5>{g.name}</h5>}
                {g.cams.map((c) => (
                  <button key={c.key} role="option" aria-selected={c.key === value} className={c.key === value ? 'on' : ''} onClick={() => { onChange(c.key); setOpen(false); setQ('') }}>
                    <span className="lv-cam-ic"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" /></svg></span>
                    <span className="lv-cam-tx">{c.name}<em>{c.area}</em></span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

let EID = 3100
const makeEvent = (cam, person, type, t) => ({ id: 'EV-' + EID++, branch: cam.branch.id, cam: cam.key, person: person.tag, type, conf: 72 + Math.floor(Math.random() * 24), t, status: 'Open', note: '' })

export default function Live() {
  const { toast } = useStore()
  const [city, setCity] = useState('madinah')
  const [branchId, setBranchId] = useState('all')
  const cityObj = CITIES.find((c) => c.id === city)
  const scopeBranches = useMemo(() => BRANCHES.filter((b) => b.city === city && (branchId === 'all' || b.id === branchId)), [city, branchId])
  const cams = useMemo(() => ALL_CAMS.filter((c) => scopeBranches.includes(c.branch) || scopeBranches.some((b) => b.id === c.branch.id)), [scopeBranches])
  const [main, setMain] = useState(null)
  const [page, setPage] = useState(0)
  const [paused, setPaused] = useState(false)
  const [now, setNow] = useState(new Date())
  const [det, setDet] = useState({})
  const [events, setEvents] = useState([])
  const [sel, setSel] = useState(null)
  const [side, setSide] = useState('events')
  const seeded = useRef({})
  const detRef = useRef({})

  const mainCam = cams.find((c) => c.key === main) || cams[0]
  const mainKey = mainCam?.key

  // Seed some past events the first time a branch is opened.
  useEffect(() => {
    const add = []
    scopeBranches.forEach((branch) => {
      if (seeded.current[branch.id]) return
      seeded.current[branch.id] = true
      const bc = ALL_CAMS.filter((c) => c.branch.id === branch.id)
      const r = rng(BRANCHES.findIndex((b) => b.id === branch.id) * 97 + 13)
      let back = 40
      for (let i = 0; i < 6; i++) {
        const cam = bc[Math.floor(r() * bc.length)]
        if (!cam.people.length) continue
        const person = cam.people[Math.floor(r() * cam.people.length)]
        add.push({ ...makeEvent(cam, person, TYPES[Math.floor(r() * TYPES.length)], Date.now() - back * 1000), status: i > 3 ? 'Resolved' : 'Open' })
        back += 60 + Math.floor(r() * 500)
      }
    })
    if (add.length) setEvents((e) => [...e, ...add])
  }, [scopeBranches])

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  // AI loop: every ~2.5 s each camera re-detects; sometimes a problem shows up.
  useEffect(() => {
    let tick = 0
    const run = () => {
      tick++
      const prev = detRef.current
      const next = {}
      const fresh = []
      cams.forEach((cam) => {
        const old = prev[cam.key]
        if (paused && cam.key === mainKey && old) { next[cam.key] = old; return }
        const viol = {}
        if (old && old.age < 1) Object.assign(viol, old.viol)
        const keep = Object.keys(viol).length > 0
        const chance = cam.key === mainKey ? 0.32 : Math.min(0.12, 0.5 / cams.length)
        if (!keep && cam.people.length && Math.random() < chance) {
          const person = cam.people[Math.floor(Math.random() * cam.people.length)]
          const type = TYPES[Math.floor(Math.random() * TYPES.length)]
          viol[person.tag] = type
          fresh.push({ ...makeEvent(cam, person, type, Date.now()), fresh: true })
        }
        next[cam.key] = { viol, tick, jit: Math.random() * 6, age: keep ? (old.age || 0) + 1 : 0 }
      })
      detRef.current = next
      setDet(next)
      if (fresh.length) setEvents((e) => [...fresh, ...e.map((x) => (x.fresh ? { ...x, fresh: false } : x))].slice(0, 120))
    }
    run()
    const t = setInterval(run, 2500)
    return () => clearInterval(t)
  }, [cams, paused, mainKey])

  const pickCity = (c) => { setCity(c); setBranchId('all'); setMain(null); setPage(0); setSel(null) }
  const pickBranch = (b) => { setBranchId(b); setMain(null); setPage(0); setSel(null) }
  const pickCam = (k) => {
    setMain(k)
    const list = scopeBranches.length > 1 ? scopeBranches.map((b) => cams.find((c) => c.branch.id === b.id)) : cams
    const cam = cams.find((c) => c.key === k)
    const i = list.findIndex((c) => c.key === k || (scopeBranches.length > 1 && cam && c.branch.id === cam.branch.id))
    if (i >= 0) setPage(Math.floor(i / PAGE))
  }

  const inScope = new Set(scopeBranches.map((b) => b.id))
  const list = events.filter((e) => inScope.has(e.branch)).sort((a, b) => b.t - a.t)
  const current = list.find((e) => e.id === sel)
  const camOf = (k) => ALL_CAMS.find((c) => c.key === k)
  const personOf = (e) => camOf(e.cam)?.people.find((p) => p.tag === e.person)
  const update = (id, patch) => setEvents((e) => e.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const multi = scopeBranches.length > 1
  // All branches: one camera per branch. One branch: all its cameras.
  const pool = multi ? scopeBranches.map((b) => cams.find((c) => c.branch.id === b.id)) : cams
  const pages = Math.max(1, Math.ceil(pool.length / PAGE))
  const tiles = pool.slice(page * PAGE, page * PAGE + PAGE)
  const openCount = list.filter((e) => e.status === 'Open').length
  const openEvent = (id) => { setSel(id); setSide('detail'); const ev = events.find((x) => x.id === id); if (ev) pickCam(ev.cam) }

  return (
    <div className="lv">
      <div className="lv-bar">
        <div className="lv-filters">
          <label className="lux-sel"><span>City</span>
            <select value={city} onChange={(e) => pickCity(e.target.value)}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label className="lux-sel"><span>Branch</span>
            <select value={branchId} onChange={(e) => pickBranch(e.target.value)}>
              <option value="all">All branches</option>
              {cityObj.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <CameraPicker cams={cams} value={main} onChange={(k) => (k ? pickCam(k) : setMain(null))} />
        </div>
      </div>

      <div className="lv-strip">
        <div className="lv-strip-head">
          <div className="lv-strip-title">
            <h3>{multi ? `${cityObj.name} · all branches` : scopeBranches[0].name}</h3>
            <span>{multi ? `${pool.length} branches · 1 camera each` : `${pool.length} cameras`}{pages > 1 ? ` · showing ${page * PAGE + 1}–${Math.min(pool.length, page * PAGE + PAGE)}` : ''}</span>
          </div>
          {pages > 1 && (
            <div className="lv-pager">
              <button aria-label="Previous" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
              <button aria-label="Next" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
            </div>
          )}
        </div>
        <div className="lv-tiles">
          {tiles.map((c) => <Feed key={c.key} cam={c} det={det[c.key]} now={now} onPick={() => setMain(c.key)} selected={c.key === mainKey} showBranch={multi} branchTile={multi} />)}
        </div>
      </div>

      <div className="lv-stage">
        <div className="lv-main">
          {mainCam && <Feed cam={mainCam} det={det[mainKey]} big paused={paused} onTogglePause={() => setPaused((p) => !p)} now={now} showBranch />}
        </div>

        <section className="lv-card lv-side">
          <div className="lv-side-tabs" role="tablist">
            <button role="tab" aria-selected={side === 'events'} className={side === 'events' ? 'on' : ''} onClick={() => setSide('events')}>Events <span className="lv-livechip"><i />LIVE</span></button>
            <button role="tab" aria-selected={side === 'detail'} className={side === 'detail' ? 'on' : ''} onClick={() => { if (!current && list[0]) setSel(list[0].id); setSide('detail') }}>Event details</button>
          </div>

          {side === 'events' ? (
            <ul className="lv-ev-list">
              {list.length === 0 && <li className="lv-empty">No events yet.</li>}
              {list.slice(0, 40).map((e) => {
                const cam = camOf(e.cam)
                return (
                  <li key={e.id}>
                    <button className={(e.fresh ? 'fresh ' : '') + (e.status === 'Resolved' ? 'done' : '')} onClick={() => openEvent(e.id)}>
                      <Snap cam={cam} person={personOf(e)} type={e.type} />
                      <span className="lv-ev-tx">
                        <b><i style={{ background: TYPE_COLOR[e.type] }} />{LABELS[e.type].name}</b>
                        <em>{cam?.branch.name} · {cam?.name} · {e.person}</em>
                        <small>{ago(e.t, now)}{e.status === 'Resolved' ? ' · Resolved' : ''}</small>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : current ? (
            <div className="lv-detail">
              <Clip cam={camOf(current.cam)} person={personOf(current)} type={current.type} now={now} />
              <div className="lv-detail-row">
                <span className="lv-type" style={{ background: TYPE_COLOR[current.type] }}>{LABELS[current.type].name}</span>
                <span className={'lv-status ' + current.status.toLowerCase()}>{current.status}</span>
              </div>
              <p className="lv-msg">{MSG[current.type](current.person)}</p>
              <div className="lv-where">
                <span><em>Branch</em><b>{camOf(current.cam)?.branch.name}</b></span>
                <span><em>Camera</em><b>{camOf(current.cam)?.name}</b></span>
                <span><em>Area</em><b>{camOf(current.cam)?.area}</b></span>
              </div>
              <dl className="lv-dl grid">
                <div><dt>Event ID</dt><dd className="mono">{current.id}</dd></div>
                <div><dt>Detected</dt><dd>{clock(new Date(current.t))} · {ago(current.t, now)}</dd></div>
              </dl>
              <input className="lv-note" placeholder="Add a note…" value={current.note} onChange={(e) => update(current.id, { note: e.target.value })} />
              <div className="lv-detail-actions">
                <button onClick={() => setSide('events')}>‹ Events</button>
                <Link to="/videos/v1?t=21">Watch clip</Link>
                <button className="primary" disabled={current.status === 'Resolved'} onClick={() => { update(current.id, { status: 'Resolved' }); toast('Marked as resolved') }}>{current.status === 'Resolved' ? 'Resolved' : 'Resolve'}</button>
              </div>
            </div>
          ) : <p className="lv-empty">Pick an event to see its details.</p>}
        </section>
      </div>
    </div>
  )
}
