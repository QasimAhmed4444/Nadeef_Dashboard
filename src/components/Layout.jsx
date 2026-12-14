import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { Icon, Logo } from './ui.jsx'
import Avatar from './Avatar.jsx'

const items = [
  ['overview', 'Dashboard', '/'],
  ['live', 'Live Cameras', '/videos'],
  ['bell', 'Alerts', '/alerts'],
  ['admin', 'Admin', '/admin'],
]

export default function Layout() {
  const { user, logout, review, toast, profile } = useStore()
  const nav = useNavigate()
  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <NavLink to="/" className="brand" aria-label="Vertexa"><img className="brand-logo" src="./vertexa-logo.png" alt="Vertexa" /></NavLink>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map(([icon, label, to]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <Icon name={icon} /><span style={{ flex: 1 }}>{label}</span>
              {icon === 'review' && review.length > 0 && <span className="chip" style={{ color: 'var(--purple)', background: 'var(--purple-soft)' }}>{review.length}</span>}
            </NavLink>
          ))}
        </div>
        <div className="nav-bottom">
          <NavLink to="/settings" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}><Icon name="settings" /><span style={{ flex: 1 }}>Settings</span></NavLink>
          <button className="nav-link nav-out" onClick={() => { logout(); nav('/login') }}><Icon name="logout" /><span style={{ flex: 1 }}>Log out</span></button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 8px 0', borderTop: '1px solid var(--line-2)' }}>
          <Avatar seed="admin-self" photo={profile.photo} size={34} alt={profile.name} />
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
            <NavLink to="/settings" className="t14 ellipsis" style={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}>{user?.name}</NavLink>
            <span className="t12 muted ellipsis">{user?.email}</span>
          </div>
        </div>
      </nav>
      <main className="main"><Outlet /></main>
    </div>
  )
}
