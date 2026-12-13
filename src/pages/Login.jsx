import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { DEMO_LOGIN } from '../data/seed.js'
import { Logo } from '../components/ui.jsx'

// Put the client's logo at public/client-logo.png to show it in the yellow panel.
function ClientLogo() {
  const [missing, setMissing] = useState(false)
  if (missing) {
    return (
      <div className="client-logo fallback">
        <Logo light />
        <span>Nadeef</span>
      </div>
    )
  }
  return <img className="client-logo" src="./client-logo.png" alt="Restaurant logo" onError={() => setMissing(true)} />
}

const FEATURES = [
  ['Gloves', <path key="g" d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5a1.5 1.5 0 0 1 3 0v8M17 9.5a1.5 1.5 0 0 1 3 0V14a8 8 0 0 1-8 8h-1a7 7 0 0 1-5.6-2.8L2.6 15.5a1.6 1.6 0 0 1 2.4-2.1L8 16" />],
  ['Mask', <path key="m" d="M3 8c3-2 6-3 9-3s6 1 9 3v4c0 4-4 7-9 7s-9-3-9-7zM3 10H1.5M21 10h1.5M7 10h10M7 13.5h10" />],
  ['Hairnet', <path key="h" d="M4 17a8 8 0 0 1 16 0v1H4zM8 18v-4a4 4 0 0 1 8 0v4M4 14l16 0M6 10l12 0M12 9v9" />],
]

export default function Login() {
  const { user, login } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  if (user) return <Navigate to="/" replace />

  const submit = (e) => {
    e.preventDefault()
    if (login(email, password)) nav('/')
    else setError("That email and password don't match. Try the demo account below.")
  }
  const demo = () => { setEmail(DEMO_LOGIN.email); setPassword(DEMO_LOGIN.password); setError('') }

  return (
    <div className="auth3">
      <section className="showcase" aria-label="What Nadeef does">
        <div className="yellow">
          <ClientLogo />
          <h1>Your kitchen cameras, now checking every glove, mask and hairnet.</h1>
          <ul className="feat">
            {FEATURES.map(([label, icon]) => (
              <li key={label}>
                <span>{label}</span>
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
              </li>
            ))}
          </ul>
        </div>
        <div className="photo">
          <img src="./kitchen-cctv.jpg" alt="CCTV view of a restaurant cooking line. Each cook has a green box with the share of time their gloves, mask and hairnet were worn, between 94% and 100%." />
        </div>
      </section>

      <section className="login-col">
        <div className="brand big"><Logo />Nadeef</div>
        <form onSubmit={submit} noValidate className="login-card">
          <div className="form-head">
            <h2>Log in to your kitchens</h2>
            <p>Use the account your company admin set up for you.</p>
          </div>
          <label className="stack-field">Email
            <input type="email" autoComplete="username" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} required />
          </label>
          <label className="stack-field">
            <span className="between" style={{ alignItems: 'center' }}>Password
              <button type="button" className="link-btn" style={{ padding: 0, fontSize: 14 }} onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </span>
            <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} required />
          </label>
          {error && <p role="alert" className="auth-error">{error}</p>}
          <button className="btn primary login-btn" type="submit">Log in</button>
          <div className="demo">
            <div><strong>Demo account</strong><span>{DEMO_LOGIN.email}</span><span>Password: {DEMO_LOGIN.password}</span></div>
            <button type="button" className="btn" onClick={demo}>Fill demo login</button>
          </div>
        </form>
      </section>
    </div>
  )
}
