import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { CITIES, BRANCHES, PERIODS, GEAR, cameraNames, filterRows, summarize, trend, byHourOfDay, SEED_ALERTS } from '../data/analytics.js'
import { Icon, TypeChip } from '../components/ui.jsx'
import { LineChart, ColumnChart, BarList, Sparkline } from '../components/charts.jsx'
import LiveCam from '../components/LiveCam.jsx'

const pct1 = (v) => v.toFixed(1) + '%'
const tone = (v) => (v >= 93 ? '#0B6B55' : v >= 91 ? '#D97706' : '#DC2626')

function Delta({ now, before, goodWhenUp, unit = '' }) {
  const d = now - before
  if (Math.abs(d) < 0.05) return <span className="delta flat">0{unit}</span>
  const good = goodWhenUp ? d > 0 : d < 0
  const val = Number.isInteger(now) ? Math.round(Math.abs(d)).toLocaleString() : Math.abs(d).toFixed(1)
  return <span className={'delta ' + (good ? 'good' : 'bad')}>{d > 0 ? '▲' : '▼'} {val}{unit}</span>
}

const agoText = (m) => (m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`)

export default function Overview() {
  const { review, answerReview, toast } = useStore()
  const nav = useNavigate()
  const [period, setPeriod] = useState('7d')
  const [city, setCity] = useState('all')
  const [branch, setBranch] = useState('all')
  const [camera, setCamera] = useState('all')
  const [alerts, setAlerts] = useState(SEED_ALERTS)
  const [paused, setPaused] = useState(false)

  const p = PERIODS.find((x) => x.id === period)
  const cityObj = CITIES.find((c) => c.id === city)
  const branchObj = BRANCHES.find((b) => b.id === branch)

  const liveBranch = branchObj || (cityObj ? BRANCHES.find((b) => b.city === city) : BRANCHES[0])
  const liveCamera = camera !== 'all' ? camera : 'Camera 1'
  const liveLabel = `${liveBranch.cityName} · ${liveBranch.name} · ${liveCamera}`

  const d = useMemo(() => {
    const f = { city, branch, camera }
    const rows = filterRows(f, p.days)
    const now = summarize(rows)
    const before = summarize(filterRows(f, p.prev))
    const series = trend(f, period)
    const hours = byHourOfDay(rows, period)
    const perBranch = BRANCHES.filter((b) => city === 'all' || b.city === city).map((b) => ({ b, s: summarize(filterRows({ city: b.city, branch: b.id, camera: 'all' }, p.days)) }))
    const bo = BRANCHES.find((b) => b.id === branch)
    const perCamera = bo ? cameraNames(bo).map((c) => ({ c, s: summarize(filterRows({ city: bo.city, branch: bo.id, camera: c }, p.days)) })) : null
    return { now, before, series, hours, perBranch, perCamera }
  }, [city, branch, camera, period, p])

  const onLive = useCallback((e) => {
    setAlerts((list) => [{ id: 'live' + Date.now(), city: liveBranch.city, branch: liveBranch.id, camera: liveCamera, type: e.type, person: e.person, conf: e.conf, minutesAgo: 0, videoId: 'v1', at: 9, live: true }, ...list].slice(0, 60))
  }, [liveBranch, liveCamera])

  const inScope = (a) => (city === 'all' || a.city === city) && (branch === 'all' || a.branch === branch) && (camera === 'all' || a.camera === camera)
  const shown = alerts.filter(inScope).slice(0, 12)
  const open = alerts.filter((a) => inScope(a) && !a.acked).length

  const pickCity = (v) => { setCity(v); setBranch('all'); setCamera('all') }
  const pickBranch = (v) => { setBranch(v); setCamera('all'); if (v !== 'all') setCity(BRANCHES.find((b) => b.id === v).city) }

  const kpis = [
    { label: 'Compliance', value: pct1(d.now.overall), delta: <Delta now={d.now.overall} before={d.before.overall} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x.overall), color: tone(d.now.overall) },
    ...GEAR.map((g) => ({ label: g.name, value: pct1(d.now.gear[g.id]), delta: <Delta now={d.now.gear[g.id]} before={d.before.gear[g.id]} goodWhenUp unit=" pts" />, spark: d.series.map((x) => x[g.id]), color: g.color })),
    { label: 'Problems', value: d.now.problems.toLocaleString(), delta: <Delta now={d.now.problems} before={d.before.problems} />, spark: d.series.map((x) => x.problems), color: '#EA580C', to: '/problems' },
    { label: 'Open alerts', value: open, sub: `${review.length} to review`, color: '#5B3FC4', to: '/review' },
  ]

  const typeRows = PROBLEM_TYPES.map((t) => ({ key: t, name: LABELS[t].name, value: d.now.byType[t], color: LABELS[t].color })).sort((a, b) => b.value - a.value)
  const branchRows = [...d.perBranch].sort((a, b) => b.s.problems - a.s.problems)
  const maxBranch = Math.max(1, ...branchRows.map((x) => x.s.problems))

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <h1>Overview</h1>
          <p className="crumbs">{cityObj ? cityObj.name : 'All cities'}{branchObj ? ` / ${branchObj.name}` : ''}{camera !== 'all' ? ` / ${camera}` : ''}</p>
        </div>
        <div className="toolbar" role="group" aria-label="Filters">
          <label className="sel"><span>City</span>
            <select value={city} onChange={(e) => pickCity(e.target.value)}>
              <option value="all">All cities</option>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="sel"><span>Branch</span>
            <select value={branch} onChange={(e) => pickBranch(e.target.value)} disabled={!cityObj}>
              <option value="all">{cityObj ? 'All branches' : 'Pick a city'}</option>
              {cityObj && cityObj.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="sel"><span>Camera</span>
            <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj}>
              <option value="all">{branchObj ? 'All cameras' : 'Pick a branch'}</option>
              {branchObj && cameraNames(branchObj).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="seg small">
            {PERIODS.map((x) => <button key={x.id} className={period === x.id ? 'on' : ''} aria-pressed={period === x.id} onClick={() => setPeriod(x.id)}>{x.label}</button>)}
          </div>
        </div>
      </header>

      <section className="kpi-strip" aria-label="Key numbers">
        {kpis.map((k) => {
          const inner = (
            <>
              <span className="k-label"><i style={{ background: k.color }} />{k.label}</span>
              <span className="k-num">{k.value}</span>
              <span className="k-foot">{k.delta || <span className="k-sub">{k.sub}</span>}{k.spark && <Sparkline values={k.spark} color={k.color} />}</span>
            </>
          )
          return k.to ? <Link key={k.label} to={k.to} className="kpi-cell link">{inner}</Link> : <div key={k.label} className="kpi-cell">{inner}</div>
        })}
      </section>

      <div className="grid-2-1">
        <section className="panel live-panel">
          <div className="panel-head">
            <h2><span className="live-dot" />Live camera</h2>
            <span className="muted t13 grow">{liveLabel}</span>
            <button className="btn sm" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>{paused ? 'Resume' : 'Pause'}</button>
          </div>
          <LiveCam cameraLabel={liveLabel} onEvent={onLive} paused={paused} />
        </section>

        <section className="panel alerts-card">
          <div className="panel-head"><h2>Latest alerts</h2><span className="count red">{open} open</span></div>
          <div className="alerts">
            {shown.map((a) => {
              const b = BRANCHES.find((x) => x.id === a.branch)
              return (
                <div key={a.id} className={'alert' + (a.live ? ' fresh' : '') + (a.acked ? ' done' : '')}>
                  <span className="alert-bar" style={{ background: LABELS[a.type].color }} />
                  <div className="alert-body">
                    <div className="between" style={{ alignItems: 'center' }}><TypeChip type={a.type} /><span className="t12 muted">{agoText(a.minutesAgo)}</span></div>
                    <span className="t13 muted">{a.person} · {b.name}, {b.cityName} · {a.camera}</span>
                    <div className="alert-actions">
                      <Link to={`/videos/${a.videoId}?t=${a.at}`} className="t13" style={{ fontWeight: 600 }}>Watch</Link>
                      {a.acked ? <span className="t13 muted">Handled</span> : <button className="link-btn t13" style={{ padding: 0 }} onClick={() => { setAlerts((l) => l.map((x) => (x.id === a.id ? { ...x, acked: true } : x))); toast('Marked as handled') }}>Mark handled</button>}
                    </div>
                  </div>
                </div>
              )
            })}
            {shown.length === 0 && <p className="t14 muted">No alerts.</p>}
          </div>
        </section>
      </div>

      <div className="grid-2-1">
        <section className="panel">
          <div className="panel-head"><h2>Compliance trend</h2><span className="muted t13">{p.days.length === 1 ? 'By hour' : 'By day'}</span></div>
          <LineChart data={d.series} series={GEAR.map((g) => ({ key: g.id, name: g.name, color: g.color }))} height={230} />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Problems by type</h2><span className="muted t13">{d.now.problems.toLocaleString()}</span></div>
          <BarList rows={typeRows} onPick={(t) => nav('/problems?type=' + t)} format={(v) => v.toLocaleString()} />
        </section>
      </div>

      <div className="grid-1-1">
        <section className="panel">
          <div className="panel-head"><h2>Problems by branch</h2><span className="muted t13">{cityObj ? cityObj.name : 'All cities'}</span></div>
          <div className="branch-list">
            {branchRows.map(({ b, s }) => (
              <button key={b.id} className={'branch-line' + (branch === b.id ? ' on' : '')} onClick={() => pickBranch(branch === b.id ? 'all' : b.id)}>
                <span className="bl-name">{b.name}<em>{b.cityName}</em></span>
                <span className="bl-track"><span className="stack" style={{ width: (s.problems / maxBranch) * 100 + '%' }}>{PROBLEM_TYPES.map((t) => s.byType[t] > 0 && <span key={t} title={`${LABELS[t].name}: ${s.byType[t]}`} style={{ flex: s.byType[t], background: LABELS[t].color }} />)}</span></span>
                <span className="bl-val">{s.problems.toLocaleString()}</span>
              </button>
            ))}
          </div>
          <div className="legend-row">{PROBLEM_TYPES.map((t) => <span key={t}><i style={{ background: LABELS[t].color }} />{LABELS[t].name}</span>)}</div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>{branchObj ? `Cameras · ${branchObj.name}` : 'Compliance by branch'}</h2><span className="muted t13">Click to filter</span></div>
          {branchObj ? (
            <BarList rows={d.perCamera.map(({ c, s }) => ({ key: c, name: c, value: s.overall, color: tone(s.overall) }))} max={100} format={pct1} selected={camera} onPick={(c) => setCamera(camera === c ? 'all' : c)} />
          ) : (
            <BarList rows={[...d.perBranch].sort((a, b) => b.s.overall - a.s.overall).map(({ b, s }) => ({ key: b.id, name: b.name, sub: b.cityName, value: s.overall, color: tone(s.overall) }))} max={100} format={pct1} onPick={pickBranch} />
          )}
          <div className="legend-row"><span><i style={{ background: '#0B6B55' }} />93%+</span><span><i style={{ background: '#D97706' }} />91–93%</span><span><i style={{ background: '#DC2626' }} />Below 91%</span></div>
        </section>
      </div>

      <div className="grid-2-1">
        <section className="panel">
          <div className="panel-head"><h2>Problems by hour</h2><span className="muted t13">Rush hours darker</span></div>
          <ColumnChart data={d.hours} valueKey="problems" labelKey="label" color="#EA580C" height={190} format={(v) => `${v} problems`} highlight={(h) => (h.hour >= 12 && h.hour <= 14) || (h.hour >= 19 && h.hour <= 21)} />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Needs your review</h2><span className="count purple">{review.length}</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {review.slice(0, 3).map((r) => (
              <div key={r.id} className="review-mini">
                <div className="thumb" style={{ width: 52, height: 36 }}><span style={{ width: 18, height: 14, border: '2px solid #8B5CF6', borderRadius: 3 }} /></div>
                <div style={{ flex: 1, minWidth: 0 }}><div className="t14" style={{ fontWeight: 600 }}>{r.guess}</div><div className="t12 muted">{r.who} · {r.conf}% sure · {fmt(r.at)}</div></div>
                <button className="icon-btn sq-btn ok" aria-label="Model was right" onClick={() => { answerReview(r.id); toast('Saved: correct') }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></button>
                <button className="icon-btn sq-btn no" aria-label="Wrong box" onClick={() => { answerReview(r.id); toast('Saved: wrong box') }}><Icon name="x" size={16} /></button>
              </div>
            ))}
            {review.length === 0 && <p className="t14 muted">All caught up.</p>}
          </div>
          <Link to="/review" className="t13" style={{ fontWeight: 600 }}>Open review queue</Link>
        </section>
      </div>
    </div>
  )
}
