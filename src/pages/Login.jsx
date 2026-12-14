import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { DEMO_LOGIN } from '../data/seed.js'

export default function Login() {
  const { user, login } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState(DEMO_LOGIN.email) // demo: filled in for now
  const [password, setPassword] = useState(DEMO_LOGIN.password)
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  if (user) return <Navigate to="/" replace />

  const submit = (e) => {
    e.preventDefault()
    if (login(email, password)) nav('/')
    else setError("That email and password don't match. Try the demo account below.")
  }

  return (
    <div className="auth3">
      <section className="showcase" aria-label="Kitchen camera view">
        <div className="photo">
          <img src="./kitchen-cctv.jpg" alt="CCTV view of a restaurant cooking line. Each cook has a green box with the share of time their gloves, mask and hairnet were worn, between 94% and 100%." />
        </div>
      </section>

      <section className="login-col">
        <img className="vx-logo" src="./vertexa-logo.png" alt="Vertexa" />
        <form onSubmit={submit} noValidate className="login-card">
          <div className="form-head">
            <h2>Welcome back</h2>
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
        </form>
      </section>
    </div>
  )
}
