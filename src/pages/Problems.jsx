import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { TypeChip, Thumb } from '../components/ui.jsx'

const PER = 8

export default function Problems() {
  const { problems, videos, setProblemStatus, toast } = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') || 'all'
  const [days, setDays] = useState(7)
  const [camera, setCamera] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(0)

  const vid = (id) => videos.find((v) => v.id === id)
  const base = problems.filter((p) => {
    const v = vid(p.videoId)
    return v && v.daysAgo < days && (camera === 'all' || v.camera === camera) && (status === 'all' || p.status === status)
  })
  const list = base.filter((p) => type === 'all' || p.type === type)
  const pages = Math.max(1, Math.ceil(list.length / PER))
  const cur = Math.min(page, pages - 1)
  const shown = list.slice(cur * PER, cur * PER + PER)
  const setType = (t) => { setPage(0); setParams(t === 'all' ? {} : { type: t }) }

  const exportCsv = () => {
    const rows = [['video', 'camera', 'start', 'end', 'problem', 'person', 'sure', 'status'], ...list.map((p) => { const v = vid(p.videoId); return [v.name, v.camera, fmt(p.start), fmt(p.end), LABELS[p.type].name, p.person, p.conf + '%', p.status] })]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }))
    a.download = 'nadeef-problems.csv'; a.click()
    toast(`Exported ${list.length} problems`)
  }

  return (
    <>
      <header className="page-head">
        <div><h1>Problems</h1><p className="sub">Every problem from every video. One counts only when it lasts most of 3 seconds.</p></div>
        <button className="btn" onClick={exportCsv}>Export CSV</button>
      </header>

      <div role="group" aria-label="Problem type" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button className={'pill' + (type === 'all' ? ' on' : '')} aria-pressed={type === 'all'} onClick={() => setType('all')}>All <span style={{ opacity: 0.7 }}>{base.length}</span></button>
        {PROBLEM_TYPES.map((t) => (
          <button key={t} className={'pill' + (type === t ? ' on' : '')} aria-pressed={type === t} onClick={() => setType(t)}>
            <span className="dot" style={{ background: LABELS[t].color }} />{LABELS[t].name} <span style={{ opacity: 0.7 }}>{base.filter((p) => p.type === t).length}</span>
          </button>
        ))}
      </div>

      <div className="row" style={{ gap: 12 }}>
        <label className="field">Dates<select value={days} onChange={(e) => { setDays(Number(e.target.value)); setPage(0) }}><option value={1}>Today</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></label>
        <label className="field">Camera<select value={camera} onChange={(e) => { setCamera(e.target.value); setPage(0) }}><option value="all">All cameras</option>{['Camera 01', 'Camera 02', 'Camera 03', 'Camera 04'].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field">Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}><option value="all">Any status</option><option>New</option><option>Confirmed</option><option>Dismissed</option></select></label>
      </div>

      <section className="card flush">
        <div className="tbl-wrap">
          <table className="tbl" style={{ minWidth: 920 }}>
            <thead><tr><th style={{ width: '11%' }}>Moment</th><th style={{ width: '19%' }}>Problem</th><th style={{ width: '7%' }}>Person</th><th style={{ width: '27%' }}>Video</th><th style={{ width: '8%' }}>Held for</th><th style={{ width: '7%' }}>Sure</th><th style={{ width: '13%' }}>Status</th><th style={{ width: '8%' }}></th></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={8} className="muted" style={{ textAlign: 'center', padding: 32 }}>No problems match these filters.</td></tr>}
              {shown.map((p) => {
                const v = vid(p.videoId)
                return (
                  <tr key={p.id} className="clickable" onClick={() => nav(`/videos/${p.videoId}?t=${p.start}`)}>
                    <td><Thumb time={`${fmt(p.start)}–${fmt(p.end)}`} color={LABELS[p.type].color} /></td>
                    <td><TypeChip type={p.type} /></td>
                    <td style={{ fontWeight: 600 }}>{p.person}</td>
                    <td><div className="t13 ellipsis" style={{ maxWidth: 240 }} title={v.name}>{v.name}</div><div className="t12 muted">{v.camera} · {v.branch} · {v.uploaded}</div></td>
                    <td>{p.end - p.start} s</td>
                    <td>{p.conf}%</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select aria-label="Status" value={p.status} onChange={(e) => { setProblemStatus(p.id, e.target.value); toast('Marked ' + e.target.value.toLowerCase()) }}
                        style={{ border: '1px solid var(--line)', borderRadius: 999, padding: '4px 8px', fontSize: 12, fontWeight: 600, background: p.status === 'Confirmed' ? 'var(--red-soft)' : p.status === 'Dismissed' ? '#F4F6F7' : '#EEF1F3', color: p.status === 'Confirmed' ? 'var(--red)' : 'var(--ink)' }}>
                        <option>New</option><option>Confirmed</option><option>Dismissed</option>
                      </select>
                    </td>
                    <td className="right"><Link to={`/videos/${p.videoId}?t=${p.start}`} style={{ fontWeight: 600 }} onClick={(e) => e.stopPropagation()}>Watch</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="between t13 muted" style={{ padding: '12px 16px', borderTop: '1px solid var(--line-2)', alignItems: 'center' }}>
          <span>Showing {list.length ? cur * PER + 1 : 0}–{Math.min(list.length, cur * PER + PER)} of {list.length}</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Page {cur + 1} of {pages}</span>
            <button className="btn sm" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</button>
            <button className="btn sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</button>
          </div>
        </div>
      </section>
    </>
  )
}
