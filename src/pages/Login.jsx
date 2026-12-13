import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { DEMO_LOGIN } from '../data/seed.js'
import { Logo } from '../components/ui.jsx'

// A drawn camera frame: two cooks, the boxes the model puts around their gear.
function CameraScene() {
  return (
    <div className="cam" aria-hidden="true">
      <div className="cam-floor" />
      <div className="cam-counter" />
      <div className="cook c1"><span className="head" /><span className="body" /></div>
      <div className="cook c2"><span className="head" /><span className="body" /></div>

      <div className="bx person b-p1"><em>P1</em></div>
      <div className="bx b-net" style={{ '--c': '#2DD4BF' }}><em>Hairnet</em></div>
      <div className="bx b-mask1" style={{ '--c': '#60A5FA' }}><em>Mask</em></div>
      <div className="bx b-glove1" style={{ '--c': '#4ADE80' }}><em>Glove</em></div>

      <div className="bx person b-p2"><em>P2</em></div>
      <div className="bx b-cap" style={{ '--c': '#FACC15' }}><em>Cap</em></div>
      <div className="bx b-mask2" style={{ '--c': '#FB923C' }}><em>Mask under nose</em></div>
      <div className="bx bad b-glove2" style={{ '--c': '#F97316' }}><em>No glove · P2</em></div>

      <span className="rec"><i />Camera 01 · prep line</span>
      <span className="flag"><b>1 moment to check</b>No glove, 0:09 to 0:13</span>
    </div>
  )
}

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
    else setError("We couldn't find that email and password together. Check both and try again.")
  }

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="brand light"><Logo light />Nadeef</div>
        <div className="hero-copy">
          <h1>Every glove, mask and hairnet, checked for you.</h1>
          <p>Nadeef reads your kitchen camera footage and lines up the moments worth a second look, so you don't have to watch hours of video.</p>
        </div>
        <CameraScene />
        <ul className="facts">
          <li><b>3 seconds</b>A slip has to last before it counts</li>
          <li><b>9 checks</b>Gloves, masks, hair covers and more</li>
          <li><b>In Saudi Arabia</b>Where your footage is stored</li>
        </ul>
      </section>

      <section className="auth-form">
        <form onSubmit={submit} noValidate>
          <div className="form-head">
            <h2>Welcome back</h2>
            <p>Sign in to see what your cameras caught.</p>
          </div>

          <label className="stack-field">Work email
            <input type="email" autoComplete="username" placeholder="you@restaurant.com" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} required />
          </label>
          <label className="stack-field">
            <span className="between" style={{ alignItems: 'center' }}>Password
              <button type="button" className="link-btn" style={{ padding: 0, fontSize: 13 }} onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </span>
            <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} required />
          </label>
          <label className="keep"><input type="checkbox" defaultChecked />Keep me signed in on this device</label>

          {error && <p role="alert" className="auth-error">{error}</p>}
          <button className="btn primary" type="submit" style={{ minHeight: 50, fontSize: 16 }}>Open dashboard</button>
          <p className="t13 muted" style={{ lineHeight: 1.5 }}>Can't get in? Your company's admin can send you a new password.</p>

          <div className="demo">
            <div><strong>Trying it out?</strong><span>{DEMO_LOGIN.email} · {DEMO_LOGIN.password}</span></div>
            <button type="button" className="btn sm" onClick={() => { setEmail(DEMO_LOGIN.email); setPassword(DEMO_LOGIN.password); setError('') }}>Use demo login</button>
          </div>
        </form>
        <p className="auth-foot">Nadeef · hygiene checks for restaurant kitchens</p>
      </section>
    </div>
  )
}
