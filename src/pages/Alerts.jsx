import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { LABELS } from '../data/seed.js'
import { CITIES, BRANCHES } from '../data/analytics.js'
import { ALL_CAMS, TYPE_COLOR, MSG, Snap, Clip } from './Live.jsx'
import Avatar from '../components/Avatar.jsx'

const TYPES = ['noGlove', 'noMask', 'maskWrong', 'noHairnet']
const LEVEL = { noGlove: 'High', noMask: 'High', maskWrong: 'Medium', noHairnet: 'Medium' }
const PERIODS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['month', 'This month']]
const H = 3600000

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const pad = (n) => String(n).padStart(2, '0')
const when = (t) => {
  const d = new Date(t), now = new Date()
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const days = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 86400000)
  return days === 0 ? `Today, ${time}` : days === 1 ? `Yesterday, ${time}` : `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${time}`
}
const mins = (m) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`)

// 30 days of alerts across all branches. Same list every load.
function seedAlerts() {
  const r = rng(2026)
  const out = []
  let t = Date.now() - 6 * 60000
  for (let i = 0; i < 140; i++) {
    const cam = ALL_CAMS[Math.floor(r() * ALL_CAMS.length)]
    if (!cam.people.length) continue
    const person = cam.people[Math.floor(r() * cam.people.length)]
    const type = TYPES[Math.floor(r() * TYPES.length)]
    const age = (Date.now() - t) / H
    const status = age < 1.5 ? (r() < 0.75 ? 'Open' : 'Seen') : age < 26 ? (r() < 0.3 ? 'Open' : r() < 0.5 ? 'Seen' : 'Resolved') : 'Resolved'
    out.push({ id: 'AL-' + (5200 - i), cam: cam.key, branch: cam.branch.id, city: cam.branch.city, person: person.tag, type, t, status, conf: 70 + Math.floor(r() * 27), response: status === 'Resolved' ? 3 + r() * 25 : null })
    t -= (0.05 + r() * 0.5) * 4 * H * (i < 20 ? 0.35 : 1)
  }
  return out
}

function inPeriod(t, p) {
  const day0 = new Date(new Date().toDateString()).getTime()
  if (p === 'today') return t >= day0
  if (p === 'yesterday') return t >= day0 - 86400000 && t < day0
  if (p === '7d') return t >= day0 - 6 * 86400000
  return t >= day0 - 29 * 86400000
}

export default function Alerts() {
  const { toast, managers } = useStore()
  const [alerts, setAlerts] = useState(seedAlerts)
  const [city, setCity] = useState('all')
  const [branch, setBranch] = useState('all')
  const [camera, setCamera] = useState('all')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('Open')
  const [period, setPeriod] = useState('7d')
  const [sel, setSel] = useState(null)
  const cityObj = CITIES.find((c) => c.id === city)
  const branchObj = BRANCHES.find((b) => b.id === branch)
  const camOf = (k) => ALL_CAMS.find((c) => c.key === k)

  const scoped = useMemo(() => alerts.filter((a) => inPeriod(a.t, period) && (city === 'all' || a.city === city) && (branch === 'all' || a.branch === branch) && (camera === 'all' || camOf(a.cam)?.name === camera) && (type === 'all' || a.type === type)), [alerts, period, city, branch, camera, type])
  const list = scoped.filter((a) => status === 'all' || a.status === status)
  const current = list.find((a) => a.id === sel) || list[0]
  const resolved = scoped.filter((a) => a.response != null)
  const avgResp = resolved.length ? resolved.reduce((s, a) => s + a.response, 0) / resolved.length : 0
  const high = scoped.filter((a) => a.status !== 'Resolved' && LEVEL[a.type] === 'High').length
  const byBranch = Object.entries(scoped.reduce((m, a) => ({ ...m, [a.branch]: (m[a.branch] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const top = byBranch[0] ? BRANCHES.find((b) => b.id === byBranch[0][0]) : null

  const kpis = [
    ['Open', scoped.filter((a) => a.status === 'Open').length, 'need action', 'red'],
    ['High risk', high, 'no glove or mask', 'amber'],
    ['Resolved', scoped.filter((a) => a.status === 'Resolved').length, `of ${scoped.length} alerts`, 'green'],
    ['Avg response', resolved.length ? mins(avgResp) : '—', 'to resolve', 'navy'],
    ['Most alerts', top ? top.name : '—', top ? `${byBranch[0][1]} alerts` : '', 'navy'],
  ]

  const setStat = (id, st) => { setAlerts((as) => as.map((a) => (a.id === id ? { ...a, status: st, response: st === 'Resolved' ? Math.max(1, (Date.now() - a.t) / 60000) : a.response } : a))); toast(st === 'Resolved' ? 'Alert resolved' : 'Marked as seen') }
  const mgrFor = (b) => managers.find((m) => m.branches.includes(b))
  const counts = { all: scoped.length, Open: 0, Seen: 0, Resolved: 0 }
  scoped.forEach((a) => counts[a.status]++)

  return (
    <div className="al">
      <header className="vd-head">
        <div><h1>Alerts</h1><p>Every hygiene problem the AI caught, by branch and camera.</p></div>
      </header>

      <div className="al-filters">
        <label className="lux-sel"><span>City</span>
          <select value={city} onChange={(e) => { setCity(e.target.value); setBranch('all'); setCamera('all') }}>
            <option value="all">All cities</option>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
        <label className="lux-sel"><span>Branch</span>
          <select value={branch} onChange={(e) => { setBranch(e.target.value); setCamera('all') }} disabled={!cityObj}>
            <option value="all">{cityObj ? 'All branches' : 'Select city'}</option>{cityObj?.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select></label>
        <label className="lux-sel"><span>Camera</span>
          <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj}>
            <option value="all">{branchObj ? 'All cameras' : 'Select branch'}</option>{branchObj && Array.from({ length: branchObj.cameras }, (_, i) => <option key={i}>Camera {i + 1}</option>)}
          </select></label>
        <label className="lux-sel"><span>Problem</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All problems</option>{TYPES.map((t) => <option key={t} value={t}>{LABELS[t].name}</option>)}
          </select></label>
        <label className="lux-sel date"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v16H4zM4 10h16M9 3v4M15 3v4" /></svg>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">{PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>

      <section className="al-kpis">
        {kpis.map(([l, v, sub, tone]) => (
          <div key={l} className={'al-kpi ' + tone}><span>{l}</span><b>{v}</b><em>{sub}</em></div>
        ))}
      </section>

      <div className="al-main">
        <section className="al-card">
          <div className="al-tabs" role="tablist">
            {[['Open', 'Open'], ['Seen', 'Seen'], ['Resolved', 'Resolved'], ['all', 'All']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={status === k} className={status === k ? 'on' : ''} onClick={() => { setStatus(k); setSel(null) }}>{l}<span>{counts[k]}</span></button>
            ))}
          </div>
          <div className="al-list">
            {list.length === 0 && <p className="lv-empty" style={{ padding: 20, textAlign: 'center' }}>No alerts here. All clear.</p>}
            {list.slice(0, 60).map((a) => {
              const cam = camOf(a.cam)
              return (
                <button key={a.id} className={'al-row' + (current?.id === a.id ? ' on' : '')} onClick={() => setSel(a.id)} style={{ '--c': TYPE_COLOR[a.type] }}>
                  <Snap cam={cam} person={cam?.people.find((p) => p.tag === a.person)} type={a.type} />
                  <span className="al-tx">
                    <b>{LABELS[a.type].name}<i className={'al-lvl ' + LEVEL[a.type].toLowerCase()}>{LEVEL[a.type]}</i></b>
                    <em>{cam?.branch.name} · {cam?.name} · {a.person}</em>
                  </span>
                  <span className="al-when">{when(a.t)}<i className={'al-st ' + a.status.toLowerCase()}>{a.status}</i></span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="al-card al-detail">
          {current ? (() => {
            const cam = camOf(current.cam)
            const mgr = mgrFor(current.branch)
            return (
              <>
                <Clip cam={cam} person={cam?.people.find((p) => p.tag === current.person)} type={current.type} now={new Date(current.t)} />
                <div className="lv-detail-row">
                  <span className="lv-type" style={{ background: TYPE_COLOR[current.type] }}>{LABELS[current.type].name}</span>
                  <span className={'al-st ' + current.status.toLowerCase()}>{current.status}</span>
                </div>
                <p className="lv-msg">{MSG[current.type](current.person)}</p>
                <div className="lv-where">
                  <span><em>Branch</em><b>{cam?.branch.name}</b></span>
                  <span><em>Camera</em><b>{cam?.name}</b></span>
                  <span><em>Area</em><b>{cam?.area}</b></span>
                </div>
                <dl className="lv-dl grid">
                  <div><dt>Alert ID</dt><dd className="mono">{current.id}</dd></div>
                  <div><dt>Time</dt><dd>{when(current.t)}</dd></div>
                  <div><dt>Risk</dt><dd>{LEVEL[current.type]}</dd></div>
                  <div><dt>Response</dt><dd>{current.response != null ? mins(current.response) : 'Waiting'}</dd></div>
                </dl>
                {mgr && <div className="al-mgr"><Avatar seed={mgr.id + mgr.name} photo={mgr.photo} size={28} alt="" /><span><em>Branch manager</em><b>{mgr.name}</b></span></div>}
                <div className="lv-detail-actions">
                  <Link to="/videos/v1?t=21">Watch clip</Link>
                  <button disabled={current.status !== 'Open'} onClick={() => setStat(current.id, 'Seen')}>Mark seen</button>
                  <button className="primary" disabled={current.status === 'Resolved'} onClick={() => setStat(current.id, 'Resolved')}>{current.status === 'Resolved' ? 'Resolved' : 'Resolve'}</button>
                </div>
              </>
            )
          })() : <p className="lv-empty">Pick an alert to see it.</p>}
        </section>
      </div>
    </div>
  )
}
