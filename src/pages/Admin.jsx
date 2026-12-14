import { useState } from 'react'
import { useStore } from '../data/store.jsx'
import { Icon, Modal } from '../components/ui.jsx'
import Avatar from '../components/Avatar.jsx'
import { IMG, VIEWS, VIEW_ORDER } from '../data/kitchen.js'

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
  const { sites, setSites, managers, admins, setAdmins, profile, toast } = useStore()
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
                    <span><b>{c.name}</b><em>{c.area}</em></span>
                    <div className="ad-cam-acts">
                      <label className="ad-switch" title={c.online ? 'Turn off' : 'Turn on'}>
                        <input type="checkbox" checked={c.online} onChange={() => { editBranch(sel.id, (b) => ({ ...b, cameras: b.cameras.map((x) => (x.id === c.id ? { ...x, online: !x.online } : x)) })); toast(`${c.name} ${c.online ? 'turned off' : 'turned on'}`) }} aria-label={`${c.name} on or off`} />
                        <span />
                      </label>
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
              <label className="st-field"><span>Kitchen area</span><select className="st-select" value={form.area} onChange={set('area')}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
            </>}
            {dialog === 'admin' && <>
              <label className="st-field"><span>Full name</span><input required autoFocus value={form.name} onChange={set('name')} /></label>
              <label className="st-field"><span>Email</span><input type="email" required value={form.email} onChange={set('email')} /></label>
            </>}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button type="submit" className="btn primary">Save</button></div>
          </form>
        </Modal>
      )}
      {dialog === 'delBranch' && sel && (
        <Modal title={`Delete ${sel.name}?`} onClose={close}
          actions={<><button className="btn" onClick={close}>Cancel</button><button className="btn primary st-danger" onClick={() => { setSites((ss) => ss.map((c) => ({ ...c, branches: c.branches.filter((b) => b.id !== sel.id) }))); setSelId(null); toast(`${sel.name} deleted`); close() }}>Delete branch</button></>}>
          <p className="t14 muted">Its {sel.cameras.length} cameras are removed too. Old videos stay in Recordings.</p>
        </Modal>
      )}
    </div>
  )
}
