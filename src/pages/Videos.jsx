import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Live from './Live.jsx'
import { IMG, VIEWS, peopleIn, gearBoxes } from '../data/kitchen.js'

// Still frame of the kitchen for a recording, with the AI boxes drawn.
function Thumb({ view, problems }) {
  const v = VIEWS[view] || VIEWS.cooking
  const [x, y, w, h] = v.box
  const sw = w / 300
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href={IMG.src} width={IMG.w} height={IMG.h} />
      {peopleIn(v.box).map((p, i) => {
        const g = gearBoxes(p)
        const bad = problems > 0 && i === 0
        const r = (b, c, k) => <rect key={k} x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke={c} strokeWidth={sw} rx={sw * 2} />
        return <g key={p.id}>{r(p.body, bad ? '#E5484D' : 'rgba(255,255,255,.7)', 'b')}{r(g.hair, '#2E90FA', 'h')}{r(g.mask, '#7A5AF8', 'm')}{r(g.glove[0], bad ? '#E5484D' : '#12B76A', 'g')}</g>
      })}
    </svg>
  )
}
import { useStore } from '../data/store.jsx'
import { LABELS, PROBLEM_TYPES } from '../data/seed.js'
import { Icon, Modal } from '../components/ui.jsx'
import { CITIES, BRANCHES } from '../data/analytics.js'

const REC_PERIODS = [['all', 'Any time'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['month', 'This month']]
const inPeriod = (d, p) => p === 'all' || (p === 'today' ? d === 0 : p === 'yesterday' ? d === 1 : p === '7d' ? d <= 6 : d <= 30)
const cityOfBranch = (name) => BRANCHES.find((b) => b.name === name)?.city

export function Recordings() {
  const { videos, problems, deleteVideo, retryVideo, toast } = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [city, setCity] = useState('all')
  const [branch, setBranch] = useState('all')
  const [camera, setCamera] = useState('all')
  const [period, setPeriod] = useState('all')
  const [confirm, setConfirm] = useState(null)
  const cityObj = CITIES.find((c) => c.id === city)
  const branchObj = BRANCHES.find((b) => b.name === branch)

  const list = videos.filter((v) => v.name.toLowerCase().includes(q.toLowerCase())
    && (city === 'all' || cityOfBranch(v.branch) === city)
    && (branch === 'all' || v.branch === branch)
    && (camera === 'all' || v.camera === camera)
    && inPeriod(v.daysAgo ?? 0, period))

  return (
    <>

      <div className="rc-filters">
        <label className="lv-search rc-search"><Icon name="search" size={14} /><input type="search" placeholder="Search by file name" aria-label="Search videos" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="lux-sel"><span>City</span>
          <select value={city} onChange={(e) => { setCity(e.target.value); setBranch('all'); setCamera('all') }}>
            <option value="all">All cities</option>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="lux-sel"><span>Branch</span>
          <select value={branch} onChange={(e) => { setBranch(e.target.value); setCamera('all') }} disabled={!cityObj}>
            <option value="all">{cityObj ? 'All branches' : 'Select city'}</option>{cityObj?.branches.map((b) => <option key={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="lux-sel"><span>Camera</span>
          <select value={camera} onChange={(e) => setCamera(e.target.value)} disabled={!branchObj}>
            <option value="all">{branchObj ? 'All cameras' : 'Select branch'}</option>{branchObj && Array.from({ length: branchObj.cameras }, (_, i) => <option key={i}>Camera {i + 1}</option>)}
          </select>
        </label>
        <label className="lux-sel date"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v16H4zM4 10h16M9 3v4M15 3v4" /></svg>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">{REC_PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <span className="rc-total">{list.length} {list.length === 1 ? 'video' : 'videos'}</span>
      </div>

      <div className="rc-grid">
        {list.length === 0 && <p className="muted" style={{ padding: 24 }}>No videos match.</p>}
        {list.map((v) => {
          const ps = problems.filter((p) => p.videoId === v.id && p.status !== 'Dismissed')
          const ready = v.status === 'ready'
          return (
            <article key={v.id} className={'rc-card ' + v.status} onClick={() => ready && nav('/videos/' + v.id)}>
              <div className="rc-thumb">
                <Thumb view={v.view} problems={ps.length} />
                <div className="lv-grain" />
                <span className={'rc-state ' + v.status + (ready && ps.length ? ' issues' : '')}>{ready ? (ps.length ? `${ps.length} problems` : 'All clear') : v.status === 'processing' ? 'Processing' : 'Failed'}</span>
                {ready && <span className="rc-len">{v.length}</span>}
                {ready && <span className="rc-play"><Icon name="play" size={18} /></span>}
                {v.status === 'processing' && <div className="rc-cover"><span>Checking video… {v.progress}%</span><div className="rc-bar"><i style={{ width: v.progress + '%' }} /></div></div>}
                {v.status === 'failed' && <div className="rc-cover failed"><Icon name="alert" size={20} /><span>The file could not be read</span></div>}
              </div>
              <div className="rc-body">
                <span className="rc-name" title={v.name}>{v.name}</span>
                <div className="rc-meta"><span>{v.camera} · {v.branch}</span><span>{v.uploaded}</span></div>
                <div className="rc-chips">
                  {ready && ps.length === 0 && <span className="chip" style={{ color: '#067647', background: '#ECFDF3' }}>No problems found</span>}
                  {ready && PROBLEM_TYPES.map((t) => {
                    const n = ps.filter((p) => p.type === t).length
                    return n ? <span key={t} className="chip" style={{ color: LABELS[t].text, background: LABELS[t].bg }}>{n} {LABELS[t].name.toLowerCase()}</span> : null
                  })}
                </div>
                <div className="rc-foot" onClick={(e) => e.stopPropagation()}>
                  {ready && <Link to={'/videos/' + v.id}>Open video</Link>}
                  {v.status === 'failed' && <button className="rc-btn ghost" onClick={() => { retryVideo(v.id); toast('Trying again…') }}>Try again</button>}
                  {v.status === 'processing' && <span className="rc-total">About {Math.max(1, Math.round((100 - v.progress) / 25))} min left</span>}
                  {v.status !== 'processing' && <button className="rc-del" aria-label={'Delete ' + v.name} onClick={() => setConfirm(v)}><Icon name="trash" size={15} /></button>}
                </div>
              </div>
            </article>
          )
        })}
      </div>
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
          <h1>Live Cameras</h1>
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
