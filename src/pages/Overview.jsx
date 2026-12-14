import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { CITIES, BRANCHES, PERIODS, GEAR, cameraNames, filterRows, summarize, trend, SEED_ALERTS } from '../data/analytics.js'
import { AreaSpark, TrendChart, Donut, StackedColumns } from '../components/dashCharts.jsx'

const ICONS = {
  compliance: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9c-4.6-.8-8-4.5-8-9V6zM8.5 12l2.5 2.5l4.5-5',
  glove: 'M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5V4a1.5 1.5 0 0 1 3 0v6M13 9.5V5a1.5 1.5 0 0 1 3 0v6.5M16 8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3.4 15a1.5 1.5 0 0 1 2.3-1.9L7 14.5',
  mask: 'M3 9c3-2 6-3 9-3s6 1 9 3v3c0 4-4 7-9 7s-9-3-9-7zM3 10H1.5M21 10h1.5M7 11h10M8 14.5h8',
  hair: 'M7 14a4 4 0 0 1-.6-7.96A5 5 0 0 1 16 5a4 4 0 0 1 1 7.87V14zM7 14v5h10v-5M7 17h10',
  problems: 'M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  check: 'M5 12l5 5l9-10',
  x: 'M6 6l12 12M18 6L6 18',
}
const Ico = ({ d, size = 18, w = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

const pct1 = (v) => v.toFixed(1) + '%'
const TARGET = 95
const VS = { today: 'vs yesterday', yesterday: 'vs day before', '7d': 'vs previous 7 days', month: 'vs previous 30 days' }
const agoText = (m) => (m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`)

function DeltaChip({ now, before, goodWhenUp, unit = '' }) {
  const d = now - before
  if (Math.abs(d) < 0.05) return <span className="chip-d flat">0{unit}</span>
  const good = goodWhenUp ? d > 0 : d < 0
  const isPct = !Number.isInteger(now)
  const val = isPct ? Math.abs(d).toFixed(1) + unit : Math.round((Math.abs(d) / Math.max(1, before)) * 100) + '%'
  return (
    <span className={'chip-d ' + (good ? 'good' : 'bad')}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d={d > 0 ? 'M5 1.5L9 7.5H1z' : 'M5 8.5L1 2.5h8z'} fill="currentColor" /></svg>{val}
    </span>
  )
}

export default function Overview() {
  const { review, answerReview, toast } = useStore()
  const [period, setPeriod] = useState('7d')
  const [city, setCity] = useState('all')
  const [branch, setBranch] = useState('all')
  const [camera, setCamera] = useState('all')
  const [metric, setMetric] = useState('overall')
  const [tab, setTab] = useState('alerts')
  const [alerts, setAlerts] = useState(SEED_ALERTS)

  const p = PERIODS.find((x) => x.id === period)
  const cityObj = CITIES.find((c) => c.id === city)
  const branchObj = BRANCHES.find((b) => b.id === branch)

  const d = useMemo(() => {
    const f = { city, branch, camera }
    const now = summarize(filterRows(f, p.days))
    const before = summarize(filterRows(f, p.prev))
    const series = trend(f, period)
    const bo = BRANCHES.find((b) => b.id === branch)
    // branch view: branches in scope; inside a branch: its cameras
    const units = bo
      ? cameraNames(bo).map((c) => ({ key: c, name: c, sub: bo.name, f: { city: bo.city, branch: bo.id, camera: c } }))
      : BRANCHES.filter((b) => city === 'all' || b.city === city).map((b) => ({ key: b.id, name: b.name, sub: b.cityName, f: { city: b.city, branch: b.id, camera: 'all' } }))
    const perUnit = units.map((u) => ({ ...u, s: summarize(filterRows(u.f, p.days)), b: summarize(filterRows(u.f, p.prev)) }))
    return { now, before, series, perUnit }
  }, [city, branch, camera, period, p])

  const inScope = (a) => (city === 'all' || a.city === city) && (branch === 'all' || a.branch === branch) && (camera === 'all' || a.camera === camera)
  const openAlerts = alerts.filter((a) => inScope(a) && !a.acked)

  const pickCity = (v) => { setCity(v); setBranch('all'); setCamera('all') }
  const pickBranch = (v) => { setBranch(v); setCamera('all'); if (v !== 'all') setCity(BRANCHES.find((b) => b.id === v).city) }
  const pickUnit = (k) => (branchObj ? setCamera(camera === k ? 'all' : k) : pickBranch(branch === k ? 'all' : k))

  const cards = [
    { key: 'compliance', label: 'Compliance', icon: ICONS.compliance, tint: '#ECFDF3', ink: '#067647', value: pct1(d.now.overall), delta: <DeltaChip now={d.now.overall} before={d.before.overall} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.overall), color: '#12B76A' },
    { key: 'glove', label: 'Gloves', icon: ICONS.glove, tint: '#EFF4FF', ink: '#1D4ED8', value: pct1(d.now.gear.glove), delta: <DeltaChip now={d.now.gear.glove} before={d.before.gear.glove} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.glove), color: '#2E7DE0' },
    { key: 'mask', label: 'Masks', icon: ICONS.mask, tint: '#FFF4ED', ink: '#C4320A', value: pct1(d.now.gear.mask), delta: <DeltaChip now={d.now.gear.mask} before={d.before.gear.mask} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.mask), color: '#F47230' },
    { key: 'hair', label: 'Hair covers', icon: ICONS.hair, tint: '#E6FAF5', ink: '#047857', value: pct1(d.now.gear.hair), delta: <DeltaChip now={d.now.gear.hair} before={d.before.gear.hair} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.hair), color: '#00A884' },
    { key: 'problems', label: 'Problems', icon: ICONS.problems, tint: '#FEF3F2', ink: '#B42318', value: d.now.problems.toLocaleString(), delta: <DeltaChip now={d.now.problems} before={d.before.problems} />, spark: d.series.map((x) => x.problems), color: '#F04438', to: '/problems' },
    { key: 'alerts', label: 'Open alerts', icon: ICONS.bell, tint: '#F4F3FF', ink: '#5925DC', value: openAlerts.length, note: `${review.length} waiting for review`, spark: d.series.map((x) => x.problems), color: '#7A5AF8', onClick: () => setTab('alerts') },
  ]

  const metricDef = metric === 'overall' ? { name: 'Overall', color: '#12B76A' } : { ...GEAR.find((g) => g.id === metric), color: { glove: '#2E7DE0', mask: '#F47230', hair: '#00A884' }[metric] }
  const series = d.series.map((x) => ({ ...x, v: metric === 'overall' ? x.overall : x[metric] }))
  const avg = series.reduce((s, x) => s + x.v, 0) / Math.max(1, series.length)
  const typeParts = PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, value: d.now.byType[t], color: LABELS[t].color })).sort((a, b) => b.value - a.value)
  const typeTotal = typeParts.reduce((s, x) => s + x.value, 0) || 1
  const ranked = [...d.perUnit].sort((a, b) => b.s.overall - a.s.overall)
  const unitWord = branchObj ? 'camera' : 'branch'

  return (
    <div className="ovw">
      <header className="ov-top">
        <div>
          <h1>Overview</h1>
          <p className="ov-crumbs">{cityObj ? cityObj.name : 'All cities'}{branchObj ? ` › ${branchObj.name}` : ''}{camera !== 'all' ? ` › ${camera}` : ''} · {p.label}</p>
        </div>
        <div className="ov-filters" role="group" aria-label="Filters">
          <label className="ov-sel"><span>City</span>
            <select value={city} onChange={(e) => pickCity(e.target.value)}>
              <option value="all">All cities</option>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="ov-sel"><span>Branch</span>
            <select value={branch} onChange={(e) => pickBranch(e.target.value)} disabled={!cityObj}>
              <option value="all">{cityObj ? 'All branches' : 'Select city'}</option>
              {cityObj && cityObj.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="ov-sel"><span>Camera</span>
            <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj}>
              <option value="all">{branchObj ? 'All cameras' : 'Select branch'}</option>
              {branchObj && cameraNames(branchObj).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="ov-seg">
            {PERIODS.map((x) => <button key={x.id} className={period === x.id ? 'on' : ''} aria-pressed={period === x.id} onClick={() => setPeriod(x.id)}>{x.label}</button>)}
          </div>
        </div>
      </header>

      <section className="kpi-grid" aria-label="Key numbers">
        {cards.map((c) => {
          const body = (
            <>
              <div className="kpi-top">
                <span className="kpi-icon" style={{ background: c.tint, color: c.ink }}><Ico d={c.icon} /></span>
                <span className="kpi-label">{c.label}</span>
                {c.delta}
              </div>
              <div className="kpi-value">{c.value}</div>
              <div className="kpi-note">{c.note || VS[period]}</div>
              <AreaSpark values={c.spark} color={c.color} />
            </>
          )
          if (c.to) return <Link key={c.key} to={c.to} className="kpi-card link">{body}</Link>
          if (c.onClick) return <button key={c.key} className="kpi-card link" onClick={c.onClick}>{body}</button>
          return <div key={c.key} className="kpi-card">{body}</div>
        })}
      </section>

      <div className="ov-row r-2-1">
        <section className="ov-card">
          <div className="ov-card-head">
            <div><h2>Compliance trend</h2><p>Average {avg.toFixed(1)}% · target {TARGET}%</p></div>
            <div className="ov-tabs">
              {[['overall', 'Overall'], ...GEAR.map((g) => [g.id, g.name])].map(([k, l]) => <button key={k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{l}</button>)}
            </div>
          </div>
          <TrendChart data={series} valueKey="v" color={metricDef.color} label={metricDef.name} target={TARGET} />
        </section>

        <section className="ov-card">
          <div className="ov-card-head"><div><h2>Problems by type</h2><p>{p.label}</p></div></div>
          <div className="type-wrap">
            <Donut parts={typeParts} centerLabel="problems" />
            <ul className="type-list">
              {typeParts.map((t) => (
                <li key={t.key}>
                  <Link to={`/problems?type=${t.key}`}>
                    <i style={{ background: t.color }} /><span>{t.name}</span>
                    <b>{t.value.toLocaleString()}</b><em>{Math.round((t.value / typeTotal) * 100)}%</em>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="ov-row r-1-1">
        <section className="ov-card">
          <div className="ov-card-head"><div><h2>Problems by {unitWord}</h2><p>{branchObj ? branchObj.name : cityObj ? cityObj.name : 'All cities'} · click a column to filter</p></div></div>
          <StackedColumns
            groups={d.perUnit.map((u) => ({ key: u.key, name: u.name, sub: u.sub, values: u.s.byType }))}
            keys={PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, color: LABELS[t].color }))}
            onPick={pickUnit} selected={branchObj ? (camera !== 'all' ? camera : null) : null}
          />
          <div className="ov-legend">{PROBLEM_TYPES.map((t) => <span key={t}><i style={{ background: LABELS[t].color }} />{LABELS[t].name}</span>)}</div>
        </section>

        <section className="ov-card">
          <div className="ov-card-head"><div><h2>Compliance by {unitWord}</h2><p>Ranked · target {TARGET}%</p></div></div>
          <div className="rank">
            {ranked.map((u, i) => {
              const v = u.s.overall
              const c = v >= TARGET ? '#12B76A' : v >= 92 ? '#F79009' : '#F04438'
              const on = branchObj ? camera === u.key : branch === u.key
              return (
                <button key={u.key} className={'rank-row' + (on ? ' on' : '')} onClick={() => pickUnit(u.key)}>
                  <span className="rank-n">{i + 1}</span>
                  <span className="rank-name">{u.name}<em>{u.sub}</em></span>
                  <span className="rank-bar"><span style={{ width: `${Math.max(0, (v - 80) / 20) * 100}%`, background: c }} /><i style={{ left: `${((TARGET - 80) / 20) * 100}%` }} /></span>
                  <span className="rank-val">{pct1(v)}</span>
                  <DeltaChip now={v} before={u.b.overall} goodWhenUp />
                </button>
              )
            })}
          </div>
          <div className="ov-legend"><span><i style={{ background: '#12B76A' }} />On target</span><span><i style={{ background: '#F79009' }} />Close</span><span><i style={{ background: '#F04438' }} />Below 92%</span><span><i className="tick" />Target {TARGET}%</span></div>
        </section>
      </div>

      <section className="ov-card">
        <div className="ov-card-head">
          <div><h2>Needs your attention</h2><p>Open alerts and boxes the AI was unsure of</p></div>
          <div className="ov-tabs">
            <button className={tab === 'alerts' ? 'on' : ''} onClick={() => setTab('alerts')}>Alerts <b>{openAlerts.length}</b></button>
            <button className={tab === 'review' ? 'on' : ''} onClick={() => setTab('review')}>Review <b>{review.length}</b></button>
          </div>
        </div>
        {tab === 'alerts' ? (
          <div className="att-list">
            {openAlerts.slice(0, 8).map((a) => {
              const b = BRANCHES.find((x) => x.id === a.branch)
              return (
                <div key={a.id} className="att-row">
                  <span className="att-ic" style={{ background: LABELS[a.type].bg, color: LABELS[a.type].text }}><Ico d={ICONS.problems} size={16} /></span>
                  <div className="att-main"><strong>{LABELS[a.type].name}</strong><span>{a.person} · {b.name}, {b.cityName} · {a.camera}</span></div>
                  <span className="att-time">{agoText(a.minutesAgo)}</span>
                  <Link className="btn sm" to={`/videos/${a.videoId}?t=${a.at}`}>Watch</Link>
                  <button className="btn sm" onClick={() => { setAlerts((l) => l.map((x) => (x.id === a.id ? { ...x, acked: true } : x))); toast('Marked as handled') }}>Resolve</button>
                </div>
              )
            })}
            {openAlerts.length === 0 && <p className="att-empty">No open alerts for this selection.</p>}
          </div>
        ) : (
          <div className="att-list">
            {review.map((r) => (
              <div key={r.id} className="att-row">
                <span className="att-ic" style={{ background: '#F4F3FF', color: '#5925DC' }}><Ico d="M4 4h16v16H4zM9 9h6v6H9z" size={16} /></span>
                <div className="att-main"><strong>{r.guess}</strong><span>{r.who} · {r.conf}% sure · {fmt(r.at)}</span></div>
                <span className="att-time">Unsure</span>
                <button className="btn sm" onClick={() => { answerReview(r.id); toast('Saved: correct') }}><Ico d={ICONS.check} size={14} w={2.4} />Correct</button>
                <button className="btn sm" onClick={() => { answerReview(r.id); toast('Saved: wrong box') }}><Ico d={ICONS.x} size={14} w={2.4} />Wrong</button>
              </div>
            ))}
            {review.length === 0 && <p className="att-empty">All caught up.</p>}
          </div>
        )}
      </section>
    </div>
  )
}
