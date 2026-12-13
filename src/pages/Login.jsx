import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { LABELS, DEMO_LOGIN } from '../data/seed.js'
import { Logo } from '../components/ui.jsx'

export default function Login() {
  const { user, login } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  if (user) return <Navigate to="/" replace />

  const submit = (e) => {
    e.preventDefault()
    if (login(email, password)) nav('/')
    else setError('That email and password do not match. Use the demo login below.')
  }
  const group = (title, keys) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 16 }}>
      <span className="t14" style={{ color: '#B9C2C9' }}>{title}</span>
      {keys.map((k) => <span key={k} style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="sq" style={{ width: 18, height: 18, borderColor: LABELS[k].color }} />{LABELS[k].name}</span>)}
    </div>
  )

  return (
    <div className="login">
      <section>
        <div className="brand" style={{ padding: 0 }}><Logo />Nadeef</div>
        <form onSubmit={submit} style={{ margin: 'auto 0', maxWidth: 420, width: '100%', alignSelf: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h1 style={{ fontSize: 32 }}>Sign in</h1>
            <p className="muted" style={{ fontSize: 15 }}>Use the email and password your administrator gave you.</p>
          </div>
          <label className="stack-field">Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="stack-field">Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <p role="alert" className="t14" style={{ color: 'var(--red)' }}>{error}</p>}
          <button className="btn primary" type="submit" style={{ minHeight: 48, fontSize: 15 }}>Sign in</button>
          <div style={{ background: 'var(--green-soft)', borderRadius: 10, padding: '12px 14px', fontSize: 13, lineHeight: 1.6 }}>
            <strong>Demo login</strong><br />Email: {DEMO_LOGIN.email}<br />Password: {DEMO_LOGIN.password}
            <br /><button type="button" className="link-btn" style={{ padding: 0, fontSize: 13 }} onClick={() => { setEmail(DEMO_LOGIN.email); setPassword(DEMO_LOGIN.password) }}>Fill it in for me</button>
          </div>
        </form>
        <span className="t14 muted">Kitchen hygiene, seen frame by frame</span>
      </section>
      <section className="dark-side">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 560 }}>
          <h2 style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>Every box the model draws, coloured by what it found</h2>
          <p style={{ fontSize: 16, lineHeight: 1.5, color: '#B9C2C9' }}>Protective gear in cool colours, problems in warm ones: the same idea as the colour codes in your kitchen.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40 }}>
          {group('Worn correctly', ['cap', 'chefHat', 'glove', 'hairnet', 'mask'])}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {group('Needs attention', ['maskWrong', 'noGlove', 'noHairnet', 'noMask'])}
            {group('Unsure', ['unsure'])}
          </div>
        </div>
      </section>
    </div>
  )
}
