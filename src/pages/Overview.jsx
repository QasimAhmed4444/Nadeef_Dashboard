import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { BRANCHES, PERIODS, GEAR, filterRows, summarize, trend, byHourOfDay, SEED_ALERTS } from '../data/analytics.js'
import { Icon, TypeChip } from '../components/ui.jsx'
import { LineChart, ColumnChart, BarList } from '../components/charts.jsx'
import LiveCam from '../components/LiveCam.jsx'

const pct1 = (v) => v.toFixed(1) + '%'

function Delta({ now, before, goodWhenUp, suffix = '' }) {
  if (before == null) return null
  const d = now - before
  if (Math.abs(d) < 0.05) return <span className="delta flat">No change</span>
  const good = goodWhenUp ? d > 0 : d < 0
  return (
    <span className={'delta ' + (good ? 'good' : 'bad')}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d={d > 0 ? 'M5 1L9 8H1z' : 'M5 9L1 2h8z'} fill="currentColor" /></svg>
      {Math.abs(d) < 10 && !Number.isInteger(d) ? Math.abs(d).toFixed(1) : Math.round(Math.abs(d))}{suffix}
    </span>
  )
}

function Gauge({ value }) {
  const r = 34, c = 2 * Math.PI * r
  const color = value >= 93 ? '#0B6B55' : value >= 91 ? '#D97706' : '#DC2626'
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r={r} fill="none" stroke="#EEF1F3" strokeWidth="9" />
      <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 42 42)" style={{ transition: 'stroke-dasharray .5s' }} />
    </svg>
  )
}

