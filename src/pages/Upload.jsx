import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { SAMPLE_VIDEO } from '../data/seed.js'
import { Icon } from '../components/ui.jsx'
import { CITIES, BRANCHES } from '../data/analytics.js'

export default function Upload() {
  const { addVideo, toast } = useStore()
  const nav = useNavigate()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [over, setOver] = useState(false)
  const [city, setCity] = useState('madinah')
  const [branch, setBranch] = useState('md-taiba')
  const [camera, setCamera] = useState('Camera 1')
  const bObj = BRANCHES.find((b) => b.id === branch)
  const [error, setError] = useState('')

  const pick = (f) => {
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov)$/i.test(f.name)) { setError('Please choose an MP4 or MOV video.'); return }
    setError('')
    setFile({ name: f.name, size: (f.size / 1048576).toFixed(1) + ' MB', url: URL.createObjectURL(f) })
  }
  const start = () => {
    addVideo({ name: file.name, camera, branch: bObj.name, uploaded: 'Just now', daysAgo: 0, length: '0:30', status: 'processing', progress: 0, view: 'cooking', src: file.url || SAMPLE_VIDEO })
    toast('Uploaded. Checking has started.')
    nav('/videos?tab=recordings')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 860 }}>
      <nav aria-label="Breadcrumb" className="t14 muted" style={{ display: 'flex', gap: 8 }}><Link to="/videos?tab=recordings" style={{ fontWeight: 500 }}>Live Cameras</Link><span aria-hidden="true">/</span><span>Upload</span></nav>
      <header className="vd-head"><div><h1>Upload a video</h1><p>The AI checks it for gloves, masks and hair covers.</p></div></header>
      <section className="card" style={{ padding: 24, gap: 20 }}>
        <div className="row">
          <label className="stack-field" style={{ flex: '1 1 160px' }}>City<select value={city} onChange={(e) => { const c = CITIES.find((x) => x.id === e.target.value); setCity(c.id); setBranch(c.branches[0].id); setCamera('Camera 1') }}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="stack-field" style={{ flex: '1 1 160px' }}>Branch<select value={branch} onChange={(e) => { setBranch(e.target.value); setCamera('Camera 1') }}>{CITIES.find((c) => c.id === city).branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          <label className="stack-field" style={{ flex: '1 1 160px' }}>Camera<select value={camera} onChange={(e) => setCamera(e.target.value)}>{Array.from({ length: bObj.cameras }, (_, i) => `Camera ${i + 1}`).map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>

        <input ref={input} type="file" accept="video/mp4,video/quicktime,.mp4,.mov" hidden onChange={(e) => pick(e.target.files[0])} />
        {!file && (
          <button type="button" className={'drop' + (over ? ' over' : '')} onClick={() => input.current.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]) }}>
            <Icon name="upload" size={40} style={{ color: 'var(--green)' }} />
            <span style={{ fontSize: 16, fontWeight: 600 }}>Drop a video here, or click to choose one</span>
            <span className="t13 muted">MP4 or MOV from the camera recorder · up to 2 minutes</span>
          </button>
        )}
        {!file && <button className="link-btn" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setFile({ name: 'VID_karak_kitchen.mp4', size: '0.23 MB', url: SAMPLE_VIDEO })}>No clip at hand? Use the sample video</button>}
        {error && <p role="alert" className="t14" style={{ color: 'var(--red)' }}>{error}</p>}

        {file && (
          <>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <video src={file.url} muted style={{ width: 120, height: 68, borderRadius: 8, background: '#23282D', objectFit: 'cover' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}><span className="ellipsis" style={{ fontSize: 15, fontWeight: 600 }}>{file.name}</span><span className="t13 muted">{file.size} · {camera} · {bObj.name}</span></div>
              <button className="btn ghost sm" onClick={() => setFile(null)}>Change</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="between t14"><span style={{ fontWeight: 500 }}>Uploaded</span><span style={{ color: 'var(--green)', fontWeight: 600 }}>100%</span></div>
              <div className="bar" style={{ height: 8 }}><div style={{ width: '100%' }} /></div>
            </div>
            <div className="between" style={{ borderTop: '1px solid var(--line-2)', paddingTop: 18, alignItems: 'center' }}>
              <span className="t14 muted">Ready. You can leave this page while it is checked.</span>
              <button className="btn primary" onClick={start}>Start checking</button>
            </div>
          </>
        )}

      </section>
    </div>
  )
}
