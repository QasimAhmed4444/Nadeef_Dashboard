import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { LABELS } from '../data/seed.js'
import { CITIES, BRANCHES, cameraNames } from '../data/analytics.js'

// One kitchen photo (828 x 766) seen through different "cameras" (crops).
const IMG = { src: './live/kitchen.jpg', w: 828, h: 766 }

// People in the photo: body box, head centre + radius, hands.
const PEOPLE = [
  { id: 'P1', body: [26, 220, 104, 150], head: [70, 238, 17], hands: [[44, 312]] },
  { id: 'P2', body: [6, 410, 146, 300], head: [62, 434, 27], hands: [[24, 535]] },
  { id: 'P3', body: [333, 290, 112, 168], head: [378, 310, 21], hands: [[346, 396]] },
  { id: 'P4', body: [416, 160, 86, 212], head: [463, 176, 16], hands: [[486, 236]] },
  { id: 'P5', body: [513, 230, 98, 224], head: [556, 247, 16], hands: [[596, 326]] },
  { id: 'P6', body: [333, 463, 190, 300], head: [428, 492, 34], hands: [[466, 612], [496, 650]] },
  { id: 'P7', body: [700, 416, 128, 226], head: [774, 440, 29], hands: [[812, 536]] },
]

// Camera views (x, y, w, h) in image space, all 16:9.
const VIEWS = [
  { area: 'Prep line', box: [0, 150, 828, 466] },
  { area: 'Cold prep', box: [0, 190, 470, 264] },
  { area: 'Cooking line', box: [380, 130, 448, 252] },
  { area: 'Front prep', box: [250, 440, 480, 270] },
  { area: 'Grill station', box: [480, 330, 348, 196] },
  { area: 'Wash area', box: [0, 380, 330, 186] },
]
const LOOKS = ['', 'contrast(1.08) saturate(.9)', 'brightness(.94) saturate(.85)', 'contrast(1.05) brightness(1.04)', 'saturate(.8) brightness(.97)']
const TYPES = ['noGlove', 'noMask', 'maskWrong', 'noHairnet']
const TYPE_COLOR = { noGlove: '#E5484D', noMask: '#E5484D', maskWrong: '#E08A00', noHairnet: '#E5484D' }
const MSG = {
  noGlove: (p) => `${p} is handling food without gloves.`,
  noMask: (p) => `${p} is not wearing a mask near open food.`,
  maskWrong: (p) => `${p} has the mask below the nose.`,
  noHairnet: (p) => `${p} has no hair cover on.`,
}

