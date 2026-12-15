import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { Icon, Modal } from '../components/ui.jsx'
import Avatar from '../components/Avatar.jsx'
import { IMG, VIEWS, VIEW_ORDER } from '../data/kitchen.js'

// What a camera video upload accepts.
const RULES = { types: ['mp4', 'mov', 'avi', 'mkv'], maxMB: 500, minSec: 10, maxSec: 600, minH: 720 }
const fmtLen = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const fmtSize = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : (b / 1048576).toFixed(1) + ' MB')

function CamUpload({ cam, branch, onClose }) {
  const { addVideo, toast } = useStore()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [meta, setMeta] = useState(null)
  const [over, setOver] = useState(false)
  const [pct, setPct] = useState(null)
  const [done, setDone] = useState(false)

  const pick = (f) => {
    if (!f) return
    const ext = (f.name.split('.').pop() || '').toLowerCase()
    const url = URL.createObjectURL(f)
    setFile({ f, ext, url }); setMeta(null); setPct(null); setDone(false)
    const v = document.createElement('video')
    v.preload = 'metadata'; v.muted = true
    v.onloadedmetadata = () => setMeta({ dur: v.duration, w: v.videoWidth, h: v.videoHeight, ok: true })
    v.onerror = () => setMeta({ ok: false })
    v.src = url
  }
  const checks = file ? [
    ['Format', file.ext.toUpperCase(), RULES.types.includes(file.ext), 'Use MP4, MOV, AVI or MKV'],
    ['Size', fmtSize(file.f.size), file.f.size <= RULES.maxMB * 1048576, `Max ${RULES.maxMB} MB`],
    ['Length', meta?.ok ? fmtLen(meta.dur) : meta ? 'Unknown' : '…', meta?.ok ? meta.dur >= RULES.minSec && meta.dur <= RULES.maxSec : meta ? null : undefined, '10 sec to 10 min'],
    ['Quality', meta?.ok && meta.h ? `${meta.w}×${meta.h}` : meta ? 'Unknown' : '…', meta?.ok && meta.h ? (meta.h >= RULES.minH ? true : 'warn') : meta ? null : undefined, '720p or better is best'],
  ] : []
  const blocked = checks.some(([, , ok]) => ok === false)
  const ready = file && meta && !blocked

  useEffect(() => {
    if (pct == null || pct >= 100) return
    const t = setTimeout(() => setPct((p) => Math.min(100, p + 7 + Math.random() * 9)), 120)
    return () => clearTimeout(t)
  }, [pct])
  useEffect(() => {
    if (pct !== 100 || done) return
    addVideo({ name: file.f.name, camera: cam.name, branch: branch.name, uploaded: 'Just now', daysAgo: 0, length: meta?.ok ? fmtLen(meta.dur) : '0:30', status: 'processing', progress: 0, view: 'cooking', src: file.url })
    setDone(true); toast(`Uploaded to ${branch.name} · ${cam.name}`)
  }, [pct, done])

  return (
    <Modal title={`Upload video · ${cam.name}`} onClose={onClose}>
      <div className="up">
        <p className="up-where">{branch.name} · {branch.cityName}</p>
        <input ref={input} type="file" hidden accept=".mp4,.mov,.avi,.mkv,video/mp4,video/quicktime,video/x-msvideo,video/x-matroska" onChange={(e) => pick(e.target.files?.[0])} />
        {!file && (
          <button type="button" className={'up-drop' + (over ? ' over' : '')} onClick={() => input.current.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]) }}>
            <Icon name="upload" size={28} />
            <b>Drop a video here or click to choose</b>
            <span>From the camera recorder or a phone</span>
          </button>
        )}
        {!file && (
          <div className="up-rules">
            <div><em>Format</em><b>MP4, MOV, AVI, MKV</b></div>
            <div><em>Max size</em><b>500 MB</b></div>
            <div><em>Length</em><b>10 sec – 10 min</b></div>
            <div><em>Quality</em><b>720p or better</b></div>
          </div>
        )}
        {file && (
          <>
            <div className="up-file">
              <video src={file.url} muted preload="metadata" />
              <span><b title={file.f.name}>{file.f.name}</b><em>{fmtSize(file.f.size)}{meta?.ok ? ' · ' + fmtLen(meta.dur) : ''}</em></span>
              {pct == null && <button type="button" className="btn sm" onClick={() => { setFile(null); setMeta(null) }}>Change</button>}
            </div>
            <ul className="up-checks">
              {checks.map(([l, v, ok, hint]) => (
                <li key={l} className={ok === true ? 'ok' : ok === 'warn' ? 'warn' : ok === false ? 'bad' : ''}>
                  <i>{ok === true ? '✓' : ok === 'warn' ? '!' : ok === false ? '✕' : '…'}</i>
                  <span>{l}</span><b>{v}</b>
                  {ok !== true && ok !== undefined && <em>{hint}</em>}
                </li>
              ))}
            </ul>
            {pct != null && (
              <div className="up-bar"><div><i style={{ width: pct + '%' }} /></div><span>{done ? 'Uploaded. The AI is checking it now.' : `Uploading… ${Math.round(pct)}%`}</span></div>
            )}
          </>
        )}
        <div className="actions">
          {done ? (
            <>
              <button type="button" className="btn" onClick={onClose}>Close</button>
              <Link className="btn primary" to="/videos?tab=recordings" onClick={onClose}>See in Recordings</Link>
            </>
          ) : (
            <>
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="button" className="btn primary" disabled={!ready || pct != null} onClick={() => setPct(0)}>{blocked ? 'Fix the file first' : 'Upload video'}</button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}

const AREAS = ['Prep line', 'Cold prep', 'Cooking line', 'Front prep', 'Grill station', 'Pass counter', 'Wash area', 'Store room']

// Small still of the kitchen for a camera card.
function CamThumb({ index, off }) {
  const v = VIEWS[VIEW_ORDER[index % VIEW_ORDER.length]]
  const [x, y, w, h] = v.box
  return (
    <svg className={'ad-thumb' + (off ? ' off' : '')} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href={IMG.src} width={IMG.w} height={IMG.h} />
    </svg>
  )
}

export default function Admin() {
  const { sites, setSites, managers, admins, setAdmins, profile, toast, videos } = useStore()
  const [upCam, setUpCam] = useState(null)
  const [cityF, setCityF] = useState('all')
  const [q, setQ] = useState('')
  const [selId, setSelId] = useState(sites[0]?.branches[0]?.id)
  const [dialog, setDialog] = useState(null)
  const [form, setForm] = useState({})

  const allBranches = sites.flatMap((c) => c.branches.map((b) => ({ ...b, cityId: c.id, cityName: c.name })))
  const sel = allBranches.find((b) => b.id === selId && (cityF === 'all' || b.cityId === cityF)) || allBranches.find((b) => cityF === 'all' || b.cityId === cityF)
  const shown = allBranches.filter((b) => (cityF === 'all' || b.cityId === cityF) && `${b.name} ${b.cityName}`.toLowerCase().includes(q.toLowerCase()))
  const inCity = allBranches.filter((b) => cityF === 'all' || b.cityId === cityF)
  const camCount = inCity.reduce((s, b) => s + b.cameras.length, 0)
  const offline = inCity.reduce((s, b) => s + b.cameras.filter((c) => !c.online).length, 0)
  const mgrCount = managers.filter((m) => m.branches.some((id) => inCity.some((b) => b.id === id))).length
  const pickCity = (k) => { setCityF(k); const first = allBranches.find((b) => k === 'all' || b.cityId === k); if (first) setSelId(first.id) }
  const managersOf = (id) => managers.filter((m) => m.branches.includes(id))

  const editBranch = (id, fn) => setSites((ss) => ss.map((c) => ({ ...c, branches: c.branches.map((b) => (b.id === id ? fn(b) : b)) })))
  const open = (kind, init = {}) => { setForm(init); setDialog(kind) }
  const close = () => setDialog(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const save = (e) => {
    e.preventDefault()
    if (dialog === 'addBranch') {
      const id = 'b' + Date.now()
      setSites((ss) => ss.map((c) => (c.id === form.city ? { ...c, branches: [...c.branches, { id, name: form.name, cameras: [] }] } : c)))
      setSelId(id); toast(`${form.name} added`)
    } else if (dialog === 'renameBranch') {
      editBranch(sel.id, (b) => ({ ...b, name: form.name })); toast('Branch renamed')
    } else if (dialog === 'addCam') {
      editBranch(sel.id, (b) => ({ ...b, cameras: [...b.cameras, { id: sel.id + '-c' + Date.now(), name: form.name, area: form.area, online: true }] })); toast('Camera added')
    } else if (dialog === 'editCam') {
      editBranch(sel.id, (b) => ({ ...b, cameras: b.cameras.map((c) => (c.id === form.id ? { ...c, name: form.name, area: form.area } : c)) })); toast('Camera saved')
    } else if (dialog === 'admin') {
      setAdmins((a) => [...a, { email: form.email, name: form.name, status: 'Active' }]); toast('Administrator added')
    }
    close()
  }

  return (
    <div className="ad">
      <header className="vd-head">
        <div><h1>Admin</h1><p>Karak Express branches, their cameras, and who runs this dashboard.</p></div>
        <button className="btn primary" onClick={() => open('addBranch', { name: '', city: sites[0].id })}><Icon name="plus" size={16} />Add branch</button>
      </header>

      <div className="ad-stats">
        {[[cityF === 'all' ? 'Cities' : 'City', cityF === 'all' ? sites.length : sites.find((c) => c.id === cityF).name], ['Branches', inCity.length], ['Cameras', camCount], ['Managers', mgrCount], ['Offline', offline]].map(([l, v]) => (
          <div key={l} className={'ad-stat' + (l === 'Offline' && v ? ' warn' : '')}><span>{l}</span><b>{v}</b></div>
        ))}
      </div>

      <div className="ad-main">
        <section className="ad-card ad-list">
          <div className="ad-pills">
            {[['all', 'All'], ...sites.map((c) => [c.id, c.name])].map(([k, l]) => <button key={k} className={cityF === k ? 'on' : ''} onClick={() => pickCity(k)}>{l}</button>)}
          </div>
          <label className="lv-search"><Icon name="search" size={14} /><input placeholder="Search branch" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <ul>
            {shown.map((b) => {
              const ms = managersOf(b.id)
              const off = b.cameras.filter((c) => !c.online).length
              return (
                <li key={b.id}>
                  <button className={b.id === sel?.id ? 'on' : ''} onClick={() => setSelId(b.id)}>
                    <span className="ad-mark">{b.name.replace(/[^A-Za-z ]/g, '').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                    <span className="ad-bt"><b>{b.name}</b><em>{b.cityName} · {b.cameras.length} cameras{off ? <i> · {off} offline</i> : null}</em></span>
                    <span className="ad-stack">{ms.slice(0, 2).map((m) => <Avatar key={m.id} seed={m.id + m.name} photo={m.photo} size={22} alt={m.name} />)}</span>
                  </button>
                </li>
              )
            })}
            {shown.length === 0 && <li className="lv-empty" style={{ padding: 12 }}>No branch matches.</li>}
          </ul>
        </section>

        {sel && (
          <section className="ad-card ad-detail">
            <div className="ad-bhead">
              <div>
                <span className="ad-city">{sel.cityName}</span>
                <h2>{sel.name}</h2>
                <div className="ad-mgrs">
                  {managersOf(sel.id).length ? managersOf(sel.id).map((m) => (
                    <span key={m.id} className="ad-mgr"><Avatar seed={m.id + m.name} photo={m.photo} size={24} alt="" />{m.name}</span>
                  )) : <span className="ad-none">No manager yet. Add one in Settings.</span>}
                </div>
              </div>
              <div className="ad-acts">
                <button onClick={() => open('renameBranch', { name: sel.name })}><Icon name="edit" size={14} />Rename</button>
                <button className="icon" aria-label="Delete branch" title="Delete branch" onClick={() => open('delBranch')}><Icon name="trash" size={14} /></button>
              </div>
            </div>

            <div className="ad-sub"><h3>Cameras <span>{sel.cameras.length}</span></h3></div>
            <div className="ad-cams">
              {sel.cameras.map((c, i) => (
                <div key={c.id} className={'ad-cam' + (c.online ? '' : ' off')}>
                  <div className="ad-cam-img">
                    <CamThumb index={i + allBranches.indexOf(sel) * 2} off={!c.online} />
                    <span className={'ad-dot ' + (c.online ? 'on' : 'off')}>{c.online ? 'Online' : 'Offline'}</span>
                  </div>
                  <div className="ad-cam-body">
                    <span><b>{c.name}</b><em>{videos.filter((v) => v.branch === sel.name && v.camera === c.name).length} videos</em></span>
                    <div className="ad-cam-acts">
                      <label className="ad-switch" title={c.online ? 'Turn off' : 'Turn on'}>
                        <input type="checkbox" checked={c.online} onChange={() => { editBranch(sel.id, (b) => ({ ...b, cameras: b.cameras.map((x) => (x.id === c.id ? { ...x, online: !x.online } : x)) })); toast(`${c.name} ${c.online ? 'turned off' : 'turned on'}`) }} aria-label={`${c.name} on or off`} />
                        <span />
                      </label>
                      <button aria-label={`Upload video to ${c.name}`} title="Upload video" onClick={() => setUpCam(c)}><Icon name="upload" size={14} /></button>
                      <button aria-label={`Edit ${c.name}`} title="Edit" onClick={() => open('editCam', { ...c })}><Icon name="edit" size={14} /></button>
                      <button aria-label={`Remove ${c.name}`} title="Remove" onClick={() => { editBranch(sel.id, (b) => ({ ...b, cameras: b.cameras.filter((x) => x.id !== c.id) })); toast(`${c.name} removed`) }}><Icon name="trash" size={14} /></button>
                    </div>
                  </div>
                </div>
              ))}
              <button className="ad-add" onClick={() => open('addCam', { name: `Camera ${sel.cameras.length + 1}`, area: AREAS[0] })}><Icon name="plus" size={18} />Add camera</button>
            </div>
          </section>
        )}
      </div>

      <section className="ad-card">
        <div className="ad-sub"><h3>Administrators <span>{admins.length}</span></h3><button className="btn sm" onClick={() => open('admin', { name: '', email: '' })}><Icon name="plus" size={14} />Add administrator</button></div>
        <div className="ad-admins">
          {admins.map((a) => {
            const name = a.you ? profile.name : a.name || a.email.split('@')[0]
            return (
              <div key={a.email} className={'ad-admin' + (a.status === 'Disabled' ? ' off' : '')}>
                <Avatar seed={a.you ? 'admin-self' : a.email} photo={a.you ? profile.photo : null} size={36} alt={name} />
                <span className="ad-bt"><b>{name}{a.you && <i> · you</i>}</b><em>{a.you ? profile.email : a.email}</em></span>
                <span className={'st-status ' + a.status.toLowerCase()}>{a.status}</span>
                {!a.you && (
                  <div className="ad-acts">
                    <button onClick={() => toast('Password reset link sent to ' + a.email)}><Icon name="key" size={14} />Reset</button>
                    <button onClick={() => { setAdmins((as) => as.map((x) => (x.email === a.email ? { ...x, status: x.status === 'Active' ? 'Disabled' : 'Active' } : x))); toast(a.status === 'Active' ? 'Login turned off' : 'Login turned on') }}>{a.status === 'Active' ? 'Disable' : 'Enable'}</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {dialog && dialog !== 'delBranch' && (
        <Modal title={{ addBranch: 'Add branch', renameBranch: 'Rename branch', addCam: 'Add camera', editCam: 'Edit camera', admin: 'Add administrator' }[dialog]} onClose={close}>
          <form className="st-form" onSubmit={save}>
            {(dialog === 'addBranch' || dialog === 'renameBranch') && <label className="st-field"><span>Branch name</span><input required autoFocus value={form.name} onChange={set('name')} placeholder="e.g. Quba Road" /></label>}
            {dialog === 'addBranch' && <label className="st-field"><span>City</span><select className="st-select" value={form.city} onChange={set('city')}>{sites.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
            {(dialog === 'addCam' || dialog === 'editCam') && <>
              <label className="st-field"><span>Camera name</span><input required autoFocus value={form.name} onChange={set('name')} /></label>
            </>}
            {dialog === 'admin' && <>
              <label className="st-field"><span>Full name</span><input required autoFocus value={form.name} onChange={set('name')} /></label>
              <label className="st-field"><span>Email</span><input type="email" required value={form.email} onChange={set('email')} /></label>
            </>}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button type="submit" className="btn primary">Save</button></div>
          </form>
        </Modal>
      )}
      {upCam && sel && <CamUpload cam={upCam} branch={sel} onClose={() => setUpCam(null)} />}
      {dialog === 'delBranch' && sel && (
        <Modal title={`Delete ${sel.name}?`} onClose={close}
          actions={<><button className="btn" onClick={close}>Cancel</button><button className="btn primary st-danger" onClick={() => { setSites((ss) => ss.map((c) => ({ ...c, branches: c.branches.filter((b) => b.id !== sel.id) }))); setSelId(null); toast(`${sel.name} deleted`); close() }}>Delete branch</button></>}>
          <p className="t14 muted">Its {sel.cameras.length} cameras are removed too. Old videos stay in Recordings.</p>
        </Modal>
      )}
    </div>
  )
}
