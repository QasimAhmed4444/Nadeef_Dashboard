import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Live from './Live.jsx'
import { useStore } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { Icon, Modal } from '../components/ui.jsx'

export function Recordings() {
  const { videos, problems, deleteVideo, retryVideo, toast } = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [camera, setCamera] = useState('all')
  const [tab, setTab] = useState('all')
  const [confirm, setConfirm] = useState(null)

  const base = videos.filter((v) => v.name.toLowerCase().includes(q.toLowerCase()) && (camera === 'all' || v.camera === camera))
  const count = (s) => base.filter((v) => s === 'all' || v.status === s).length
  const list = base.filter((v) => tab === 'all' || v.status === tab)

  return (
    <>

      <div className="row" style={{ gap: 12 }}>
        <label className="field" style={{ flex: '1 1 260px' }}>
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search by file name" aria-label="Search videos" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="field">Branch<select><option>All branches</option><option>Taiba Center</option></select></label>
        <label className="field">Camera
          <select value={camera} onChange={(e) => setCamera(e.target.value)}>
            <option value="all">All cameras</option>
            {['Camera 1', 'Camera 2', 'Camera 3', 'Camera 4'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      <div className="tabs" role="tablist" aria-label="Status">
        {[['all', 'All'], ['ready', 'Ready'], ['processing', 'Processing'], ['failed', 'Failed']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} <span className="muted">{count(k)}</span></button>
        ))}
      </div>

      <section className="card flush">
        <div className="tbl-wrap">
          <table className="tbl" style={{ minWidth: 860 }}>
            <thead><tr><th style={{ width: '34%' }}>Video</th><th style={{ width: '16%' }}>Uploaded</th><th style={{ width: '8%' }}>Length</th><th style={{ width: '20%' }}>Problems</th><th style={{ width: '12%' }}>Status</th><th style={{ width: '10%' }}></th></tr></thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 32 }}>No videos match.</td></tr>}
              {list.map((v) => {
                const ps = problems.filter((p) => p.videoId === v.id && p.status !== 'Dismissed')
                const ready = v.status === 'ready'
                return (
                  <tr key={v.id} className={ready ? 'clickable' : ''} onClick={() => ready && nav('/videos/' + v.id)}>
                    <td>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div className="thumb" style={{ background: v.status === 'failed' ? '#FDECEC' : v.status === 'processing' ? '#E3E8EB' : '#15181C' }}>{ready && <Icon name="play" size={16} />}</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                          <span className="ellipsis" style={{ fontWeight: 600, maxWidth: 300 }} title={v.name}>{v.name}</span>
                          <span className="t13 muted">{v.camera} · {v.branch}</span>
                        </div>
                      </div>
                    </td>
                    <td>{v.uploaded}<div className="t13 muted">2 frames a second</div></td>
                    <td>{v.length}</td>
                    <td>
                      {v.status === 'processing' && <span className="muted">Counting…</span>}
                      {v.status === 'failed' && <span className="t13" style={{ color: 'var(--red)' }}>The file could not be read</span>}
                      {ready && (ps.length === 0
                        ? <span className="chip" style={{ color: 'var(--green)', background: 'var(--green-soft)' }}>All clear</span>
                        : <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{PROBLEM_TYPES.map((t) => {
                          const n = ps.filter((p) => p.type === t).length
                          return n ? <span key={t} className="chip" style={{ color: LABELS[t].text, background: LABELS[t].bg }}>{n} {LABELS[t].name.toLowerCase()}</span> : null
                        })}</div>)}
                    </td>
                    <td>
                      {ready && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}><Icon name="check" size={16} style={{ color: 'var(--green)' }} />Ready</span>}
                      {v.status === 'failed' && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500, color: 'var(--red)' }}><Icon name="alert" size={16} />Failed</span>}
                      {v.status === 'processing' && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span style={{ fontWeight: 500 }}>Processing</span><div className="bar" style={{ width: 100 }}><div style={{ width: v.progress + '%' }} /></div><span className="t12 muted">{v.progress}%</span></div>}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', alignItems: 'center' }}>
                        {ready && <Link to={'/videos/' + v.id} style={{ fontWeight: 600, padding: 8 }}>Open</Link>}
                        {v.status === 'failed' && <button className="btn sm" onClick={() => { retryVideo(v.id); toast('Trying again…') }}>Try again</button>}
                        {v.status !== 'processing' && <button className="icon-btn" aria-label={'Delete ' + v.name} onClick={() => setConfirm(v)}><Icon name="trash" /></button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <p className="t13 muted">A 30-second clip takes about 3½ minutes to check. You can leave this page; the video will be waiting under Ready.</p>

      {confirm && (
        <Modal title="Delete this video?" onClose={() => setConfirm(null)}
          actions={<><button className="btn" onClick={() => setConfirm(null)}>Cancel</button><button className="btn primary" style={{ background: 'var(--red)', borderColor: 'var(--red)' }} onClick={() => { deleteVideo(confirm.id); setConfirm(null); toast('Video deleted') }}>Delete</button></>}>
          <p className="t14 muted" style={{ wordBreak: 'break-all' }}>{confirm.name} and its problems will be removed. This can't be undone.</p>
        </Modal>
      )}
    </>
  )
}

export default function Videos() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'recordings' ? 'recordings' : 'live'
  return (
    <>
      <header className="vd-head">
        <div>
          <h1>Videos</h1>
          <p>{tab === 'live' ? 'Watch your kitchen cameras live. The AI checks gloves, masks and hair covers every few seconds.' : 'Every clip uploaded from your kitchen cameras. Open one to watch it with the boxes drawn.'}</p>
        </div>
        <div className="vd-right">
          <div className="lux-pills vd-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'live'} className={tab === 'live' ? 'on' : ''} onClick={() => setParams({})}>Live</button>
            <button role="tab" aria-selected={tab === 'recordings'} className={tab === 'recordings' ? 'on' : ''} onClick={() => setParams({ tab: 'recordings' })}>Recordings</button>
          </div>
          {tab === 'recordings' && <Link className="btn primary" to="/videos/upload"><Icon name="upload" />Upload video</Link>}
        </div>
      </header>
      {tab === 'live' ? <Live /> : <Recordings />}
    </>
  )
}