function ago(t) {
  const m = Math.max(0, Math.round((Date.now() - t.getTime()) / 60000))
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`
}

export default function Overview() {
  const { review, answerReview, toast } = useStore()
  const nav = useNavigate()
  const [period, setPeriod] = useState('7d')
  const [branch, setBranch] = useState('all')
  const [camera, setCamera] = useState('all')
  const [alerts, setAlerts] = useState(() => SEED_ALERTS.map((a) => ({ ...a, time: new Date(Date.now() - (new Date(2026, 11, 13, 13).getTime() - a.time.getTime())) })))
  const [livePaused, setLivePaused] = useState(false)

  const p = PERIODS.find((x) => x.id === period)
  const branchObj = BRANCHES.find((b) => b.id === branch)
  const cameras = branchObj ? branchObj.cameras : []
  const liveBranch = branchObj || BRANCHES[0]
  const liveCamera = camera !== 'all' ? camera : liveBranch.cameras[0]

  const d = useMemo(() => {
    const f = { branch, camera }
    const now = summarize(filterRows({ ...f, days: p.days }))
    const before = summarize(filterRows({ ...f, days: p.prev }))
    const rowsNow = filterRows({ ...f, days: p.days })
    const series = trend({ ...f, period })
    const hours = byHourOfDay(rowsNow).filter((h) => period !== 'today' || h.hour <= 13).map((h) => ({ ...h, label: `${h.hour}:00` }))
    const perBranch = BRANCHES.map((b) => ({ ...b, s: summarize(filterRows({ branch: b.id, camera: 'all', days: p.days })), prev: summarize(filterRows({ branch: b.id, camera: 'all', days: p.prev })) }))
    const camList = (branchObj ? [branchObj] : BRANCHES).flatMap((b) => b.cameras.map((c) => ({ b, c, s: summarize(filterRows({ branch: b.id, camera: c, days: p.days })) })))
    return { now, before, series, hours, perBranch, camList }
  }, [branch, camera, period, p, branchObj])

  const onLive = useCallback((e) => {
    setAlerts((list) => [{ id: 'live' + Date.now(), branch: liveBranch.id, camera: liveCamera, type: e.type, person: e.person, conf: e.conf, held: 4, time: new Date(), videoId: 'v1', at: 9, live: true }, ...list].slice(0, 60))
  }, [liveBranch.id, liveCamera])

  const shownAlerts = alerts.filter((a) => (branch === 'all' || a.branch === branch) && (camera === 'all' || a.camera === camera)).slice(0, 12)
  const openAlerts = alerts.filter((a) => !a.acked && (branch === 'all' || a.branch === branch) && (camera === 'all' || a.camera === camera)).length
  const ack = (id) => { setAlerts((l) => l.map((a) => (a.id === id ? { ...a, acked: true } : a))); toast('Alert marked as handled') }

  const typeRows = PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, value: d.now.byType[t], color: LABELS[t].color, swatch: LABELS[t].color })).sort((a, b) => b.value - a.value)
  const branchMax = Math.max(...d.perBranch.map((b) => b.s.problems), 1)
  const scope = [branchObj ? branchObj.name : 'All branches', camera !== 'all' ? camera : null, p.label].filter(Boolean).join(' · ')

  return (
    <>
      <header className="ov-head">
        <div>
          <h1>Overview</h1>
          <p className="t14 muted" style={{ marginTop: 4 }}>{scope}</p>
        </div>
        <Link className="btn primary" to="/videos/upload"><Icon name="upload" />Upload video</Link>
      </header>

      <div className="filters" role="group" aria-label="Filters">
        <div className="seg">
          {PERIODS.map((x) => <button key={x.id} className={period === x.id ? 'on' : ''} aria-pressed={period === x.id} onClick={() => setPeriod(x.id)}>{x.label}</button>)}
        </div>
        <label className="field">Branch
          <select value={branch} onChange={(e) => { setBranch(e.target.value); setCamera('all') }}>
            <option value="all">All branches</option>
            {BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="field">Camera
          <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj} title={branchObj ? '' : 'Pick a branch first'}>
            <option value="all">All cameras</option>
            {cameras.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {(branch !== 'all' || camera !== 'all') && <button className="btn ghost sm" onClick={() => { setBranch('all'); setCamera('all') }}>Clear</button>}
      </div>

      <section className="kpis" aria-label="Key numbers">
        <div className="kpi-tile hero">
          <Gauge value={d.now.overall} />
          <div>
            <span className="k-label">Compliance</span>
            <span className="k-num">{pct1(d.now.overall)}</span>
            <Delta now={d.now.overall} before={d.before.overall} goodWhenUp suffix=" pts" />
          </div>
        </div>
        {GEAR.map((g) => (
          <div key={g.id} className="kpi-tile">
            <span className="k-label">{g.name}</span>
            <span className="k-num">{pct1(d.now.gear[g.id])}</span>
            <div className="bar" style={{ height: 6 }}><div style={{ width: d.now.gear[g.id] + '%', background: g.color }} /></div>
            <Delta now={d.now.gear[g.id]} before={d.before.gear[g.id]} goodWhenUp suffix=" pts" />
          </div>
        ))}
        <Link to="/problems" className="kpi-tile link">
          <span className="k-label">Problems</span>
          <span className="k-num" style={{ color: '#B4361A' }}>{d.now.problems.toLocaleString()}</span>
          <Delta now={d.now.problems} before={d.before.problems} />
        </Link>
        <Link to="/review" className="kpi-tile link">
          <span className="k-label">To review</span>
          <span className="k-num" style={{ color: 'var(--purple)' }}>{review.length}</span>
          <span className="k-sub">{openAlerts} open alerts</span>
        </Link>
      </section>

      <div className="row">
        <section className="card grow2 live-card" style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <div className="between" style={{ padding: '16px 18px', alignItems: 'center' }}>
            <h2><span className="live-dot" />Live · {liveBranch.name}</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="t13 muted">{liveCamera}</span>
              <button className="btn sm" onClick={() => setLivePaused((v) => !v)} aria-pressed={livePaused}>{livePaused ? 'Resume' : 'Pause'}</button>
            </div>
          </div>
          <LiveCam cameraLabel={`${liveBranch.name} · ${liveCamera}`} onEvent={onLive} paused={livePaused} />
        </section>

        <section className="card grow1 alerts-card" style={{ gap: 12 }}>
          <div className="between"><h2>Latest alerts</h2><span className="chip" style={{ color: '#B4361A', background: '#FDEEE8' }}>{openAlerts} open</span></div>
          <div className="alerts">
            {shownAlerts.map((a) => (
              <div key={a.id} className={'alert' + (a.live ? ' fresh' : '') + (a.acked ? ' done' : '')}>
                <span className="alert-bar" style={{ background: LABELS[a.type].color }} />
                <div className="alert-body">
                  <div className="between" style={{ alignItems: 'center' }}><TypeChip type={a.type} /><span className="t12 muted">{ago(a.time)}</span></div>
                  <span className="t13">{a.person} · {BRANCHES.find((b) => b.id === a.branch).name} · {a.camera}</span>
                  <div className="alert-actions">
                    <Link to={`/videos/${a.videoId}?t=${a.at}`} className="t13" style={{ fontWeight: 600 }}>Watch</Link>
                    {a.acked ? <span className="t13 muted">Handled</span> : <button className="link-btn t13" style={{ padding: 0 }} onClick={() => ack(a.id)}>Mark handled</button>}
                  </div>
                </div>
              </div>
            ))}
            {shownAlerts.length === 0 && <p className="t14 muted">No alerts here.</p>}
          </div>
          <Link to="/problems" className="t14" style={{ fontWeight: 600 }}>All problems</Link>
        </section>
      </div>

      <div className="row">
        <section className="card grow2">
          <div className="between"><h2>Compliance over time</h2><span className="t13 muted">{p.days.length === 1 ? 'by hour' : 'by day'}</span></div>
          <LineChart data={d.series} series={GEAR.map((g) => ({ key: g.id, name: g.name, color: g.color }))} />
        </section>
        <section className="card grow1">
          <div className="between"><h2>Problems by type</h2><span className="t13 muted">{d.now.problems.toLocaleString()}</span></div>
          <BarList rows={typeRows} onPick={(t) => nav('/problems?type=' + t)} />
        </section>
      </div>

      <div className="row">
        <section className="card grow1">
          <div className="between"><h2>Problems by branch</h2></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {d.perBranch.map((b) => (
              <button key={b.id} className={'branch-row' + (branch === b.id ? ' on' : '')} onClick={() => { setBranch(branch === b.id ? 'all' : b.id); setCamera('all') }}>
                <div className="between" style={{ alignItems: 'baseline' }}>
                  <span style={{ fontWeight: 600, fontSize: 15 }}>{b.name}</span>
                  <span className="t13"><strong style={{ fontSize: 18 }}>{b.s.problems.toLocaleString()}</strong> <Delta now={b.s.problems} before={b.prev.problems} /></span>
                </div>
                <div className="stack" style={{ width: (b.s.problems / branchMax) * 100 + '%' }}>
                  {PROBLEM_TYPES.map((t) => b.s.byType[t] > 0 && <span key={t} title={`${LABELS[t].name}: ${b.s.byType[t]}`} style={{ flex: b.s.byType[t], background: LABELS[t].color }} />)}
                </div>
                <div className="between t12 muted"><span>Compliance {pct1(b.s.overall)}</span><span>{b.cameras.length} cameras</span></div>
              </button>
            ))}
            <div className="legend-row">
              {PROBLEM_TYPES.map((t) => <span key={t}><i style={{ background: LABELS[t].color }} />{LABELS[t].name}</span>)}
            </div>
          </div>
        </section>
        <section className="card grow2">
          <div className="between"><h2>Compliance by camera</h2><span className="t13 muted">Click to filter</span></div>
          <BarList
            rows={[...d.camList].sort((a, b) => a.s.overall - b.s.overall).map(({ b, c, s }) => ({ key: b.id + '|' + c, name: c, sub: b.name, value: s.overall, color: s.overall >= 93 ? '#0B6B55' : s.overall >= 91 ? '#D97706' : '#DC2626' }))}
            max={100} format={pct1} selected={camera !== 'all' ? branch + '|' + camera : null}
            onPick={(k) => { const [bid, c] = k.split('|'); setBranch(bid); setCamera(camera === c && branch === bid ? 'all' : c) }}
          />
          <div className="legend-row"><span><i style={{ background: '#0B6B55' }} />93% and up</span><span><i style={{ background: '#D97706' }} />91–93%</span><span><i style={{ background: '#DC2626' }} />Under 91%</span></div>
        </section>
      </div>

      <div className="row">
        <section className="card grow2">
          <div className="between"><h2>Problems by hour of day</h2><span className="t13 muted">Rush hours stand out</span></div>
          <ColumnChart data={d.hours} valueKey="problems" labelKey="label" color="#EA580C" format={(v) => `${v} problems`} highlight={(h) => (h.hour >= 12 && h.hour <= 14) || (h.hour >= 19 && h.hour <= 21)} />
        </section>

        <section className="card grow1" style={{ gap: 12 }}>
          <div className="between"><h2>Needs your review</h2><span className="chip" style={{ color: 'var(--purple)', background: 'var(--purple-soft)' }}>{review.length}</span></div>
          {review.slice(0, 2).map((r) => (
            <div key={r.id} className="review-mini">
              <div className="thumb" style={{ width: 60, height: 40 }}><span style={{ width: 20, height: 16, border: '2px solid #8B5CF6', borderRadius: 3 }} /></div>
              <div style={{ flex: 1, minWidth: 0 }}><div className="t14" style={{ fontWeight: 600 }}>{r.guess}</div><div className="t12 muted">{r.who} · {r.conf}% sure · {fmt(r.at)}</div></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="icon-btn" aria-label="Model was right" title="Right" onClick={() => { answerReview(r.id); toast('Saved: the model was right') }} style={{ color: 'var(--green)', border: '1px solid var(--line)' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></button>
                <button className="icon-btn" aria-label="Wrong box" title="Wrong" onClick={() => { answerReview(r.id); toast('Saved: wrong box') }} style={{ color: 'var(--red)', border: '1px solid var(--line)' }}><Icon name="x" size={16} /></button>
              </div>
            </div>
          ))}
          {review.length === 0 && <p className="t14 muted">All caught up.</p>}
          <Link to="/review" className="t14" style={{ fontWeight: 600 }}>Open review queue</Link>
        </section>
      </div>
    </>
  )
}
