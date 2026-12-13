import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { DEMO_LOGIN, LABELS } from '../data/seed.js'
import { Logo } from '../components/ui.jsx'
import KitchenScene from '../components/KitchenScene.jsx'

const GROUPS = [
  { title: 'Worn right', note: 'cool colours', keys: ['cap', 'chefHat', 'glove', 'hairnet', 'mask'] },
  { title: 'Needs a look', note: 'warm colours', keys: ['maskWrong', 'noGlove', 'noHairnet', 'noMask'] },
  { title: 'Not sure yet', note: 'purple', keys: ['unsure'] },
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
    else setError("That email and password don't match. Try the demo login below.")
  }
  const demo = () => { setEmail(DEMO_LOGIN.email); setPassword(DEMO_LOGIN.password); setError('') }

  return (
    <div className="auth">
      <section className="auth-hero">
        <KitchenScene />
        <div className="hero-copy">
          <span className="hero-tag">AI hygiene checks for F&amp;B kitchens</span>
          <h1>Your kitchen cameras, now checking every glove, mask and hairnet.</h1>
          <p>Nadeef watches CCTV footage from your kitchens and shows managers exactly who slipped, what was missing and when it happened.</p>
        </div>
      </section>

      <section className="auth-side">
        <div className="brand"><Logo />Nadeef</div>

        <form onSubmit={submit} noValidate className="auth-card">
          <div className="form-head">
            <h2>Log in to your kitchens</h2>
            <p>Use the account your company admin set up for you.</p>
          </div>
          <label className="stack-field">Email
            <input type="email" autoComplete="username" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} required />
          </label>
          <label className="stack-field">
            <span className="between" style={{ alignItems: 'center' }}>Password
              <button type="button" className="link-btn" style={{ padding: 0, fontSize: 13 }} onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </span>
            <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} required />
          </label>
          {error && <p role="alert" className="auth-error">{error}</p>}
          <button className="btn primary" type="submit" style={{ minHeight: 50, fontSize: 16 }}>Log in</button>

          <div className="demo">
            <div><strong>Demo account</strong><span>{DEMO_LOGIN.email}</span><span>Password: {DEMO_LOGIN.password}</span></div>
            <button type="button" className="btn sm" onClick={demo}>Fill demo login</button>
          </div>
        </form>

        <div className="legend">
          <h3>What the box colours mean</h3>
          <p>Every box the AI draws on a cook is coloured by what it saw, like the colour codes on your kitchen boards.</p>
          <div className="legend-grid">
            {GROUPS.map((g) => (
              <div key={g.title} className="legend-col">
                <span className="legend-title">{g.title} <em>{g.note}</em></span>
                {g.keys.map((k) => (
                  <span key={k} className="legend-item"><span className="sq" style={{ borderColor: LABELS[k].color, background: LABELS[k].color + '22' }} />{LABELS[k].name}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
