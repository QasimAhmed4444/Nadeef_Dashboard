import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { SAMPLE_VIDEO } from '../data/seed.js'
import { Icon } from '../components/ui.jsx'

export default function Upload() {
  const { addVideo, toast, companies } = useStore()
  const nav = useNavigate()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [over, setOver] = useState(false)
  const [camera, setCamera] = useState('Camera 1')
  const [error, setError] = useState('')

  const pick = (f) => {
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov)$/i.test(f.name)) { setError('Please choose an MP4 or MOV video.'); return }
    setError('')
    setFile({ name: f.name, size: (f.size / 1048576).toFixed(1) + ' MB', url: URL.createObjectURL(f) })
  }
  const start = () => {
    addVideo({ name: file.name, camera, branch: 'Taiba Center', uploaded: 'Just now', daysAgo: 0, length: '0:30', status: 'processing', progress: 0, view: 'cooking', src: file.url || SAMPLE_VIDEO })
    toast('Uploaded. Checking has started.')
    nav('/videos')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 860 }}>
      <nav aria-label="Breadcrumb" className="t14 muted" style={{ display: 'flex', gap: 8 }}><Link to="/videos?tab=recordings" style={{ fontWeight: 500 }}>Live Cameras</Link><span aria-hidden="true">/</span><span>Upload</span></nav>
      <header><h1>Upload a video</h1><p className="sub muted" style={{ marginTop: 6 }}>Pick a clip from one of the kitchen cameras. We check it for gloves, masks and hair covers.</p></header>
      <section className="card" style={{ padding: 24, gap: 20 }}>
        <div className="row">
          <label className="stack-field" style={{ flex: '1 1 200px' }}>Company<select>{companies.map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
          <label className="stack-field" style={{ flex: '1 1 200px' }}>Branch<select><option>Taiba Center</option></select></label>
          <label className="stack-field" style={{ flex: '1 1 200px' }}>Camera<select value={camera} onChange={(e) => setCamera(e.target.value)}>{['Camera 1', 'Camera 2', 'Camera 3', 'Camera 4'].map((c) => <option key={c}>{c}</option>)}</select></label>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}><span className="ellipsis" style={{ fontSize: 15, fontWeight: 600 }}>{file.name}</span><span className="t13 muted">{file.size} · {camera} · Taiba Center</span></div>
              <button className="btn ghost sm" onClick={() => setFile(null)}>Change</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="between t14"><span style={{ fontWeight: 500 }}>Uploaded</span><span style={{ color: 'var(--green)', fontWeight: 600 }}>100%</span></div>
              <div className="bar" style={{ height: 8 }}><div style={{ width: '100%' }} /></div>
            </div>
            <div className="between" style={{ borderTop: '1px solid var(--line-2)', paddingTop: 18, alignItems: 'center' }}>
              <span className="t14 muted">Ready to check. About 3½ minutes; you can leave this page.</span>
              <button className="btn primary" onClick={start}>Start checking</button>
            </div>
          </>
        )}

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: '#F2F8F6', borderRadius: 10, padding: '14px 16px' }}>
          <Icon name="info" style={{ color: 'var(--green)', flex: 'none', marginTop: 2 }} />
          <p className="t14" style={{ lineHeight: 1.5 }}>A 30-second clip takes about 3½ minutes to check. We look at 2 frames a second for gear and 5 a second to keep track of people. The video stays on our server in Riyadh.</p>
        </div>
      </section>
    </div>
  )
}
