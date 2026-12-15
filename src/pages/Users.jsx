import { useEffect, useState } from 'react'
import { useStore, thisDevice } from '../data/store.jsx'
import { Icon, Modal } from '../components/ui.jsx'
import Avatar from '../components/Avatar.jsx'
import { BRANCHES } from '../data/analytics.js'
import { PhotoPick, PasswordField, Rules, BranchPicker, checks, makeTemp, branchName } from '../components/userParts.jsx'

const ROLE = { admin: 'Admin', manager: 'Branch manager' }
const KINDS = [['all', 'Everything'], ['login', 'Logins'], ['alert', 'Alerts'], ['camera', 'Cameras'], ['user', 'Users'], ['video', 'Videos']]
const KIND_ICON = { login: 'logout', alert: 'bell', camera: 'live', user: 'user', video: 'upload' }

function ago(t, now) {
  if (!t) return 'Never'
  const m = Math.round((now - t) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.round(m / 60)} h ago`
  const d = Math.round(m / 1440)
  return d === 1 ? '1 day ago' : `${d} days ago`
}
const stamp = (t) => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const dayOf = (t) => {
  const d = new Date(t), today = new Date(new Date().toDateString())
  const diff = Math.round((today - new Date(d.toDateString())) / 86400000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'short' })
}

export default function Users() {
  const { users, setUsers, profile, user, activity, logActivity, toast } = useStore()
  const [now, setNow] = useState(Date.now())
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [onlineOnly, setOnlineOnly] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [form, setForm] = useState({})
  const [logWho, setLogWho] = useState('all')
  const [logKind, setLogKind] = useState('all')

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])

  // You are always first, built from your profile and this browser.
  const self = { id: 'self', self: true, name: profile.name, email: profile.email, phone: profile.phone, photo: profile.photo, role: 'admin', branches: [], status: 'Active', online: true, lastAt: now,
    sessions: [{ id: 'here', device: thisDevice(), place: 'This computer', start: user?.since || now, current: true }] }
  const all = [self, ...users]
  const isOnline = (u) => u.status === 'Active' && u.online
  const byId = (id) => all.find((u) => u.id === id)
  const shown = all.filter((u) => `${u.name} ${u.email} ${u.branches.map(branchName).join(' ')}`.toLowerCase().includes(q.toLowerCase())
    && (role === 'all' || u.role === role) && (status === 'all' || u.status === status) && (!onlineOnly || isOnline(u)))
  const openUser = byId(openId)

  const stats = [
    ['Users', all.length, ''],
    ['Online now', all.filter(isOnline).length, 'green'],
    ['Admins', all.filter((u) => u.role === 'admin').length, ''],
    ['Branch managers', all.filter((u) => u.role === 'manager').length, ''],
    ['Invites waiting', all.filter((u) => u.status === 'Invited').length, 'amber'],
  ]

  const update = (id, patch) => setUsers((us) => us.map((u) => (u.id === id ? { ...u, ...patch } : u)))
  const close = () => setDialog(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const openForm = (kind, u) => {
    setForm(kind === 'add' ? { name: '', email: '', phone: '', photo: null, role: 'manager', branches: [] }
      : kind === 'reset' ? { how: 'link', temp: makeTemp(), next: '', again: '' } : { ...u })
    setDialog({ kind, u })
  }

  const save = (e) => {
    e.preventDefault()
    if (form.role === 'manager' && !form.branches.length) return toast('Pick at least one branch for a branch manager')
    const branches = form.role === 'admin' ? [] : form.branches
    if (dialog.kind === 'add') {
      setUsers((us) => [...us, { id: 'u' + Date.now(), name: form.name, email: form.email, phone: form.phone, photo: form.photo, role: form.role, branches, status: 'Invited', lastAt: null, online: false, sessions: [] }])
      logActivity({ kind: 'user', text: `Invited ${form.name} as ${ROLE[form.role].toLowerCase()}`, where: 'Users' })
      toast(`Invite sent to ${form.email}`)
    } else {
      const old = dialog.u
      update(old.id, { name: form.name, email: form.email, phone: form.phone, photo: form.photo, role: form.role, branches })
      const what = old.role !== form.role ? `Changed ${form.name} to ${ROLE[form.role].toLowerCase()}` : `Updated ${form.name}`
      logActivity({ kind: 'user', text: what, where: 'Users' })
      toast('Saved')
    }
    close()
  }
  const doReset = (e) => {
    e.preventDefault()
    const u = dialog.u
    if (form.how === 'set') {
      if (form.next !== form.again) return toast('The two passwords do not match')
      if (!checks(form.next).every(([, ok]) => ok)) return toast('Pick a stronger password')
      toast(`New password set for ${u.name}`)
    } else if (form.how === 'temp') {
      navigator.clipboard?.writeText(form.temp).catch(() => {})
      toast(`Temporary password copied. Share it with ${u.name} privately.`)
    } else toast(`Reset link sent to ${u.email}`)
    logActivity({ kind: 'user', text: `Reset the password of ${u.name}`, where: 'Users' })
    close()
  }
  const toggle = (u) => {
    const off = u.status !== 'Disabled'
    update(u.id, off ? { status: 'Disabled', online: false, sessions: [] } : { status: 'Active' })
    logActivity({ kind: 'user', text: `${off ? 'Turned off' : 'Turned on'} login for ${u.name}`, where: 'Users' })
    toast(off ? `${u.name} can no longer log in` : `${u.name} can log in again`)
  }
  const endSession = (u, sid) => {
    const left = u.sessions.filter((s) => s.id !== sid)
    update(u.id, { sessions: left, online: left.length > 0 })
    logActivity({ kind: 'user', text: `Signed ${u.name} out of a device`, where: 'Users' })
    toast('Signed out of that device')
  }
  const endAll = (u) => {
    update(u.id, { sessions: [], online: false })
    logActivity({ kind: 'user', text: `Signed ${u.name} out everywhere`, where: 'Users' })
    toast(`${u.name} was signed out everywhere`)
  }
  const remove = (u) => {
    setUsers((us) => us.filter((x) => x.id !== u.id))
    logActivity({ kind: 'user', text: `Removed ${u.name}`, where: 'Users' })
    toast(`${u.name} removed`); setOpenId(null); close()
  }

  const access = (u) => (u.role === 'admin' ? <span className="us-all">All branches</span>
    : u.branches.length ? u.branches.map((id) => <span key={id} className="st-tag">{branchName(id)}</span>) : <span className="st-muted">None</span>)
  const lastSeen = (u) => (isOnline(u) ? <span className="us-online"><i />Online now</span>
    : u.status === 'Invited' ? <span className="st-muted">Invite not opened</span> : <span className="st-muted">{ago(u.lastAt, now)}</span>)

  const logs = activity.filter((a) => (logWho === 'all' || a.who === logWho) && (logKind === 'all' || a.kind === logKind))
  const groups = logs.reduce((g, a) => { const k = dayOf(a.t); (g[k] ||= []).push(a); return g }, {})

  return (
    <div className="us">
      <header className="vd-head">
        <div><h1>Users</h1><p>Who can log in, what they can see, and what they did.</p></div>
        <button className="btn primary" onClick={() => openForm('add')}><Icon name="plus" size={16} />Add user</button>
      </header>

      <div className="ad-stats us-stats">
        {stats.map(([l, v, tone]) => <div key={l} className={'ad-stat ' + tone}><span>{l}</span><b>{v}</b></div>)}
      </div>

      <div className="lux-pills vd-tabs us-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'people'} className={tab === 'people' ? 'on' : ''} onClick={() => setTab('people')}>People</button>
        <button role="tab" aria-selected={tab === 'log'} className={tab === 'log' ? 'on' : ''} onClick={() => setTab('log')}>Activity log</button>
      </div>

      {tab === 'people' ? (
        <section className="st-card">
          <div className="us-filters">
            <label className="lv-search st-search"><Icon name="search" size={14} /><input placeholder="Search name, email or branch" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <label className="lux-sel"><span>Role</span><select value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option><option value="admin">Admin</option><option value="manager">Branch manager</option></select></label>
            <label className="lux-sel"><span>Status</span><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any</option><option>Active</option><option>Invited</option><option>Disabled</option></select></label>
            <button className={'us-chip' + (onlineOnly ? ' on' : '')} aria-pressed={onlineOnly} onClick={() => setOnlineOnly((o) => !o)}><i />Online now</button>
          </div>
          <div className="tbl-wrap">
            <table className="st-table us-table">
              <thead><tr><th style={{ width: '27%' }}>User</th><th style={{ width: '13%' }}>Role</th><th style={{ width: '24%' }}>Access</th><th style={{ width: '10%' }}>Status</th><th style={{ width: '14%' }}>Last active</th><th style={{ width: '12%', textAlign: 'right' }}>Action</th></tr></thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className={(u.status === 'Disabled' ? 'off ' : '') + (openId === u.id ? 'sel' : '')} onClick={() => setOpenId(u.id)}>
                    <td><div className="st-who"><span className="us-av"><Avatar seed={u.self ? 'admin-self' : u.id + u.name} photo={u.photo} size={36} alt={u.name} />{isOnline(u) && <i />}</span><span><b>{u.name}{u.self && <i className="us-you">you</i>}</b><em>{u.email}</em></span></div></td>
                    <td><span className={'us-role ' + u.role}>{ROLE[u.role]}</span></td>
                    <td><div className="st-chips">{access(u)}</div></td>
                    <td><span className={'st-status ' + u.status.toLowerCase()}>{u.status}</span></td>
                    <td>{lastSeen(u)}</td>
                    <td><div className="st-actions"><button onClick={(e) => { e.stopPropagation(); setOpenId(u.id) }}>View</button></div></td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={6} className="st-muted" style={{ textAlign: 'center', padding: 24 }}>No user matches.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="st-card">
          <div className="us-filters">
            <label className="lux-sel"><span>Person</span><select value={logWho} onChange={(e) => setLogWho(e.target.value)}><option value="all">Everyone</option>{all.map((u) => <option key={u.id} value={u.id}>{u.name}{u.self ? ' (you)' : ''}</option>)}</select></label>
            <label className="lux-sel"><span>Type</span><select value={logKind} onChange={(e) => setLogKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
          {Object.keys(groups).length === 0 && <p className="st-muted" style={{ padding: 16 }}>Nothing here yet.</p>}
          {Object.entries(groups).map(([day, items]) => (
            <div key={day} className="us-day">
              <h4>{day}</h4>
              <ul className="us-log">
                {items.map((a) => {
                  const who = byId(a.who) || { name: 'Removed user', id: a.who }
                  return (
                    <li key={a.id}>
                      <Avatar seed={who.self ? 'admin-self' : who.id + who.name} photo={who.photo} size={30} alt="" />
                      <span className="us-log-tx"><b>{who.name}{who.self && <i className="us-you">you</i>}</b> {a.text.charAt(0).toLowerCase() + a.text.slice(1)}<em>{a.where}</em></span>
                      <span className={'us-kind k-' + a.kind}><Icon name={KIND_ICON[a.kind]} size={13} />{KINDS.find(([k]) => k === a.kind)?.[1].replace(/s$/, '')}</span>
                      <time>{new Date(a.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
      )}

      {openUser && (
        <>
          <div className="us-shade" onClick={() => setOpenId(null)} />
          <aside className="us-drawer" role="dialog" aria-label={openUser.name}>
            <button className="us-x" aria-label="Close" onClick={() => setOpenId(null)}><Icon name="x" size={18} /></button>
            <div className="us-head">
              <span className="us-av big"><Avatar seed={openUser.self ? 'admin-self' : openUser.id + openUser.name} photo={openUser.photo} size={64} alt={openUser.name} />{isOnline(openUser) && <i />}</span>
              <div>
                <h3>{openUser.name}{openUser.self && <i className="us-you">you</i>}</h3>
                <p>{openUser.email}{openUser.phone ? ' · ' + openUser.phone : ''}</p>
                <div className="us-tags"><span className={'us-role ' + openUser.role}>{ROLE[openUser.role]}</span><span className={'st-status ' + openUser.status.toLowerCase()}>{openUser.status}</span>{lastSeen(openUser)}</div>
              </div>
            </div>

            {!openUser.self ? (
              <div className="us-acts">
                <button onClick={() => openForm('edit', openUser)}><Icon name="edit" size={14} />Edit</button>
                <button onClick={() => openForm('reset', openUser)}><Icon name="key" size={14} />Reset password</button>
                <button onClick={() => toggle(openUser)}>{openUser.status === 'Disabled' ? 'Turn on login' : 'Turn off login'}</button>
                <button className="danger" aria-label="Remove user" title="Remove" onClick={() => setDialog({ kind: 'remove', u: openUser })}><Icon name="trash" size={14} /></button>
              </div>
            ) : <p className="us-note">This is you. Change your name, photo or password in Settings.</p>}

            <div className="us-sec">
              <h4>Can see</h4>
              <div className="st-chips">{access(openUser)}</div>
            </div>

            <div className="us-sec">
              <div className="us-sec-h"><h4>Logged in on <span>{openUser.sessions.length}</span></h4>{!openUser.self && openUser.sessions.length > 0 && <button className="st-link" onClick={() => endAll(openUser)}>Sign out everywhere</button>}</div>
              {openUser.sessions.length === 0 ? <p className="st-muted">Not logged in anywhere right now.</p> : (
                <ul className="us-sessions">
                  {openUser.sessions.map((s) => (
                    <li key={s.id}>
                      <Icon name="live" size={16} />
                      <span><b>{s.device}{s.current && <i className="us-you">this one</i>}</b><em>{s.place} · since {stamp(s.start)}</em></span>
                      {!s.current && <button onClick={() => endSession(openUser, s.id)}>Sign out</button>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="us-sec">
              <div className="us-sec-h"><h4>Recent activity</h4><button className="st-link nav" onClick={() => { setLogWho(openUser.id); setLogKind('all'); setTab('log'); setOpenId(null) }}>See all</button></div>
              <ul className="us-log small">
                {activity.filter((a) => a.who === openUser.id).slice(0, 6).map((a) => (
                  <li key={a.id}><span className={'us-dot k-' + a.kind} /><span className="us-log-tx">{a.text}<em>{a.where}</em></span><time>{ago(a.t, now)}</time></li>
                ))}
                {!activity.some((a) => a.who === openUser.id) && <li className="st-muted">No activity yet.</li>}
              </ul>
            </div>
          </aside>
        </>
      )}

      {dialog && (dialog.kind === 'add' || dialog.kind === 'edit') && (
        <Modal title={dialog.kind === 'add' ? 'Add user' : 'Edit user'} onClose={close}>
          <form className="st-form" onSubmit={save}>
            <PhotoPick seed={(form.id || '') + form.name} photo={form.photo} onChange={(ph) => setForm((f) => ({ ...f, photo: ph }))} />
            <label className="st-field"><span>Full name</span><input value={form.name} onChange={set('name')} required autoFocus /></label>
            <label className="st-field"><span>Email</span><input type="email" value={form.email} onChange={set('email')} required /></label>
            <label className="st-field"><span>Phone</span><input value={form.phone || ''} onChange={set('phone')} placeholder="+966" /></label>
            <div className="st-field"><span>Role</span>
              <div className="st-options">
                {[['manager', 'Branch manager', 'Sees and handles alerts only for the branches you pick.'], ['admin', 'Admin', 'Sees every branch. Can add branches, cameras and users.']].map(([k, t, d]) => (
                  <label key={k} className={'st-opt' + (form.role === k ? ' on' : '')}><input type="radio" name="role" checked={form.role === k} onChange={() => setForm((f) => ({ ...f, role: k }))} /><span><b>{t}</b><em>{d}</em></span></label>
                ))}
              </div>
            </div>
            {form.role === 'manager' && <div className="st-field"><span>Branch access</span><BranchPicker value={form.branches} onChange={(b) => setForm((f) => ({ ...f, branches: b }))} /></div>}
            {dialog.kind === 'add' && <p className="st-hint">They get an email with a link to set their own password.</p>}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" type="submit">{dialog.kind === 'add' ? 'Send invite' : 'Save'}</button></div>
          </form>
        </Modal>
      )}

      {dialog && dialog.kind === 'reset' && (
        <Modal title={`Reset password for ${dialog.u.name}`} onClose={close}>
          <form className="st-form" onSubmit={doReset}>
            <div className="st-options">
              {[['link', 'Send a reset link', `They set a new password from ${dialog.u.email}.`], ['temp', 'Give a temporary password', 'They must change it when they log in.'], ['set', 'Set a new password', 'You type it now and tell them.']].map(([k, t, d]) => (
                <label key={k} className={'st-opt' + (form.how === k ? ' on' : '')}><input type="radio" name="how" checked={form.how === k} onChange={() => setForm((f) => ({ ...f, how: k }))} /><span><b>{t}</b><em>{d}</em></span></label>
              ))}
            </div>
            {form.how === 'temp' && <div className="st-temp"><code>{form.temp}</code><button type="button" onClick={() => setForm((f) => ({ ...f, temp: makeTemp() }))}>New one</button></div>}
            {form.how === 'set' && <>
              <PasswordField id="u-new" label="New password" value={form.next} onChange={(v) => setForm((f) => ({ ...f, next: v }))} autoComplete="new-password" />
              <Rules value={form.next} />
              <PasswordField id="u-again" label="Type it again" value={form.again} onChange={(v) => setForm((f) => ({ ...f, again: v }))} autoComplete="new-password" />
            </>}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" type="submit">{form.how === 'link' ? 'Send link' : form.how === 'temp' ? 'Copy and reset' : 'Set password'}</button></div>
          </form>
        </Modal>
      )}

      {dialog && dialog.kind === 'remove' && (
        <Modal title={`Remove ${dialog.u.name}?`} onClose={close}
          actions={<><button className="btn" onClick={close}>Cancel</button><button className="btn primary st-danger" onClick={() => remove(dialog.u)}>Remove</button></>}>
          <p className="t14 muted">They are signed out and can no longer log in. Their past activity stays in the log.</p>
        </Modal>
      )}
    </div>
  )
}
