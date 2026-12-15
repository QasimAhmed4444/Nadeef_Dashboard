import { useState } from 'react'
import { CITIES, BRANCHES } from '../data/analytics.js'
import Avatar from './Avatar.jsx'

// Small pieces shared by the Users and Settings pages.
export const lastLogin = (t) => {
  if (!t) return { main: 'Never', sub: 'Invite not opened' }
  const d = new Date(t)
  const day = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const mins = Math.round((Date.now() - t) / 60000)
  const rel = mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} days ago`
  return { main: `${day}, ${time}`, sub: rel }
}

export function PhotoPick({ seed, photo, onChange }) {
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

export const initials = (n) => n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
export const branchName = (id) => BRANCHES.find((b) => b.id === id)?.name || id

// Simple rules so a reset password is not too weak.
export function checks(p) {
  return [
    ['At least 8 characters', p.length >= 8],
    ['A number', /\d/.test(p)],
    ['A capital letter', /[A-Z]/.test(p)],
  ]
}
export function makeTemp() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', b = 'abcdefghijkmnpqrstuvwxyz', d = '23456789'
  const pick = (s) => s[Math.floor(Math.random() * s.length)]
  return pick(a) + Array.from({ length: 6 }, () => pick(b)).join('') + pick(d) + pick(d) + pick(a)
}

export function PasswordField({ label, value, onChange, autoComplete, id }) {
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

export function Rules({ value }) {
  return (
    <ul className="st-rules">
      {checks(value).map(([t, ok]) => <li key={t} className={ok ? 'ok' : ''}><span>{ok ? '✓' : '•'}</span>{t}</li>)}
    </ul>
  )
}

export function BranchPicker({ value, onChange }) {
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

