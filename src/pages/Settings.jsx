import { useState } from 'react'
import { useStore } from '../data/store.jsx'
import Avatar from '../components/Avatar.jsx'
import { PasswordField, Rules, checks } from '../components/userParts.jsx'

export default function Settings() {
  const { profile, setProfile, setUser, changeOwnPassword, toast, logActivity } = useStore()
  const [me, setMe] = useState(profile)
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [pwErr, setPwErr] = useState('')

  const saveProfile = (e) => {
    e.preventDefault()
    setProfile(me); setUser((u) => (u ? { ...u, name: me.name, email: me.email } : u)); toast('Profile saved')
    logActivity({ kind: 'user', text: 'Updated their own profile', where: 'Settings' })
  }
  const savePassword = (e) => {
    e.preventDefault()
    if (pw.next !== pw.again) return setPwErr('The two new passwords do not match.')
    if (!checks(pw.next).every(([, ok]) => ok)) return setPwErr('Pick a stronger password.')
    const err = changeOwnPassword(pw.cur, pw.next)
    if (err) return setPwErr(err)
    setPw({ cur: '', next: '', again: '' }); setPwErr(''); toast('Your password was changed. Use it next time you log in.')
    logActivity({ kind: 'user', text: 'Changed their own password', where: 'Settings' })
  }

  return (
    <div className="st">
      <header className="vd-head">
        <div><h1>Settings</h1><p>Your profile and your password.</p></div>
      </header>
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
    </div>
  )
}
