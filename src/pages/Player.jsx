import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams, Navigate } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS } from '../data/seed.js'
import { Icon, Modal, StatusChip } from '../components/ui.jsx'
import { VIEWS, peopleIn, gearBoxes } from '../data/kitchen.js'

// Recordings are 960x540 clips of the kitchen photo with a slow 4% zoom over 30 s.
// Boxes follow the same zoom so they stay on the people.
const W = 960, H = 540
function people(t, viewKey) {
  const view = VIEWS[viewKey] || VIEWS.cooking
  const [vx, vy, vw] = view.box
  const s = W / vw
  const z = 1 + 0.04 * Math.min(Math.max(t, 0), 30) / 30
  const map = ([x, y, w, h]) => [W / 2 + ((x - vx) * s - W / 2) * z, H / 2 + ((y - vy) * s - H / 2) * z, w * s * z, h * s * z]
  const out = {}
  peopleIn(view.box).forEach((p, i) => {
    const g = gearBoxes(p)
    out['P' + (i + 1)] = { body: map(p.body), head: map(g.hair), mask: map(g.mask), hand: map(g.glove[0]), hat: 'hairnet' }
  })
  return out
}
const pct = ([x, y, w, h]) => ({ left: (x / W) * 100 + '%', top: (y / H) * 100 + '%', width: (w / W) * 100 + '%', height: (h / H) * 100 + '%' })
const slot = { noGlove: 'hand', maskWrong: 'mask', noMask: 'mask', noHairnet: 'head' }

