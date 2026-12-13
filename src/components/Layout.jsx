import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useStore } from '../data/store.jsx'
import { Icon, Logo } from './ui.jsx'

const items = [
  ['overview', 'Overview', '/'],
  ['videos', 'Videos', '/videos'],
  ['problems', 'Problems', '/problems'],
  ['review', 'Review queue', '/review'],
  ['accuracy', 'Accuracy', '/accuracy'],
  ['admin', 'Admin', '/admin'],
]

export default function Layout() {
  const { user, logout, review, companies, companyId, setCompanyId, toast } = useStore()
  const nav = useNavigate()
  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <NavLink to="/" className="brand"><Logo />Nadeef</NavLink>
        <label className="stack-field" style={{ padding: '0 8px', fontSize: 12, color: 'var(--muted)', fontWeight: 400 }}>
          Company
          <select value={companyId} onChange={(e) => { setCompanyId(e.target.value); toast('Showing ' + companies.find((c) => c.id === e.target.value).name) }} style={{ minHeight: 40, fontSize: 14, fontWeight: 600, background: 'var(--bg)' }}>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map(([icon, label, to]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <Icon name={icon} /><span style={{ flex: 1 }}>{label}</span>
              {icon === 'review' && review.length > 0 && <span className="chip" style={{ color: 'var(--purple)', background: 'var(--purple-soft)' }}>{review.length}</span>}
            </NavLink>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="small-label" style={{ padding: '0 12px 4px' }}>Coming soon</span>
          {[['live', 'Live cameras'], ['bell', 'Alerts'], ['zones', 'Kitchen zones']].map(([i, l]) => (
            <button key={l} className="nav-soon" style={{ border: 0, background: 'transparent', textAlign: 'left' }} onClick={() => toast(l + ' is coming soon')}><Icon name={i} />{l}</button>
          ))}
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 8px 0', borderTop: '1px solid var(--line-2)' }}>
          <span style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600 }}>DA</span>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
            <span className="t14 ellipsis" style={{ fontWeight: 600 }}>{user?.name}</span>
            <span className="t12 muted ellipsis">{user?.email}</span>
          </div>
          <button className="icon-btn" aria-label="Sign out" title="Sign out" onClick={() => { logout(); nav('/login') }}><Icon name="logout" /></button>
        </div>
      </nav>
      <main className="main"><Outlet /></main>
    </div>
  )
}
