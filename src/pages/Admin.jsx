import { useState } from 'react'
import { useStore } from '../data/store.jsx'
import { Icon, Modal, StatusChip } from '../components/ui.jsx'

function Section({ title, sub, action, children }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div><h2 style={{ fontSize: 19 }}>{title}</h2><p className="t14 muted" style={{ marginTop: 4 }}>{sub}</p></div>
        {action}
      </div>
      <div className="card flush"><div className="tbl-wrap">{children}</div></div>
    </section>
  )
}

export default function Admin() {
  const { companies, setCompanies, admins, setAdmins, toast } = useStore()
  const [openId, setOpenId] = useState(companies[0]?.id)
  const [dialog, setDialog] = useState(null) // {kind, data}
  const [form, setForm] = useState({})
  const company = companies.find((c) => c.id === openId)

  const updateCompany = (fn) => setCompanies((cs) => cs.map((c) => (c.id === openId ? fn(c) : c)))
  const open = (kind, init = {}) => { setForm(init); setDialog(kind) }
  const close = () => setDialog(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const save = (e) => {
    e.preventDefault()
    if (dialog === 'company') {
      const id = 'c' + Date.now()
      setCompanies((cs) => [...cs, { id, name: form.name, branches: [], users: [] }]); setOpenId(id); toast('Company added')
    } else if (dialog === 'camera') {
      updateCompany((c) => {
        const branches = c.branches.some((b) => b.name === form.branch)
          ? c.branches.map((b) => (b.name === form.branch ? { ...b, cameras: [...b.cameras, { name: form.name, area: form.area }] } : b))
          : [...c.branches, { name: form.branch, cameras: [{ name: form.name, area: form.area }] }]
        return { ...c, branches }
      }); toast('Camera added')
    } else if (dialog === 'editCamera') {
      updateCompany((c) => ({ ...c, branches: c.branches.map((b) => (b.name === form.branch ? { ...b, cameras: b.cameras.map((cam) => (cam.name === form.orig ? { name: form.name, area: form.area } : cam)) } : b)) })); toast('Camera saved')
    } else if (dialog === 'user') {
      updateCompany((c) => ({ ...c, users: [...c.users, { email: form.email, role: form.role || 'Manager', status: 'Invited' }] })); toast('Invite sent to ' + form.email)
    } else if (dialog === 'admin') {
      setAdmins((a) => [...a, { email: form.email, status: 'Active' }]); toast('Administrator added')
    }
    close()
  }

  const cams = company ? company.branches.flatMap((b) => b.cameras.map((c) => ({ ...c, branch: b.name }))) : []
  const activeUsers = (c) => c.users.filter((u) => u.status === 'Active').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <header><h1>Admin</h1><p className="sub muted" style={{ marginTop: 6 }}>Companies, their branches and cameras, and who can sign in. Each company only sees its own videos. All data stays on the server in Riyadh.</p></header>

      <Section title="Companies" sub="Click a company to manage its branches, cameras and users." action={<button className="btn primary sm" onClick={() => open('company')}><Icon name="plus" size={16} />Add company</button>}>
        <table className="tbl" style={{ minWidth: 600 }}>
          <thead><tr><th style={{ width: '40%' }}>Company</th><th className="right" style={{ width: '15%' }}>Branches</th><th className="right" style={{ width: '15%' }}>Cameras</th><th className="right" style={{ width: '15%' }}>Active users</th><th style={{ width: '15%' }}></th></tr></thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className={'clickable' + (c.id === openId ? ' sel' : '')} onClick={() => setOpenId(c.id)}>
                <th scope="row">{c.name}{c.id === openId && <span className="t12" style={{ color: 'var(--green)', fontWeight: 500 }}> · open below</span>}</th>
                <td className="right">{c.branches.length}</td>
                <td className="right">{c.branches.reduce((s, b) => s + b.cameras.length, 0)}</td>
                <td className="right">{activeUsers(c)}</td>
                <td className="right"><Icon name="chevron" size={16} style={{ color: 'var(--muted)' }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {company && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, borderLeft: '3px solid var(--green)', paddingLeft: 20 }}>
          <span className="section-label" style={{ color: 'var(--green)', fontWeight: 600 }}>{company.name}</span>
          <Section title="Branches and cameras" sub="Kitchen areas will let you set rules by place later, such as gloves at the prep table." action={<button className="btn sm" onClick={() => open('camera', { branch: company.branches[0]?.name || '', name: '', area: '' })}><Icon name="plus" size={16} />Add camera</button>}>
            <table className="tbl" style={{ minWidth: 600 }}>
              <thead><tr><th style={{ width: '22%' }}>Branch</th><th style={{ width: '22%' }}>Camera</th><th style={{ width: '22%' }}>Kitchen area</th><th style={{ width: '18%' }}>Live feed</th><th style={{ width: '16%' }}></th></tr></thead>
              <tbody>
                {cams.length === 0 && <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 24 }}>No cameras yet. Add the first one.</td></tr>}
                {cams.map((c) => (
                  <tr key={c.branch + c.name}>
                    <th scope="row">{c.branch}</th><td>{c.name}</td><td className="muted">{c.area || '—'}</td><td><StatusChip status="Uploads only" /></td>
                    <td className="right"><button className="link-btn" onClick={() => open('editCamera', { branch: c.branch, orig: c.name, name: c.name, area: c.area })}>Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
          <Section title="Users" sub="People at this company who can sign in and see its videos." action={<button className="btn sm" onClick={() => open('user', { email: '', role: 'Manager' })}><Icon name="plus" size={16} />Invite user</button>}>
            <table className="tbl" style={{ minWidth: 600 }}>
              <thead><tr><th style={{ width: '40%' }}>Email</th><th style={{ width: '20%' }}>Role</th><th style={{ width: '15%' }}>Status</th><th style={{ width: '25%' }}></th></tr></thead>
              <tbody>
                {company.users.length === 0 && <tr><td colSpan={4} className="muted" style={{ textAlign: 'center', padding: 24 }}>No users yet.</td></tr>}
                {company.users.map((u) => (
                  <tr key={u.email}>
                    <th scope="row" style={{ fontWeight: 500 }}>{u.email}</th><td>{u.role}</td><td><StatusChip status={u.status} /></td>
                    <td className="right">
                      {u.status === 'Invited' && <button className="link-btn" onClick={() => toast('Invite sent again')}>Resend invite</button>}
                      <button className="link-btn" onClick={() => { updateCompany((c) => ({ ...c, users: c.users.filter((x) => x.email !== u.email) })); toast('User removed') }}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        </div>
      )}

      <Section title="Administrators" sub="Administrators see every company and manage this area." action={<button className="btn sm" onClick={() => open('admin', { email: '' })}><Icon name="plus" size={16} />Add administrator</button>}>
        <table className="tbl" style={{ minWidth: 560 }}>
          <thead><tr><th style={{ width: '45%' }}>Email</th><th style={{ width: '20%' }}>Status</th><th style={{ width: '35%' }}></th></tr></thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.email}>
                <th scope="row" style={{ fontWeight: 500 }}>{a.email}{a.you && <span className="t12 muted"> · you</span>}</th>
                <td><StatusChip status={a.status} /></td>
                <td className="right">
                  <button className="link-btn" onClick={() => toast('Password reset link sent to ' + a.email)}>Reset password</button>
                  {!a.you && <button className="link-btn" onClick={() => { setAdmins((as) => as.map((x) => (x.email === a.email ? { ...x, status: x.status === 'Active' ? 'Disabled' : 'Active' } : x))); toast(a.status === 'Active' ? 'Disabled' : 'Enabled') }}>{a.status === 'Active' ? 'Disable' : 'Enable'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {dialog && (
        <Modal title={{ company: 'Add company', camera: 'Add camera', editCamera: 'Edit camera', user: 'Invite user', admin: 'Add administrator' }[dialog]} onClose={close}>
          <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {dialog === 'company' && <label className="stack-field">Company name<input required autoFocus value={form.name || ''} onChange={set('name')} /></label>}
            {(dialog === 'camera' || dialog === 'editCamera') && <>
              <label className="stack-field">Branch<input required value={form.branch} onChange={set('branch')} disabled={dialog === 'editCamera'} placeholder="e.g. Taiba Center" /></label>
              <label className="stack-field">Camera name<input required autoFocus value={form.name} onChange={set('name')} placeholder="e.g. Camera 5" /></label>
              <label className="stack-field">Kitchen area<input value={form.area} onChange={set('area')} placeholder="e.g. Prep table" /></label>
            </>}
            {(dialog === 'user' || dialog === 'admin') && <label className="stack-field">Email<input type="email" required autoFocus value={form.email} onChange={set('email')} /></label>}
            {dialog === 'user' && <label className="stack-field">Role<select value={form.role} onChange={set('role')}><option>Manager</option><option>Viewer</option></select></label>}
            <div className="actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={close}>Cancel</button>
              <button type="submit" className="btn primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
