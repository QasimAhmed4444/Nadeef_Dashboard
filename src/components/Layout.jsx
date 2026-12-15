import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { Icon, Logo } from './ui.jsx'
import Avatar from './Avatar.jsx'

const items = [
  ['overview', 'Dashboard', '/'],
  ['live', 'Live Cameras', '/videos'],
  ['bell', 'Alerts', '/alerts'],
  ['admin', 'Admin', '/admin'],
  ['user', 'Users', '/users'],
  ['settings', 'Settings', '/settings'],
]

export default function Layout() {
  const { user, logout, review, toast, profile } = useStore()
  const nav = useNavigate()
  const [menu, setMenu] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  // Phone/tablet menu closes whenever the page changes.
  useEffect(() => { setDrawer(false); setMenu(false) }, [loc.pathname, loc.search])
  useEffect(() => {
    if (!drawer) return
    const esc = (e) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [drawer])
  const pfRef = useRef(null)
  useEffect(() => {
    if (!menu) return
    const close = (e) => { if (pfRef.current && !pfRef.current.contains(e.target)) setMenu(false) }
    const esc = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [menu])
  return (
    <div className={'app' + (drawer ? ' drawer-open' : '')}>
      <header className="topbar">
        <button className="tb-menu" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <NavLink to="/" className="tb-logo" aria-label="Vertexa"><img src="./vertexa-logo.png" alt="Vertexa" /></NavLink>
        <Avatar seed="admin-self" photo={profile.photo} size={32} alt={profile.name} />
      </header>
      {drawer && <div className="nav-shade" onClick={() => setDrawer(false)} />}
      <nav className="sidebar" aria-label="Main">
        <button className="nav-close" aria-label="Close menu" onClick={() => setDrawer(false)}><Icon name="x" size={18} /></button>
        <NavLink to="/" className="brand" aria-label="Vertexa"><img className="brand-logo" src="./vertexa-logo.png" alt="Vertexa" /></NavLink>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map(([icon, label, to]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <Icon name={icon} /><span style={{ flex: 1 }}>{label}</span>
              {icon === 'review' && review.length > 0 && <span className="chip" style={{ color: 'var(--purple)', background: 'var(--purple-soft)' }}>{review.length}</span>}
            </NavLink>
          ))}
        </div>
        <div className="pf" ref={pfRef}>
          {menu && (
            <div className="pf-menu" role="menu">
              <button role="menuitem" onClick={() => { setMenu(false); nav('/settings?tab=profile') }}><Icon name="user" size={16} />My profile</button>
              <button role="menuitem" className="out" onClick={() => { setMenu(false); logout(); nav('/login') }}><Icon name="logout" size={16} />Log out</button>
            </div>
          )}
          <button className={'pf-btn' + (menu ? ' on' : '')} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Avatar seed="admin-self" photo={profile.photo} size={34} alt={profile.name} />
            <span className="pf-tx"><b>{user?.name}</b><em>{user?.email}</em></span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M7 15l5-5l5 5" /></svg>
          </button>
        </div>
      </nav>
      <main className="main"><Outlet /></main>
    </div>
  )
}
