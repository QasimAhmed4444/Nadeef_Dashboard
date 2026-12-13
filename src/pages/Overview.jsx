import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { Icon, TypeChip, Thumb } from '../components/ui.jsx'

const RANGES = [['Today', 1], ['7 days', 7], ['30 days', 30]]

export default function Overview() {
  const { videos, problems, review, answerReview, toast, companies, companyId } = useStore()
  const nav = useNavigate()
  const [range, setRange] = useState(7)
  const [camera, setCamera] = useState('all')
  const company = companies.find((c) => c.id === companyId)

  const data = useMemo(() => {
    const vids = videos.filter((v) => v.daysAgo < range && (camera === 'all' || v.camera === camera))
    const ids = new Set(vids.map((v) => v.id))
    const probs = problems.filter((p) => ids.has(p.videoId) && p.status !== 'Dismissed')
    const ready = vids.filter((v) => v.status === 'ready')
    const footage = ready.length * 30 * 2
    const bad = probs.reduce((s, p) => s + (p.end - p.start), 0)
    const compliance = footage ? Math.max(0, Math.round(100 - (bad / footage) * 100)) : 100
    const byType = PROBLEM_TYPES.map((t) => [t, probs.filter((p) => p.type === t).length]).sort((a, b) => b[1] - a[1])
    const cams = ['Camera 01', 'Camera 02', 'Camera 03', 'Camera 04'].map((c) => {
      const cp = probs.filter((p) => videos.find((v) => v.id === p.videoId)?.camera === c)
      const top = PROBLEM_TYPES.map((t) => [t, cp.filter((p) => p.type === t).length]).sort((a, b) => b[1] - a[1])[0]
      return { c, n: cp.length, top: cp.length ? LABELS[top[0]].name.toLowerCase() : null }
    })
    return { vids, probs, ready, compliance, byType, cams, footage }
  }, [videos, problems, range, camera])

  if (companyId !== 'c1') {
    return (
      <>
        <h1>Overview</h1>
        <div className="card" style={{ alignItems: 'center', textAlign: 'center', padding: 48 }}>
          <h2>No videos yet for {company?.name}</h2>
          <p className="muted">Add a branch and a camera in Admin, then upload the first clip.</p>
          <div style={{ display: 'flex', gap: 8 }}><Link className="btn" to="/admin">Go to Admin</Link><Link className="btn primary" to="/videos/upload">Upload video</Link></div>
        </div>
      </>
    )
  }

  const max = Math.max(1, ...data.byType.map((x) => x[1]))
  const processing = videos.filter((v) => v.status === 'processing')
  const latest = [...data.probs].sort((a, b) => videos.find((v) => v.id === a.videoId).daysAgo - videos.find((v) => v.id === b.videoId).daysAgo).slice(0, 5)
  const recentReady = videos.filter((v) => v.status === 'ready').slice(0, 2)
  const rangeName = RANGES.find((r) => r[1] === range)[0].toLowerCase()

  return (
    <>
      <header className="page-head">
        <div><h1>Overview</h1><p className="sub">How {company.name} did {range === 1 ? 'today' : `in the last ${rangeName}`}. Sample data shown.</p></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div className="seg" role="group" aria-label="Date range">
            {RANGES.map(([l, v]) => <button key={v} className={range === v ? 'on' : ''} aria-pressed={range === v} onClick={() => setRange(v)}>{l}</button>)}
          </div>
          <label className="field">Camera
            <select value={camera} onChange={(e) => setCamera(e.target.value)}>
              <option value="all">All cameras</option>
              {['Camera 01', 'Camera 02', 'Camera 03', 'Camera 04'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <Link className="btn primary" to="/videos/upload"><Icon name="upload" />Upload video</Link>
        </div>
      </header>

      <section className="row" aria-label="Key numbers">
        <div className="card kpi"><span className="t13 muted">Compliance</span><span className="num">{data.compliance}%</span><div className="bar"><div style={{ width: data.compliance + '%' }} /></div><span className="t13" style={{ color: 'var(--green)', fontWeight: 500 }}>Share of footage with no problem</span></div>
        <Link to="/problems" className="card kpi" style={{ textDecoration: 'none', color: 'inherit' }}><span className="t13 muted">Problems found</span><span className="num" style={{ color: '#B4361A' }}>{data.probs.length}</span><span className="t13 muted">Each one held for most of 3 seconds</span><span className="t13" style={{ color: 'var(--green)', fontWeight: 600 }}>See all problems</span></Link>
        <Link to="/videos" className="card kpi" style={{ textDecoration: 'none', color: 'inherit' }}><span className="t13 muted">Videos checked</span><span className="num">{data.ready.length}</span><span className="t13 muted">{fmt(data.ready.length * 30)} of footage</span><span className="t13" style={{ color: 'var(--ink-2)', fontWeight: 500 }}>{processing.length} still processing</span></Link>
        <Link to="/review" className="card kpi" style={{ textDecoration: 'none', color: 'inherit' }}><span className="t13 muted">Waiting for your review</span><span className="num" style={{ color: 'var(--purple)' }}>{review.length}</span><span className="t13 muted">Boxes the model was unsure of</span><span className="t13" style={{ color: 'var(--green)', fontWeight: 600 }}>Review now</span></Link>
      </section>

      <div className="row">
        <section className="card grow2">
          <div className="between"><h2>Problems by type</h2><span className="t13 muted">{data.probs.length} in this period</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {data.byType.map(([t, n]) => (
              <button key={t} onClick={() => nav('/problems?type=' + t)} style={{ display: 'flex', alignItems: 'center', gap: 12, border: 0, background: 'transparent', padding: 0, color: 'inherit' }}>
                <span style={{ width: 150, flex: 'none', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}><span className="sq" style={{ width: 12, height: 12, borderColor: LABELS[t].color }} />{LABELS[t].name}</span>
                <span style={{ flex: 1, height: 22, background: '#F4F6F7', borderRadius: 6 }}><span style={{ display: 'block', width: (n / max) * 100 + '%', height: 22, background: LABELS[t].color, borderRadius: 6, transition: 'width .4s' }} /></span>
                <span style={{ width: 32, textAlign: 'right', fontWeight: 600, fontSize: 14 }}>{n}</span>
              </button>
            ))}
          </div>
          <p className="t13 muted" style={{ borderTop: '1px solid var(--line-2)', paddingTop: 14 }}>
            {data.probs.length ? `Most problems are "${LABELS[data.byType[0][0]].name.toLowerCase()}". Click a bar to see them.` : 'No problems in this period.'}
          </p>
        </section>

        <section className="card grow1">
          <h2>Processing now</h2>
          {processing.length === 0 && <p className="t14 muted">Nothing processing. Upload a clip to start.</p>}
          {processing.map((v) => (
            <div key={v.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="between t14"><span style={{ fontWeight: 500 }}>{v.camera} · {v.branch}</span><span className="muted">{v.progress}%</span></div>
              <div className="bar"><div style={{ width: v.progress + '%' }} /></div>
              <span className="t12 muted">About {Math.ceil(((100 - v.progress) / 4) * 1.5)} s left in this demo</span>
            </div>
          ))}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line-2)', paddingTop: 14 }}>
            <span className="t13 muted">Ready recently</span>
            {recentReady.map((v) => {
              const n = problems.filter((p) => p.videoId === v.id).length
              return (
                <Link key={v.id} to={'/videos/' + v.id} className="between t14" style={{ color: 'inherit', textDecoration: 'none', alignItems: 'center' }}>
                  <span className="ellipsis" style={{ maxWidth: 180 }}>{v.name}</span>
                  {n ? <span className="chip" style={{ color: '#B4361A', background: '#FDEEE8' }}>{n} problems</span> : <span className="chip" style={{ color: 'var(--green)', background: 'var(--green-soft)' }}>All clear</span>}
                </Link>
              )
            })}
          </div>
        </section>
      </div>

      <div className="row">
        <section className="card flush grow2" style={{ paddingTop: 20 }}>
          <div className="between" style={{ padding: '0 22px 14px' }}><h2>Latest problems</h2><Link to="/problems" className="t14" style={{ fontWeight: 600 }}>See all</Link></div>
          <div className="tbl-wrap">
            <table className="tbl" style={{ minWidth: 620 }}>
              <thead><tr><th style={{ width: '14%' }}>Moment</th><th style={{ width: '26%' }}>Problem</th><th style={{ width: '10%' }}>Person</th><th style={{ width: '30%' }}>Camera</th><th style={{ width: '20%' }}></th></tr></thead>
              <tbody>
                {latest.map((p) => {
                  const v = videos.find((x) => x.id === p.videoId)
                  return (
                    <tr key={p.id} className="clickable" onClick={() => nav(`/videos/${p.videoId}?t=${p.start}`)}>
                      <td><Thumb time={`${fmt(p.start)}–${fmt(p.end)}`} /></td>
                      <td><TypeChip type={p.type} /></td>
                      <td style={{ fontWeight: 600 }}>{p.person}</td>
                      <td>{v.camera} · {v.branch}<div className="t12 muted">{v.uploaded}</div></td>
                      <td className="right"><Link to={`/videos/${p.videoId}?t=${p.start}`} style={{ fontWeight: 600 }} onClick={(e) => e.stopPropagation()}>Watch</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card grow1" style={{ gap: 14 }}>
          <div className="between"><h2>Needs your review</h2><span className="chip" style={{ color: 'var(--purple)', background: 'var(--purple-soft)' }}>{review.length} waiting</span></div>
          <p className="t13 muted">Your answers train the next model.</p>
          {review.slice(0, 2).map((r) => (
            <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '1px solid #E5DDFB', borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div className="thumb" style={{ width: 64 }}><span style={{ width: 22, height: 18, border: '2px solid #8B5CF6', borderRadius: 3 }} /></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}><span className="t14" style={{ fontWeight: 600 }}>{r.guess} · {r.conf}% sure</span><span className="t12 muted">{r.who} · {videos.find((v) => v.id === r.videoId)?.camera} · {fmt(r.at)}</span></div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn sm" style={{ flex: 1 }} onClick={() => { answerReview(r.id); toast('Saved: the model was right') }}>Correct</button>
                <button className="btn sm" style={{ flex: 1 }} onClick={() => { answerReview(r.id); toast('Saved: marked as a wrong box') }}>Wrong box</button>
              </div>
            </div>
          ))}
          {review.length === 0 && <p className="t14 muted">All caught up.</p>}
          <Link to="/review" className="t14" style={{ fontWeight: 600 }}>Open review queue</Link>
        </section>
      </div>

      <div className="row">
        <section className="card grow2">
          <div className="between"><h2>Problems by camera</h2><span className="t13 muted">Click a camera to see its videos</span></div>
          <div className="row" style={{ gap: 12 }}>
            {data.cams.map(({ c, n, top }) => (
              <button key={c} onClick={() => setCamera(c)} style={{ flex: '1 1 150px', border: camera === c ? '2px solid var(--ink)' : '1px solid var(--line-2)', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, background: '#fff', textAlign: 'left' }}>
                <span className="t13 muted">{c} · Karak 1</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: n > 3 ? '#B4361A' : 'var(--green)' }}>{n}</span>
                <span className="t12 muted">{top ? 'Mostly ' + top : 'All clear'}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="card dark grow1" style={{ gap: 12 }}>
          <span className="t12" style={{ fontWeight: 600, color: '#7FD3BC', letterSpacing: '.04em', textTransform: 'uppercase' }}>Coming next</span>
          <h2 style={{ color: '#fff' }}>Live cameras and alerts</h2>
          <p className="t14" style={{ lineHeight: 1.5, color: '#B9C2C9' }}>Watch your kitchen cameras live, get a message within seconds when someone takes their gloves off, and set rules by zone, such as gloves at the prep table but not at the sink.</p>
          <button className="link-btn" style={{ color: '#7FD3BC', padding: 0, textAlign: 'left' }} onClick={() => toast('Thanks! We noted your interest.')}>Tell us what you need</button>
        </section>
      </div>
    </>
  )
}