export default function Player() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { videos, problems, setProblemStatus, toast } = useStore()
  const video = videos.find((v) => v.id === id)
  const ref = useRef(null)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [dur, setDur] = useState(30)
  const [sel, setSel] = useState(null)
  const [show, setShow] = useState({ people: true, good: true, bad: true, conf: true })
  const [mode, setMode] = useState(null) // 'wrong' | 'draw'
  const [wrong, setWrong] = useState([])
  const [drawn, setDrawn] = useState([])
  const [pending, setPending] = useState(null)

  const list = useMemo(() => problems.filter((p) => p.videoId === id).sort((a, b) => a.start - b.start), [problems, id])

  useEffect(() => {
    const s = Number(params.get('t'))
    if (s && ref.current) { ref.current.currentTime = s; setT(s); const p = list.find((x) => x.start === s); if (p) setSel(p.id) }
  }, [params, list])

  if (!video) return <Navigate to="/videos" replace />

  const seek = (s) => { if (ref.current) ref.current.currentTime = s; setT(s) }
  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) v.play(); else v.pause() }
  const active = list.filter((p) => p.status !== 'Dismissed' && t >= p.start && t < p.end)
  const ppl = people(t, video.view)

  const boxes = []
  Object.entries(ppl).forEach(([who, b]) => {
    if (show.people) boxes.push({ key: who, kind: 'person', rect: b.body, tag: who })
    const items = [
      ['head', b.hat, b.hat === 'cap' ? 88 : 94],
      ['mask', 'mask', 90],
      ['hand', 'glove', 91],
    ]
    items.forEach(([part, good, conf]) => {
      const bad = active.find((p) => p.person === who && slot[p.type] === part)
      const label = bad ? bad.type : (who === 'P2' && part === 'head' && t >= 26 && t < 27.5 ? 'unsure' : good)
      const isBad = !!bad
      if ((isBad && !show.bad) || (!isBad && !show.good)) return
      const key = who + part
      boxes.push({ key, rect: b[part], label, conf: bad ? bad.conf : conf, who: isBad ? who : null, bad: isBad, wrong: wrong.includes(key) })
    })
  })

  const clickVideo = (e) => {
    if (mode !== 'draw') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H
    setPending({ rect: [x - 35, y - 30, 70, 60], at: t })
    ref.current?.pause()
  }
  const report = () => {
    const rows = [['start', 'end', 'problem', 'person', 'sure', 'status'], ...list.map((p) => [fmt(p.start), fmt(p.end), LABELS[p.type].name, p.person, p.conf + '%', p.status])]
    navigator.clipboard.writeText(rows.map((r) => r.join(',')).join('\n'))
      .then(() => toast('Report copied as CSV'))
      .catch(() => toast('Copy was blocked by the browser'))
  }
  const selected = list.find((p) => p.id === sel)

  return (
    <>
      <nav aria-label="Breadcrumb" className="t14 muted" style={{ display: 'flex', gap: 8, minWidth: 0 }}><Link to="/videos?tab=recordings" style={{ fontWeight: 500 }}>Live Cameras</Link><span aria-hidden="true">/</span><span className="ellipsis">{video.name}</span></nav>
      <header className="page-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="ellipsis" style={{ fontSize: 24, maxWidth: 760 }} title={video.name}>{video.name}</h1>
          <p className="t14 muted" style={{ marginTop: 6 }}>{video.camera} · {video.branch} · {video.uploaded} · {fmt(dur)} · model rfdetr-small@9d87afcf9620</p>
        </div>
        <button className="btn" onClick={report}><Icon name="download" />Copy report</button>
      </header>

      <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>
        <section aria-label="Video" className="grow3" style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode && (
            <div className="between" style={{ background: 'var(--purple-soft)', color: 'var(--purple)', borderRadius: 10, padding: '10px 14px', alignItems: 'center' }}>
              <span className="t14" style={{ fontWeight: 600 }}>{mode === 'wrong' ? 'Click a box on the video to mark it wrong.' : 'Click on the video where the model missed something.'}</span>
              <button className="btn sm" onClick={() => setMode(null)}>Done</button>
            </div>
          )}
          <div className="video-box" onClick={clickVideo} style={{ cursor: mode === 'draw' ? 'crosshair' : 'default' }}>
            <video ref={ref} src={video.src} playsInline muted
              onTimeUpdate={(e) => setT(e.target.currentTime)} onLoadedMetadata={(e) => setDur(e.target.duration || 30)}
              onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
            {boxes.map((b) => {
              const l = b.kind === 'person' ? null : LABELS[b.label]
              return (
                <div key={b.key} className={'ov' + (b.kind === 'person' ? ' person' : '')}
                  onClick={(e) => { if (mode === 'wrong' && b.kind !== 'person') { e.stopPropagation(); setWrong((w) => w.includes(b.key) ? w : [...w, b.key]); toast('Marked as wrong. Thanks!') } }}
                  style={{ ...pct(b.rect), borderColor: l ? l.color : '#fff', borderWidth: b.bad ? 3 : 2, borderStyle: b.wrong ? 'dashed' : 'solid', opacity: b.wrong ? 0.6 : 1, pointerEvents: mode === 'wrong' && b.kind !== 'person' ? 'auto' : 'none', cursor: 'pointer' }}>
                  {b.kind === 'person' ? <span className="tag">{b.tag}</span>
                    : (show.conf || b.bad) && <span className="tag" style={{ top: b.key.endsWith('head') ? 'auto' : '100%', bottom: b.key.endsWith('head') ? '100%' : 'auto', background: l.color, color: b.label === 'cap' ? '#15181C' : '#fff' }}>
                      {l.name}{show.conf ? ` ${b.conf}%` : ''}{b.who ? ` · ${b.who}` : ''}{b.wrong ? ' · wrong' : ''}
                    </span>}
                </div>
              )
            })}
            {drawn.filter((d) => Math.abs(d.at - t) < 1.5).map((d, i) => (
              <div key={i} className="ov" style={{ ...pct(d.rect), borderColor: '#fff', borderStyle: 'dashed' }}><span className="tag" style={{ top: '100%', background: '#fff', color: '#15181C' }}>Added: {LABELS[d.label].name}</span></div>
            ))}
            <div className="now-box">
              <span className="t12" style={{ color: '#B9C2C9', textTransform: 'uppercase', letterSpacing: '.05em' }}>Problems now</span>
              {active.length === 0 && <span style={{ color: '#B9C2C9' }}>None</span>}
              {active.map((p) => <span key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dot" style={{ background: LABELS[p.type].color }} />{LABELS[p.type].name} · {p.person}</span>)}
            </div>
            <span style={{ position: 'absolute', right: 12, top: 12, background: 'rgba(21,24,28,.88)', color: '#fff', fontSize: 13, fontWeight: 600, padding: '6px 10px', borderRadius: 8 }}>{fmt(t)}</span>
          </div>

          <div className="card" style={{ padding: '12px 16px', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} style={{ width: 44, height: 44, flex: 'none', border: 0, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={playing ? 'pause' : 'play'} /></button>
              <span className="t14" style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', flex: 'none' }}>{fmt(t)} / {fmt(dur)}</span>
              <div className="timeline" role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)} tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'ArrowRight') seek(Math.min(dur, t + 1)); if (e.key === 'ArrowLeft') seek(Math.max(0, t - 1)) }}
                onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * dur) }}>
                <div className="track" />
                {list.filter((p) => p.status !== 'Dismissed').map((p) => <div key={p.id} className="seg-mark" style={{ left: (p.start / dur) * 100 + '%', width: ((p.end - p.start) / dur) * 100 + '%', background: LABELS[p.type].color }} />)}
                <div className="seg-mark" style={{ left: (26 / dur) * 100 + '%', width: (1.5 / dur) * 100 + '%', background: '#8B5CF6' }} />
                <div className="head" style={{ left: `calc(${(t / dur) * 100}% - 1px)` }} />
              </div>
              <label className="t13 muted" style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}>Speed
                <select defaultValue="1" onChange={(e) => { if (ref.current) ref.current.playbackRate = Number(e.target.value) }} style={{ border: '1px solid var(--line)', borderRadius: 6, background: '#fff', fontSize: 13, padding: 4 }}>
                  <option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option>
                </select>
              </label>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13, color: 'var(--ink-2)', borderTop: '1px solid var(--line-2)', paddingTop: 10 }}>
              <span className="muted">Show</span>
              {[['people', 'People'], ['good', 'Worn correctly'], ['bad', 'Problems'], ['conf', 'Confidence %']].map(([k, l]) => (
                <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={show[k]} onChange={() => setShow((s) => ({ ...s, [k]: !s[k] }))} style={{ accentColor: 'var(--green)' }} />{l}</label>
              ))}
            </div>
          </div>
        </section>

        <aside className="grow1" style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="card" style={{ padding: 18, gap: 12 }}>
            <div className="between"><h2 style={{ fontSize: 16 }}>Problems in this video</h2><span className="t13 muted">{list.length}</span></div>
            <p className="t13 muted">Click one to jump to that moment.</p>
            <div className="plist" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
              {list.length === 0 && <p className="t14 muted">No problems found. All clear.</p>}
              {list.map((p) => (
                <button key={p.id} className={sel === p.id ? 'on' : ''} aria-pressed={sel === p.id} onClick={() => { setSel(p.id); seek(p.start); ref.current?.pause() }}>
                  <span style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums', width: 76, flex: 'none' }}>{fmt(p.start)}–{fmt(p.end)}</span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}><span className="t14" style={{ fontWeight: 600 }}>{LABELS[p.type].name}</span><span className="t12 muted">{p.person} · {p.conf}% sure</span></span>
                  <StatusChip status={p.status} />
                </button>
              ))}
            </div>
            {selected && (
              <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--line-2)', paddingTop: 12 }}>
                <button className="btn sm" style={{ flex: 1 }} onClick={() => { setProblemStatus(selected.id, 'Confirmed'); toast('Problem confirmed') }}>Confirm</button>
                <button className="btn sm" style={{ flex: 1 }} onClick={() => { setProblemStatus(selected.id, 'Dismissed'); toast('Problem dismissed') }}>Not a problem</button>
              </div>
            )}
          </section>

          <section className="card" style={{ padding: 18, gap: 10 }}>
            <h2 style={{ fontSize: 16 }}>People</h2>
            {['P1', 'P2'].map((who) => {
              const ps = list.filter((p) => p.person === who && p.status !== 'Dismissed')
              return (
                <div key={who} className="between t14" style={{ alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>{who}</span>
                  {ps.length ? <span className="chip" style={{ color: LABELS[ps[0].type].text, background: LABELS[ps[0].type].bg }}>{ps.length} problem{ps.length > 1 ? 's' : ''}</span> : <span className="chip" style={{ color: 'var(--green)', background: 'var(--green-soft)' }}>All clear</span>}
                </div>
              )
            })}
            <p className="t12 muted">Someone who leaves the view and comes back may get a new number.</p>
          </section>

          <section className="card" style={{ padding: 18, gap: 10 }}>
            <h2 style={{ fontSize: 16 }}>Is a box wrong?</h2>
            <p className="t13 muted">Pause the video, then fix it. Your fixes train the next model.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn" style={{ flex: '1 1 120px', borderColor: mode === 'wrong' ? 'var(--purple)' : undefined }} onClick={() => { ref.current?.pause(); setMode(mode === 'wrong' ? null : 'wrong') }}>Mark a box wrong</button>
              <button className="btn" style={{ flex: '1 1 120px', borderColor: mode === 'draw' ? 'var(--purple)' : undefined }} onClick={() => { ref.current?.pause(); setMode(mode === 'draw' ? null : 'draw') }}>Draw a missed box</button>
            </div>
          </section>
        </aside>
      </div>

      {pending && (
        <Modal title="What did the model miss?" onClose={() => setPending(null)}>
          <div className="label-grid">
            {Object.keys(LABELS).filter((k) => k !== 'unsure').map((k) => (
              <button key={k} onClick={() => { setDrawn((d) => [...d, { ...pending, label: k }]); setPending(null); toast('Box added: ' + LABELS[k].name) }}><span className="sq" style={{ borderColor: LABELS[k].color }} />{LABELS[k].name}</button>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
