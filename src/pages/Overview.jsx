import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { CITIES, BRANCHES, PERIODS, cameraNames, filterRows, summarize, trend, SEED_ALERTS } from '../data/analytics.js'
import { AreaSpark, TrendChart, Donut, StackedColumns } from '../components/dashCharts.jsx'

// Calm palette: slate, gold, sand, steel, clay.
const C = { slate: '#3E4C5E', gold: '#C9A45C', sand: '#E2D2B8', steel: '#93A3B5', clay: '#C49A8A', ink: '#2F3B4C' }
const TYPE_COLOR = { maskWrong: C.gold, noGlove: C.slate, noHairnet: C.clay, noMask: C.steel }
const GEAR3 = [
  { id: 'glove', name: 'Gloves', color: C.slate },
  { id: 'mask', name: 'Masks', color: C.gold },
  { id: 'hair', name: 'Hair covers', color: C.steel },
]

const ICONS = {
  compliance: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9c-4.6-.8-8-4.5-8-9V6zM8.5 12l2.5 2.5l4.5-5',
  glove: 'M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5V4a1.5 1.5 0 0 1 3 0v6M13 9.5V5a1.5 1.5 0 0 1 3 0v6.5M16 8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3.4 15a1.5 1.5 0 0 1 2.3-1.9L7 14.5',
  mask: 'M3 9c3-2 6-3 9-3s6 1 9 3v3c0 4-4 7-9 7s-9-3-9-7zM3 10H1.5M21 10h1.5M7 11h10M8 14.5h8',
  hair: 'M7 14a4 4 0 0 1-.6-7.96A5 5 0 0 1 16 5a4 4 0 0 1 1 7.87V14zM7 14v5h10v-5M7 17h10',
  problems: 'M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  trend: 'M3 17l6-6l4 4l8-8M15 7h6v6',
  donut: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  branch: 'M4 21V8l8-5l8 5v13M9 21v-6h6v6',
  bars: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  bolt: 'M13 2L4 14h7l-1 8l9-12h-7z',
  upload: 'M12 16V4M6 10l6-6l6 6M4 20h16',
  review: 'M9 11l3 3l8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  cam: 'M3 7h12v10H3zM15 10l6-3v10l-6-3',
  report: 'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6',
  cal: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
  chev: 'M9 6l6 6l-6 6',
}
const Ico = ({ d, size = 18, w = 1.7 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

const pct1 = (v) => v.toFixed(1) + '%'
const TARGET = 95
const VS = { today: 'vs yesterday', yesterday: 'vs day before', '7d': 'vs last 7 days', month: 'vs last month' }
const agoText = (m) => (m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`)

function Change({ now, before, goodWhenUp, unit = '' }) {
  const d = now - before
  const good = goodWhenUp ? d >= 0 : d <= 0
  const isPct = !Number.isInteger(now)
  const val = isPct ? Math.abs(d).toFixed(1) + unit : Math.round((Math.abs(d) / Math.max(1, before)) * 100) + '%'
  return <span className={'lux-change ' + (good ? 'up' : 'down')}>{d >= 0 ? '↑' : '↓'} {val}</span>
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
    { key: 'compliance', label: 'Compliance', icon: ICONS.compliance, value: pct1(d.now.overall), change: <Change now={d.now.overall} before={d.before.overall} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.overall), dark: true },
    { key: 'glove', label: 'Gloves', icon: ICONS.glove, value: pct1(d.now.gear.glove), change: <Change now={d.now.gear.glove} before={d.before.gear.glove} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.glove) },
    { key: 'mask', label: 'Masks', icon: ICONS.mask, value: pct1(d.now.gear.mask), change: <Change now={d.now.gear.mask} before={d.before.gear.mask} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.mask) },
    { key: 'hair', label: 'Hair covers', icon: ICONS.hair, value: pct1(d.now.gear.hair), change: <Change now={d.now.gear.hair} before={d.before.gear.hair} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.hair) },
    { key: 'problems', label: 'Problems', icon: ICONS.problems, value: d.now.problems.toLocaleString(), change: <Change now={d.now.problems} before={d.before.problems} />, spark: d.series.map((x) => x.problems), to: '/problems' },
    { key: 'alerts', label: 'Open alerts', icon: ICONS.bell, value: openAlerts.length, note: `${review.length} waiting for review`, spark: d.series.map((x) => x.problems), onClick: () => setTab('alerts') },
  ]

  const metricColor = { overall: C.slate, glove: C.slate, mask: C.gold, hair: C.steel }[metric]
  const series = d.series.map((x) => ({ ...x, v: metric === 'overall' ? x.overall : x[metric] }))
  const avg = series.reduce((s, x) => s + x.v, 0) / Math.max(1, series.length)
  const typeParts = PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, value: d.now.byType[t], color: TYPE_COLOR[t] })).sort((a, b) => b.value - a.value)
  const typeTotal = typeParts.reduce((s, x) => s + x.value, 0) || 1
  const ranked = [...d.perUnit].sort((a, b) => b.s.overall - a.s.overall)
  const unitWord = branchObj ? 'Camera' : 'Branch'
  const scope = `${cityObj ? cityObj.name : 'All cities'}${branchObj ? ' · ' + branchObj.name : ''}${camera !== 'all' ? ' · ' + camera : ''}`

  return (
    <div className="lux">
      <header className="lux-head">
        <div className="lux-brand">
          <span className="lux-mark"><Ico d={ICONS.compliance} size={24} w={1.6} /></span>
          <div>
            <h1>Kitchen Hygiene Overview</h1>
            <p className="lux-tag">Clean hands <i>•</i> Safe food <i>•</i> Happy guests</p>
          </div>
        </div>
        <div className="lux-filters" role="group" aria-label="Filters">
          <label className="lux-sel"><span>City</span>
            <select value={city} onChange={(e) => pickCity(e.target.value)}>
              <option value="all">All cities</option>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="lux-sel"><span>Branch</span>
            <select value={branch} onChange={(e) => pickBranch(e.target.value)} disabled={!cityObj}>
              <option value="all">{cityObj ? 'All branches' : 'Select city'}</option>
              {cityObj && cityObj.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="lux-sel"><span>Camera</span>
            <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj}>
              <option value="all">{branchObj ? 'All cameras' : 'Select branch'}</option>
              {branchObj && cameraNames(branchObj).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="lux-sel date"><Ico d={ICONS.cal} size={16} />
            <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
              {PERIODS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
        </div>
      </header>

      <section className="lux-kpis" aria-label="Key numbers">
        {cards.map((c) => {
          const body = (
            <>
              <span className="lux-kpi-icon"><Ico d={c.icon} size={22} w={1.6} /></span>
              <span className="lux-kpi-label">{c.label}</span>
              <span className="lux-kpi-value">{c.value}</span>
              <span className="lux-kpi-foot">{c.change}<em>{c.note || VS[period]}</em></span>
              <AreaSpark values={c.spark} color={c.dark ? '#E2D2B8' : C.gold} height={34} />
            </>
          )
          const cls = 'lux-kpi' + (c.dark ? ' dark' : '')
          if (c.to) return <Link key={c.key} to={c.to} className={cls + ' link'}>{body}</Link>
          if (c.onClick) return <button key={c.key} className={cls + ' link'} onClick={c.onClick}>{body}</button>
          return <div key={c.key} className={cls}>{body}</div>
        })}
      </section>

      <div className="lux-row r-2-1">
        <section className="lux-card">
          <div className="lux-card-head">
            <h2><Ico d={ICONS.trend} size={18} />Compliance trend</h2>
            <div className="lux-pills">
              {[['overall', 'Overall'], ...GEAR3.map((g) => [g.id, g.name])].map(([k, l]) => <button key={k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{l}</button>)}
            </div>
          </div>
          <p className="lux-sub">Average {avg.toFixed(1)}% · target {TARGET}% · {scope}</p>
          <TrendChart data={series} valueKey="v" color={metricColor} label="Compliance" target={TARGET} height={250} />
        </section>

        <section className="lux-card">
          <div className="lux-card-head"><h2><Ico d={ICONS.donut} size={18} />Problems by type</h2></div>
          <div className="lux-donut">
            <Donut parts={typeParts} centerLabel="Total problems" size={176} thickness={26} />
            <ul>
              {typeParts.map((t) => (
                <li key={t.key}><Link to={`/problems?type=${t.key}`}><i style={{ background: t.color }} /><span>{t.name}</span><b>{t.value.toLocaleString()}</b><em>{Math.round((t.value / typeTotal) * 100)}%</em></Link></li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="lux-card">
        <div className="lux-card-head">
          <h2><Ico d={ICONS.list} size={18} />Needs your attention</h2>
          <div className="lux-pills">
            <button className={tab === 'alerts' ? 'on' : ''} onClick={() => setTab('alerts')}>Alerts · {openAlerts.length}</button>
            <button className={tab === 'review' ? 'on' : ''} onClick={() => setTab('review')}>Review · {review.length}</button>
          </div>
        </div>
        <div className="lux-table-wrap">
          {tab === 'alerts' ? (
            <table className="lux-table">
              <thead><tr><th style={{ width: '14%' }}>When</th><th style={{ width: '22%' }}>Problem</th><th style={{ width: '24%' }}>Branch</th><th style={{ width: '12%' }}>Camera</th><th style={{ width: '8%' }}>Person</th><th style={{ width: '20%' }}></th></tr></thead>
              <tbody>
                {openAlerts.slice(0, 6).map((a) => {
                  const b = BRANCHES.find((x) => x.id === a.branch)
                  return (
                    <tr key={a.id}>
                      <td><span className="lux-dot" style={{ background: TYPE_COLOR[a.type] }} />{agoText(a.minutesAgo)}</td>
                      <td><span className={'lux-pill t-' + a.type}>{LABELS[a.type].name}</span></td>
                      <td>{b.name}<span className="lux-muted"> · {b.cityName}</span></td>
                      <td>{a.camera}</td>
                      <td>{a.person}</td>
                      <td className="lux-actions">
                        <Link to={`/videos/${a.videoId}?t=${a.at}`}>Watch</Link>
                        <button onClick={() => { setAlerts((l) => l.map((x) => (x.id === a.id ? { ...x, acked: true } : x))); toast('Marked as resolved') }}>Resolve</button>
                      </td>
                    </tr>
                  )
                })}
                {openAlerts.length === 0 && <tr><td colSpan={6} className="lux-muted" style={{ textAlign: 'center', padding: 24 }}>No open alerts for this selection.</td></tr>}
              </tbody>
            </table>
          ) : (
            <table className="lux-table">
              <thead><tr><th style={{ width: '30%' }}>AI was unsure of</th><th style={{ width: '14%' }}>Sure</th><th style={{ width: '14%' }}>Person</th><th style={{ width: '14%' }}>Moment</th><th style={{ width: '28%' }}></th></tr></thead>
              <tbody>
                {review.map((r) => (
                  <tr key={r.id}>
                    <td><span className="lux-pill t-unsure">{r.guess}</span></td>
                    <td>{r.conf}%</td><td>{r.who}</td><td>{fmt(r.at)}</td>
                    <td className="lux-actions">
                      <button onClick={() => { answerReview(r.id); toast('Saved: correct') }}>Correct</button>
                      <button onClick={() => { answerReview(r.id); toast('Saved: wrong box') }}>Wrong</button>
                    </td>
                  </tr>
                ))}
                {review.length === 0 && <tr><td colSpan={5} className="lux-muted" style={{ textAlign: 'center', padding: 24 }}>All caught up.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <div className="lux-row r-3">
        <section className="lux-card">
          <div className="lux-card-head"><h2><Ico d={ICONS.bars} size={18} />Problems by {unitWord.toLowerCase()}</h2></div>
          <StackedColumns
            groups={d.perUnit.map((u) => ({ key: u.key, name: u.name, sub: branchObj ? '' : u.sub, values: u.s.byType }))}
            keys={PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, color: TYPE_COLOR[t] }))}
            onPick={pickUnit} selected={branchObj ? (camera !== 'all' ? camera : null) : null} height={250}
          />
          <div className="lux-legend">{PROBLEM_TYPES.map((t) => <span key={t}><i style={{ background: TYPE_COLOR[t] }} />{LABELS[t].name}</span>)}</div>
        </section>

        <section className="lux-card">
          <div className="lux-card-head"><h2><Ico d={ICONS.branch} size={18} />Compliance by {unitWord.toLowerCase()}</h2></div>
          <div className="lux-rank">
            {ranked.map((u) => {
              const v = u.s.overall
              const on = branchObj ? camera === u.key : branch === u.key
              const color = v >= TARGET ? C.slate : v >= 92 ? C.gold : C.clay
              return (
                <button key={u.key} className={'lux-rank-row' + (on ? ' on' : '')} onClick={() => pickUnit(u.key)}>
                  <span className="lux-rank-name">{u.name}<em>{u.sub}</em></span>
                  <span className="lux-rank-bar"><span style={{ width: `${Math.max(0, (v - 80) / 20) * 100}%`, background: color }} /><i style={{ left: `${((TARGET - 80) / 20) * 100}%` }} /></span>
                  <span className="lux-rank-val">{pct1(v)}</span>
                </button>
              )
            })}
          </div>
          <div className="lux-legend"><span><i style={{ background: C.slate }} />On target</span><span><i style={{ background: C.gold }} />Close</span><span><i style={{ background: C.clay }} />Below 92%</span><span><i className="tick" />Target {TARGET}%</span></div>
        </section>

        <section className="lux-card">
          <div className="lux-card-head"><h2><Ico d={ICONS.bolt} size={18} />Quick actions</h2></div>
          <div className="lux-quick">
            <Link to="/videos/upload"><Ico d={ICONS.upload} />Upload video<Ico d={ICONS.chev} size={16} /></Link>
            <Link to="/review"><Ico d={ICONS.review} />Open review queue<Ico d={ICONS.chev} size={16} /></Link>
            <Link to="/problems"><Ico d={ICONS.report} />View all problems<Ico d={ICONS.chev} size={16} /></Link>
            <Link to="/admin"><Ico d={ICONS.cam} />Manage cameras<Ico d={ICONS.chev} size={16} /></Link>
          </div>
          <div className="lux-quote">
            <p>Clean kitchens<br />build loyal guests</p>
          </div>
        </section>
      </div>
    </div>
  )
}