const pad = (n) => String(n).padStart(2, '0')
const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
const dateStr = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const ago = (t, now) => { const s = Math.max(0, Math.round((now - t) / 1000)); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago` }

function rng(seed) { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// Build the 5 cameras of a branch: each gets a view, mirror and colour look.
function branchCams(branch) {
  const bi = BRANCHES.findIndex((b) => b.id === branch.id)
  return cameraNames(branch).map((name, j) => {
    const v = VIEWS[(bi * 2 + j) % VIEWS.length]
    const mirror = (bi + j) % 3 === 1
    const [x, y, w, h] = v.box
    const people = PEOPLE.filter((p) => p.head[0] > x + 6 && p.head[0] < x + w - 6 && p.head[1] > y + 6 && p.head[1] < y + h - 6)
    return { key: name, name, area: v.area, view: v.box, mirror, look: LOOKS[(bi + j) % LOOKS.length], people }
  })
}

// Gear boxes for one person, in image space.
function gearBoxes(p) {
  const [hx, hy, r] = p.head
  return {
    hair: [hx - r * 0.95, hy - r * 1.05, r * 1.9, r * 1.0],
    mask: [hx - r * 0.7, hy + r * 0.05, r * 1.4, r * 0.85],
    glove: p.hands.map(([x, y]) => [x - r * 0.75, y - r * 0.6, r * 1.5, r * 1.2]),
  }
}
const flipX = (b, mirror) => (mirror ? [IMG.w - b[0] - b[2], b[1], b[2], b[3]] : b)

function Feed({ cam, det, big, paused, onTogglePause, now, onPick, selected, label }) {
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

  return (
    <div ref={ref} className={'lv-feed' + (big ? ' big' : '') + (selected ? ' on' : '')} onClick={onPick} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : undefined}
      onKeyDown={(e) => onPick && (e.key === 'Enter' || e.key === ' ') && onPick()}>
      <svg className={'lv-svg' + (paused ? ' paused' : '')} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-label={`${cam.name} live view`}>
        <g transform={cam.mirror ? `translate(${IMG.w},0) scale(-1,1)` : undefined} style={{ filter: cam.look || undefined }}>
          <image href={IMG.src} width={IMG.w} height={IMG.h} />
        </g>
        <g key={det?.tick} className="lv-boxes">
          {cam.people.map((p, i) => {
            const g = gearBoxes(p)
            const v = viol[p.id]
            const k = i * 10
            const body = flipX(p.body, cam.mirror)
            const out = [box(body, v ? '#E5484D' : 'rgba(255,255,255,.7)', p.id, k, false)]
            const conf = (base) => Math.min(99, base + ((det?.tick || 0) * 7 + i * 3) % 6)
            if (v === 'noHairnet') out.push(box(flipX(g.hair, cam.mirror), '#E5484D', `No hairnet ${conf(78)}%`, k + 2, true))
            else out.push(box(flipX(g.hair, cam.mirror), '#2E90FA', null, k + 2))
            if (v === 'noMask') out.push(box(flipX(g.mask, cam.mirror), '#E5484D', `No mask ${conf(80)}%`, k + 4, true))
            else if (v === 'maskWrong') out.push(box(flipX(g.mask, cam.mirror), '#E08A00', `Mask wrong ${conf(74)}%`, k + 4, true))
            else out.push(box(flipX(g.mask, cam.mirror), '#7A5AF8', null, k + 4))
            g.glove.forEach((gb, gi) => {
              if (v === 'noGlove' && gi === 0) out.push(box(flipX(gb, cam.mirror), '#E5484D', `No glove ${conf(77)}%`, k + 6 + gi, true))
              else out.push(box(flipX(gb, cam.mirror), '#12B76A', null, k + 6 + gi))
            })
            return out
          })}
        </g>
      </svg>
      <div className="lv-grain" />
      <div className="lv-top">
        <span className="lv-live"><i />LIVE</span>
        <span className="lv-name">{label || cam.name} <em>{cam.area}</em></span>
      </div>
      <div className="lv-ai">AI · {cam.people.length} people{Object.keys(viol).length ? <b> · {Object.keys(viol).length} issue</b> : null}</div>
      <div className="lv-ts">{dateStr(now)} · {clock(now)}</div>
      {big && (
        <div className="lv-controls" onClick={(e) => e.stopPropagation()}>
          <button onClick={onTogglePause} aria-label={paused ? 'Play' : 'Pause'}>
            {paused ? <svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4l13 8L7 20z" fill="currentColor" /></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" /></svg>}
          </button>
          <div className="lv-track">{Array.from({ length: 12 }, (_, i) => <span key={i}>{pad((now.getHours() + 24 - 11 + i) % 24)}:00</span>)}<i /></div>
          <button onClick={full} aria-label="Full screen"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg></button>
        </div>
      )}
    </div>
  )
}

// Small still crop around one person, for event thumbnails.
function Snap({ cam, person, type, size = 'sm' }) {
  if (!cam || !person) return <div className={'lv-snap ' + size} />
  const [, , , bh] = person.body
  const b = flipX(person.body, cam.mirror)
  const padv = bh * 0.15
  const vb = [b[0] - padv, b[1] - padv, b[2] + padv * 2, Math.min(bh * 0.75, b[3]) + padv]
  const g = gearBoxes(person)
  const hit = type === 'noHairnet' ? g.hair : type === 'noGlove' ? g.glove[0] : g.mask
  const hb = flipX(hit, cam.mirror)
  return (
    <svg className={'lv-snap ' + size} viewBox={vb.join(' ')} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform={cam.mirror ? `translate(${IMG.w},0) scale(-1,1)` : undefined}><image href={IMG.src} width={IMG.w} height={IMG.h} /></g>
      <rect x={hb[0]} y={hb[1]} width={hb[2]} height={hb[3]} fill="none" stroke={TYPE_COLOR[type]} strokeWidth={vb[2] / 60} rx={vb[2] / 80} />
    </svg>
  )
}

let EID = 3100
function makeEvent(branch, cam, person, type, t) {
  return { id: 'EV-' + EID++, branch: branch.id, cam: cam.key, person: person.id, type, conf: 72 + Math.floor(Math.random() * 24), t, status: 'Open', note: '' }
}

export default function Live() {
  const { toast } = useStore()
  const [city, setCity] = useState('madinah')
  const [branchId, setBranchId] = useState('md-taiba')
  const branch = BRANCHES.find((b) => b.id === branchId)
  const cams = useMemo(() => branchCams(branch), [branch])
  const [main, setMain] = useState('Camera 1')
  const [paused, setPaused] = useState(false)
  const [now, setNow] = useState(new Date())
  const [det, setDet] = useState({})
  const [events, setEvents] = useState([])
  const [sel, setSel] = useState(null)
  const [q, setQ] = useState('')
  const seeded = useRef({})

  // Seed some past events per branch the first time it is opened.
  useEffect(() => {
    if (seeded.current[branch.id]) return
    seeded.current[branch.id] = true
    const r = rng(BRANCHES.indexOf(branch) * 97 + 13)
    const list = []
    let back = 40
    for (let i = 0; i < 8; i++) {
      const cam = cams[Math.floor(r() * cams.length)]
      if (!cam.people.length) continue
      const person = cam.people[Math.floor(r() * cam.people.length)]
      list.push({ ...makeEvent(branch, cam, person, TYPES[Math.floor(r() * TYPES.length)], Date.now() - back * 1000), status: i > 4 ? 'Resolved' : 'Open' })
      back += 60 + Math.floor(r() * 400)
    }
    setEvents((e) => [...e, ...list])
  }, [branch, cams])

  // Clock.
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  // AI loop: every ~2.5 s each camera re-detects; sometimes a problem shows up.
  const detRef = useRef({})
  useEffect(() => {
    let tick = 0
    const run = () => {
      tick++
      const prev = detRef.current
      const next = {}
      const fresh = []
      cams.forEach((cam, ci) => {
        const old = prev[cam.key]
        if (paused && cam.key === main && old) { next[cam.key] = old; return }
        const viol = {}
        if (old && old.age < 1) Object.assign(viol, old.viol)
        const keep = Object.keys(viol).length > 0
        if (!keep && cam.people.length && Math.random() < (ci === 0 ? 0.32 : 0.2)) {
          const person = cam.people[Math.floor(Math.random() * cam.people.length)]
          const type = TYPES[Math.floor(Math.random() * TYPES.length)]
          viol[person.id] = type
          fresh.push({ ...makeEvent(branch, cam, person, type, Date.now()), fresh: true })
        }
        next[cam.key] = { viol, tick, jit: Math.random() * 6, age: keep ? (old.age || 0) + 1 : 0 }
      })
      detRef.current = next
      setDet(next)
      if (fresh.length) setEvents((e) => [...fresh, ...e.map((x) => (x.fresh ? { ...x, fresh: false } : x))].slice(0, 80))
    }
    run()
    const t = setInterval(run, 2500)
    return () => clearInterval(t)
  }, [cams, branch, paused, main])

  const pickCity = (c) => { setCity(c); const b = CITIES.find((x) => x.id === c).branches[0]; setBranchId(b.id); setMain('Camera 1'); setSel(null) }
  const pickBranch = (b) => { setBranchId(b); setMain('Camera 1'); setSel(null) }

  const list = events.filter((e) => e.branch === branch.id).sort((a, b) => b.t - a.t)
  const current = list.find((e) => e.id === sel) || list[0]
  const camOf = (k) => cams.find((c) => c.key === k)
  const personOf = (e) => PEOPLE.find((p) => p.id === e.person)
  const mainCam = camOf(main) || cams[0]
  const others = cams.filter((c) => c.key !== mainCam.key)
  const countFor = (k) => list.filter((e) => e.cam === k && e.status === 'Open').length
  const shownCams = cams.filter((c) => (c.name + ' ' + c.area).toLowerCase().includes(q.toLowerCase()))
  const update = (id, patch) => setEvents((e) => e.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  return (
    <div className="lv">
      <div className="lv-bar">
        <div className="lv-filters">
          <label className="lux-sel"><span>City</span>
            <select value={city} onChange={(e) => pickCity(e.target.value)}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label className="lux-sel"><span>Branch</span>
            <select value={branchId} onChange={(e) => pickBranch(e.target.value)}>{CITIES.find((c) => c.id === city).branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          </label>
        </div>
        <div className="lv-legend" aria-label="Box colours"><span><i style={{ borderColor: '#2E90FA' }} />Hairnet</span><span><i style={{ borderColor: '#7A5AF8' }} />Mask</span><span><i style={{ borderColor: '#12B76A' }} />Gloves</span><span><i style={{ borderColor: '#E5484D', background: 'rgba(229,72,77,.15)' }} />Problem</span></div>
        <div className="lv-stats">
          <span><b>{cams.length}</b> cameras online</span>
          <span><b>{list.filter((e) => e.status === 'Open').length}</b> open events</span>
        </div>
      </div>

      <div className="lv-grid">
        <section className="lv-card lv-devices">
          <div className="lv-head"><h3>Camera list</h3><span className="lv-count">{cams.length}</span></div>
          <label className="lv-search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><input placeholder="Search cameras" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <ul>
            {shownCams.map((c) => {
              const n = countFor(c.key)
              return (
                <li key={c.key}>
                  <button className={c.key === mainCam.key ? 'on' : ''} onClick={() => setMain(c.key)}>
                    <span className={'lv-cam-ic' + (det[c.key] && Object.keys(det[c.key].viol).length ? ' alert' : '')}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" /></svg></span>
                    <span className="lv-cam-tx">{c.name}<em>{c.area}</em></span>
                    {n > 0 ? <span className="lv-badge">{n}</span> : <span className="lv-ok">OK</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="lv-card lv-detail">
          <div className="lv-head"><h3>Event details</h3>{current && <span className={'lv-status ' + current.status.toLowerCase()}>{current.status}</span>}</div>
          {current ? (
            <>
              <div className="lv-detail-top">
                <span className="lv-type" style={{ background: TYPE_COLOR[current.type] }}>{LABELS[current.type].name}</span>
                <Snap cam={camOf(current.cam)} person={personOf(current)} type={current.type} size="md" />
              </div>
              <dl className="lv-dl">
                <div><dt>Event ID</dt><dd className="mono">{current.id}</dd></div>
                <div><dt>Detected</dt><dd>{dateStr(new Date(current.t))} · {clock(new Date(current.t))}</dd></div>
                <div><dt>Location</dt><dd>{branch.name} · {current.cam} · {camOf(current.cam)?.area}</dd></div>
                <div><dt>Message</dt><dd>{MSG[current.type](current.person)} AI is {current.conf}% sure.</dd></div>
              </dl>
              <textarea className="lv-note" placeholder="Add a note…" value={current.note} onChange={(e) => update(current.id, { note: e.target.value })} />
              <div className="lv-detail-actions">
                <button onClick={() => { setMain(current.cam); toast(`Showing ${current.cam}`) }}>View camera</button>
                <Link to="/videos/v1?t=21">Watch clip</Link>
                <button className="primary" disabled={current.status === 'Resolved'} onClick={() => { update(current.id, { status: 'Resolved' }); toast('Marked as resolved') }}>{current.status === 'Resolved' ? 'Resolved' : 'Resolve'}</button>
              </div>
            </>
          ) : <p className="lv-empty">No events yet for this branch.</p>}
        </section>

        <div className="lv-main">
          <Feed cam={mainCam} det={det[mainCam.key]} big paused={paused} onTogglePause={() => setPaused((p) => !p)} now={now} />
        </div>

        <section className="lv-card lv-events">
          <div className="lv-head"><h3>Events</h3><span className="lv-livechip"><i />LIVE</span></div>
          <ul>
            {list.slice(0, 30).map((e) => (
              <li key={e.id}>
                <button className={(current && current.id === e.id ? 'on' : '') + (e.fresh ? ' fresh' : '')} onClick={() => setSel(e.id)}>
                  <Snap cam={camOf(e.cam)} person={personOf(e)} type={e.type} />
                  <span className="lv-ev-tx">
                    <b><i style={{ background: TYPE_COLOR[e.type] }} />{LABELS[e.type].name}</b>
                    <em>{clock(new Date(e.t))} · {e.cam} · {e.person}</em>
                    <small>{ago(e.t, now)}{e.status === 'Resolved' ? ' · Resolved' : ''}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="lv-tiles">
          {others.map((c) => <Feed key={c.key} cam={c} det={det[c.key]} now={now} onPick={() => setMain(c.key)} />)}
        </div>
      </div>
    </div>
  )
}
