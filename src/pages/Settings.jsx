import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { Icon, Modal } from '../components/ui.jsx'
import { CITIES, BRANCHES } from '../data/analytics.js'
import Avatar from '../components/Avatar.jsx'

const lastLogin = (t) => {
  if (!t) return { main: 'Never', sub: 'Invite not opened' }
  const d = new Date(t)
  const day = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const mins = Math.round((Date.now() - t) / 60000)
  const rel = mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} days ago`
  return { main: `${day}, ${time}`, sub: rel }
}

function PhotoPick({ seed, photo, onChange }) {
  return (
    <div className="st-photo">
      <Avatar seed={seed || 'new'} photo={photo} size={56} />
      <div>
        <label className="st-upload">Upload photo<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(URL.createObjectURL(f)) }} /></label>
        {photo && <button type="button" className="st-link" onClick={() => onChange(null)}>Remove</button>}
        <em>JPG or PNG, square works best.</em>
      </div>
    </div>
  )
}

const initials = (n) => n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
const branchName = (id) => BRANCHES.find((b) => b.id === id)?.name || id

// Simple rules so a reset password is not too weak.
function checks(p) {
  return [
    ['At least 8 characters', p.length >= 8],
    ['A number', /\d/.test(p)],
    ['A capital letter', /[A-Z]/.test(p)],
  ]
}
function makeTemp() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', b = 'abcdefghijkmnpqrstuvwxyz', d = '23456789'
  const pick = (s) => s[Math.floor(Math.random() * s.length)]
  return pick(a) + Array.from({ length: 6 }, () => pick(b)).join('') + pick(d) + pick(d) + pick(a)
}

function PasswordField({ label, value, onChange, autoComplete, id }) {
  const [show, setShow] = useState(false)
  return (
    <label className="st-field" htmlFor={id}>
      <span>{label}</span>
      <div className="st-pass">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
      </div>
    </label>
  )
}

function Rules({ value }) {
  return (
    <ul className="st-rules">
      {checks(value).map(([t, ok]) => <li key={t} className={ok ? 'ok' : ''}><span>{ok ? '✓' : '•'}</span>{t}</li>)}
    </ul>
  )
}

function BranchPicker({ value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  const toggleCity = (c) => {
    const ids = c.branches.map((b) => b.id)
    const all = ids.every((id) => value.includes(id))
    onChange(all ? value.filter((x) => !ids.includes(x)) : [...new Set([...value, ...ids])])
  }
  return (
    <div className="st-branches">
      {CITIES.map((c) => {
        const ids = c.branches.map((b) => b.id)
        const all = ids.every((id) => value.includes(id))
        return (
          <div key={c.id} className="st-city">
            <label className="st-city-head"><input type="checkbox" checked={all} onChange={() => toggleCity(c)} /><b>{c.name}</b><em>all branches</em></label>
            <div className="st-chips">
              {c.branches.map((b) => (
                <label key={b.id} className={'st-chip' + (value.includes(b.id) ? ' on' : '')}>
                  <input type="checkbox" checked={value.includes(b.id)} onChange={() => toggle(b.id)} />{b.name}
                </label>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Settings() {
  const { profile, setProfile, setUser, managers, setManagers, changeOwnPassword, toast } = useStore()
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') === 'profile' ? 'profile' : 'managers')
  const [me, setMe] = useState(profile)
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [pwErr, setPwErr] = useState('')
  const [dialog, setDialog] = useState(null) // {kind: 'add'|'edit'|'reset'|'remove', m}
  const [form, setForm] = useState({})
  const [q, setQ] = useState('')

  const saveProfile = (e) => {
    e.preventDefault()
    setProfile(me); setUser((u) => (u ? { ...u, name: me.name, email: me.email } : u)); toast('Profile saved')
  }
  const savePassword = (e) => {
    e.preventDefault()
    if (pw.next !== pw.again) return setPwErr('The two new passwords do not match.')
    if (!checks(pw.next).every(([, ok]) => ok)) return setPwErr('Pick a stronger password.')
    const err = changeOwnPassword(pw.cur, pw.next)
    if (err) return setPwErr(err)
    setPw({ cur: '', next: '', again: '' }); setPwErr(''); toast('Your password was changed. Use it next time you log in.')
  }

  const open = (kind, m) => {
    setForm(kind === 'add' ? { name: '', email: '', phone: '', photo: null, branches: [], invite: true } : kind === 'reset' ? { how: 'link', temp: makeTemp(), next: '', again: '' } : { ...m })
    setDialog({ kind, m })
  }
  const close = () => setDialog(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const saveManager = (e) => {
    e.preventDefault()
    if (!form.branches.length) return toast('Give the manager at least one branch')
    if (dialog.kind === 'add') {
      setManagers((ms) => [...ms, { id: 'm' + Date.now(), name: form.name, email: form.email, phone: form.phone, photo: form.photo || null, branches: form.branches, status: 'Invited', lastAt: null }])
      toast(`${form.name} added. An invite email will be sent.`)
    } else {
      setManagers((ms) => ms.map((x) => (x.id === form.id ? { ...x, name: form.name, email: form.email, phone: form.phone, photo: form.photo || null, branches: form.branches } : x)))
      toast('Manager saved')
    }
    close()
  }
  const doReset = (e) => {
    e.preventDefault()
    const m = dialog.m
    if (form.how === 'set') {
      if (form.next !== form.again) return toast('The two passwords do not match')
      if (!checks(form.next).every(([, ok]) => ok)) return toast('Pick a stronger password')
      toast(`New password set for ${m.name}. They must change it at next login.`)
    } else if (form.how === 'temp') {
      navigator.clipboard?.writeText(form.temp).catch(() => {})
      toast(`Temporary password copied. Share it with ${m.name} privately.`)
    } else {
      toast(`Reset link sent to ${m.email}`)
    }
    close()
  }
  const toggleActive = (m) => {
    setManagers((ms) => ms.map((x) => (x.id === m.id ? { ...x, status: x.status === 'Disabled' ? 'Active' : 'Disabled' } : x)))
    toast(m.status === 'Disabled' ? `${m.name} can log in again` : `${m.name} can no longer log in`)
  }

  const shown = managers.filter((m) => `${m.name} ${m.email} ${m.branches.map(branchName).join(' ')}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="st">
      <header className="vd-head">
        <div><h1>Settings</h1><p>Your profile, your password, and who can see which branch.</p></div>
        <div className="lux-pills vd-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'managers'} className={tab === 'managers' ? 'on' : ''} onClick={() => setTab('managers')}>Branch managers</button>
          <button role="tab" aria-selected={tab === 'profile'} className={tab === 'profile' ? 'on' : ''} onClick={() => setTab('profile')}>My profile</button>
        </div>
      </header>

      {tab === 'managers' ? (
        <section className="st-card">
          <div className="st-card-head">
            <div><h2>Branch managers</h2><p>Each manager sees only the branches you give them.</p></div>
            <div className="st-tools">
              <label className="lv-search st-search"><Icon name="search" size={14} /><input placeholder="Search name, email or branch" value={q} onChange={(e) => setQ(e.target.value)} /></label>
              <button className="btn primary" onClick={() => open('add')}><Icon name="plus" size={16} />Add manager</button>
            </div>
          </div>
          <div className="tbl-wrap">
            <table className="st-table">
              <thead><tr><th style={{ width: '28%' }}>Manager</th><th style={{ width: '27%' }}>Branch access</th><th style={{ width: '10%' }}>Status</th><th style={{ width: '17%' }}>Last login</th><th style={{ width: '18%' }}></th></tr></thead>
              <tbody>
                {shown.map((m) => (
                  <tr key={m.id} className={m.status === 'Disabled' ? 'off' : ''}>
                    <td><div className="st-who"><Avatar seed={m.id + m.name} photo={m.photo} size={36} alt={m.name} /><span><b>{m.name}</b><em>{m.email}</em></span></div></td>
                    <td><div className="st-chips">{m.branches.map((id) => <span key={id} className="st-tag">{branchName(id)}</span>)}</div></td>
                    <td><span className={'st-status ' + m.status.toLowerCase()}>{m.status}</span></td>
                    <td><span className="st-when"><b>{lastLogin(m.lastAt).main}</b><em>{lastLogin(m.lastAt).sub}</em></span></td>
                    <td>
                      <div className="st-actions">
                        <button onClick={() => open('edit', m)} title="Edit name, photo and access"><Icon name="edit" size={14} />Edit</button>
                        <button onClick={() => open('reset', m)} title="Reset password"><Icon name="key" size={14} />Reset</button>
                        <button className="icon" onClick={() => open('remove', m)} aria-label={'Remove ' + m.name} title="Remove"><Icon name="trash" size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={5} className="st-muted" style={{ textAlign: 'center', padding: 24 }}>No manager matches.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="st-two">
          <form className="st-card" onSubmit={saveProfile}>
            <div className="st-card-head"><div><h2>My profile</h2><p>Shown in the sidebar and on reports.</p></div></div>
            <div className="st-me"><Avatar seed="admin-self" photo={me.photo} size={56} alt={me.name} /><div><b>{me.name}</b><em>{me.role}</em><label className="st-upload sm">Change photo<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setMe({ ...me, photo: URL.createObjectURL(f) }) }} /></label></div></div>
            <label className="st-field"><span>Full name</span><input value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} required /></label>
            <label className="st-field"><span>Email (used to log in)</span><input type="email" value={me.email} onChange={(e) => setMe({ ...me, email: e.target.value })} required /></label>
            <label className="st-field"><span>Phone</span><input value={me.phone} onChange={(e) => setMe({ ...me, phone: e.target.value })} /></label>
            <div className="st-foot"><button className="btn primary" type="submit">Save profile</button></div>
          </form>

          <form className="st-card" onSubmit={savePassword}>
            <div className="st-card-head"><div><h2>Change my password</h2><p>You will use the new one next time you log in.</p></div></div>
            <PasswordField id="pw-cur" label="Current password" value={pw.cur} onChange={(v) => setPw({ ...pw, cur: v })} autoComplete="current-password" />
            <PasswordField id="pw-new" label="New password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} autoComplete="new-password" />
            <Rules value={pw.next} />
            <PasswordField id="pw-again" label="Type the new password again" value={pw.again} onChange={(v) => setPw({ ...pw, again: v })} autoComplete="new-password" />
            {pwErr && <p className="st-err" role="alert">{pwErr}</p>}
            <div className="st-foot"><button className="btn primary" type="submit">Change password</button></div>
          </form>
        </div>
      )}

      {dialog && (dialog.kind === 'add' || dialog.kind === 'edit') && (
        <Modal title={dialog.kind === 'add' ? 'Add branch manager' : `Edit manager`} onClose={close}>
          <form className="st-form" onSubmit={saveManager}>
            <PhotoPick seed={(form.id || '') + form.name} photo={form.photo} onChange={(ph) => setForm((f) => ({ ...f, photo: ph }))} />
            <label className="st-field"><span>Full name</span><input value={form.name} onChange={set('name')} required autoFocus /></label>
            <label className="st-field"><span>Email</span><input type="email" value={form.email} onChange={set('email')} required /></label>
            <label className="st-field"><span>Phone</span><input value={form.phone} onChange={set('phone')} placeholder="+966" /></label>
            <div className="st-field"><span>Branch access</span><BranchPicker value={form.branches} onChange={(b) => setForm((f) => ({ ...f, branches: b }))} /></div>
            {dialog.kind === 'add' && <p className="st-hint">They get an email with a link to set their own password.</p>}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" type="submit">{dialog.kind === 'add' ? 'Add manager' : 'Save changes'}</button></div>
          </form>
        </Modal>
      )}

      {dialog && dialog.kind === 'reset' && (
        <Modal title={`Reset password for ${dialog.m.name}`} onClose={close}>
          <form className="st-form" onSubmit={doReset}>
            <div className="st-options">
              {[['link', 'Send a reset link', `They set a new password from ${dialog.m.email}.`], ['temp', 'Give a temporary password', 'They must change it when they log in.'], ['set', 'Set a new password', 'You type it now and tell them.']].map(([k, t, d]) => (
                <label key={k} className={'st-opt' + (form.how === k ? ' on' : '')}><input type="radio" name="how" checked={form.how === k} onChange={() => setForm((f) => ({ ...f, how: k }))} /><span><b>{t}</b><em>{d}</em></span></label>
              ))}
            </div>
            {form.how === 'temp' && (
              <div className="st-temp"><code>{form.temp}</code><button type="button" onClick={() => setForm((f) => ({ ...f, temp: makeTemp() }))}>New one</button></div>
            )}
            {form.how === 'set' && (
              <>
                <PasswordField id="mg-new" label="New password" value={form.next} onChange={(v) => setForm((f) => ({ ...f, next: v }))} autoComplete="new-password" />
                <Rules value={form.next} />
                <PasswordField id="mg-again" label="Type it again" value={form.again} onChange={(v) => setForm((f) => ({ ...f, again: v }))} autoComplete="new-password" />
              </>
            )}
            <div className="actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" type="submit">{form.how === 'link' ? 'Send link' : form.how === 'temp' ? 'Copy and reset' : 'Set password'}</button></div>
          </form>
        </Modal>
      )}

      {dialog && dialog.kind === 'remove' && (
        <Modal title={`Remove ${dialog.m.name}?`} onClose={close}
          actions={<>
            <button className="btn" onClick={() => { toggleActive(dialog.m); close() }}>{dialog.m.status === 'Disabled' ? 'Turn back on' : 'Just turn off login'}</button>
            <button className="btn primary st-danger" onClick={() => { setManagers((ms) => ms.filter((x) => x.id !== dialog.m.id)); toast(`${dialog.m.name} removed`); close() }}>Remove</button>
          </>}>
          <p className="t14 muted">They lose access to {dialog.m.branches.map(branchName).join(', ')}. You can add them again later.</p>
        </Modal>
      )}
    </div>
  )
}
