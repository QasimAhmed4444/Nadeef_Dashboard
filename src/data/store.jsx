import { CITIES } from './analytics.js'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { seedVideos, seedProblems, seedReview, seedCompanies, seedAdmins, DEMO_LOGIN } from './seed.js'

const Store = createContext(null)


// Short "Browser · OS" label for this computer.
export function thisDevice() {
  const ua = navigator.userAgent
  const b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const o = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Device'
  return `${b} · ${o}`
}

const AREAS = ['Prep line', 'Cold prep', 'Cooking line', 'Front prep', 'Grill station', 'Pass counter']

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null) // always start on the login page
  const [videos, setVideos] = useState(seedVideos)
  const [problems, setProblems] = useState(seedProblems)
  const [review, setReview] = useState(seedReview)
  const [reviewed, setReviewed] = useState(0)
  const [companies, setCompanies] = useState(seedCompanies)
  const [admins, setAdmins] = useState(seedAdmins)
  const [companyId, setCompanyId] = useState('c1')
  const [toasts, setToasts] = useState([])

  const toast = useCallback((text) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000)
  }, [])

  // Fake processing: videos in "processing" move forward until ready.
  useEffect(() => {
    const t = setInterval(() => {
      setVideos((vs) => vs.map((v) => {
        if (v.status !== 'processing') return v
        const p = Math.min(100, (v.progress || 0) + 4)
        return p >= 100 ? { ...v, status: 'ready', progress: 100 } : { ...v, progress: p }
      }))
    }, 1500)
    return () => clearInterval(t)
  }, [])

  const [adminPass, setAdminPass] = useState(DEMO_LOGIN.password)
  const [profile, setProfile] = useState({ photo: null, name: 'Qasim Ahmed', email: DEMO_LOGIN.email, phone: '+966 50 000 0000', role: 'Super admin' })
  // Everyone who can log in, apart from you (you come from `profile`).
  // role: 'admin' sees and changes everything; 'manager' sees only their branches.
  const T = Date.now()
  const M = 60000, H = 3600000, D = 86400000
  const [users, setUsers] = useState([
    { id: 'a1', name: 'Sara Malik', email: 'ops@vertexa.example', phone: '+966 55 100 3301', role: 'admin', branches: [], status: 'Active', lastAt: T - 2 * M, online: true,
      sessions: [{ id: 's1', device: 'Chrome · Windows', place: 'Riyadh, SA', start: T - 95 * M }] },
    { id: 'm1', name: 'Faisal Al-Harbi', email: 'faisal.manager@example.com', phone: '+966 55 111 2201', role: 'manager', branches: ['md-taiba', 'md-taqwa'], status: 'Active', lastAt: T - 1 * M, online: true,
      sessions: [{ id: 's2', device: 'Safari · iPhone', place: 'Madinah, SA', start: T - 40 * M }, { id: 's3', device: 'Chrome · Windows', place: 'Madinah, SA', start: T - 5 * H }] },
    { id: 'm2', name: 'Omar Siddiqui', email: 'omar.manager@example.com', phone: '+966 55 111 2202', role: 'manager', branches: ['md-rowdah'], status: 'Active', lastAt: T - 26 * M, online: false, sessions: [] },
    { id: 'm3', name: 'Yousef Qahtani', email: 'yousef.manager@example.com', phone: '+966 55 111 2203', role: 'manager', branches: ['mk-hira', 'mk-noor'], status: 'Active', lastAt: T - 3 * D - 5 * H, online: false, sessions: [] },
    { id: 'm4', name: 'Bilal Rahman', email: 'bilal.manager@example.com', phone: '+966 55 111 2204', role: 'manager', branches: ['md-ghamama', 'md-badaah'], status: 'Invited', lastAt: null, online: false, sessions: [] },
  ])
  const managers = users.filter((u) => u.role === 'manager')
  const setManagers = (fn) => setUsers((us) => {
    const others = us.filter((u) => u.role !== 'manager')
    const next = typeof fn === 'function' ? fn(us.filter((u) => u.role === 'manager')) : fn
    return [...others, ...next.map((m) => ({ role: 'manager', online: false, sessions: [], ...m }))]
  })

  // Who did what, newest first. `who` is a user id, or 'self' for you.
  const [activity, setActivity] = useState([
    { id: 'l1', who: 'm1', kind: 'alert', text: 'Resolved a No glove alert', where: 'Taiba Center · Camera 1', t: T - 1 * M },
    { id: 'l2', who: 'a1', kind: 'camera', text: 'Turned on Camera 5', where: 'Rowdah', t: T - 2 * M },
    { id: 'l3', who: 'm1', kind: 'login', text: 'Logged in', where: 'Safari · iPhone · Madinah', t: T - 40 * M },
    { id: 'l4', who: 'm2', kind: 'alert', text: 'Marked a No mask alert as seen', where: 'Rowdah · Camera 3', t: T - 26 * M },
    { id: 'l5', who: 'a1', kind: 'login', text: 'Logged in', where: 'Chrome · Windows · Riyadh', t: T - 95 * M },
    { id: 'l6', who: 'm2', kind: 'login', text: 'Logged in', where: 'Chrome · Android · Madinah', t: T - 2 * H },
    { id: 'l7', who: 'a1', kind: 'user', text: 'Gave Omar Siddiqui access to Rowdah', where: 'Users', t: T - 4 * H },
    { id: 'l8', who: 'm1', kind: 'video', text: 'Uploaded a video', where: 'Dar Al Taqwa · Camera 2', t: T - 5 * H },
    { id: 'l9', who: 'a1', kind: 'user', text: 'Invited Bilal Rahman as branch manager', where: 'Users', t: T - 26 * H },
    { id: 'l10', who: 'm3', kind: 'alert', text: 'Resolved a No hairnet alert', where: 'Hira Cultural · Camera 4', t: T - 3 * D - 5 * H },
    { id: 'l11', who: 'm3', kind: 'login', text: 'Logged in', where: 'Edge · Windows · Makkah', t: T - 3 * D - 6 * H },
  ])
  const logActivity = (e) => setActivity((a) => [{ id: 'l' + Date.now() + Math.random(), who: 'self', t: Date.now(), ...e }, ...a].slice(0, 300))
  // Branches and cameras the admin manages (starts from the real Karak branch list).
  const [sites, setSites] = useState(() => CITIES.map((c) => ({
    id: c.id, name: c.name,
    branches: c.branches.map((b, bi) => ({
      id: b.id, name: b.name,
      cameras: Array.from({ length: b.cameras }, (_, i) => ({ id: b.id + '-c' + (i + 1), name: 'Camera ' + (i + 1), area: AREAS[(bi * 2 + i) % AREAS.length], online: !(bi === 2 && i === 4) })),
    })),
  })))
  const changeOwnPassword = (current, next) => {
    if (current !== adminPass) return 'Your current password is not right.'
    setAdminPass(next)
    return null
  }

  const login = (email, password) => {
    if (email.trim().toLowerCase() === profile.email.toLowerCase() && password === adminPass) {
      const u = { email: profile.email, name: profile.name, since: Date.now() }
      setUser(u)
      logActivity({ kind: 'login', text: 'Logged in', where: thisDevice() })
      return true
    }
    return false
  }
  const logout = () => {
    setUser(null)
  }

  const addVideo = (v) => setVideos((vs) => [{ ...v, id: 'v' + Date.now() }, ...vs])
  const deleteVideo = (id) => { setVideos((vs) => vs.filter((v) => v.id !== id)); setProblems((ps) => ps.filter((p) => p.videoId !== id)) }
  const retryVideo = (id) => setVideos((vs) => vs.map((v) => (v.id === id ? { ...v, status: 'processing', progress: 0, length: '0:30' } : v)))
  const setProblemStatus = (id, status) => setProblems((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)))
  const answerReview = (id) => { setReview((r) => r.filter((x) => x.id !== id)); setReviewed((n) => n + 1) }
  const resetReview = () => { setReview(seedReview); setReviewed(0) }

  const value = {
    user, setUser, sites, setSites, login, logout, toasts, toast, profile, setProfile, managers, setManagers, users, setUsers, activity, logActivity, changeOwnPassword,
    videos, addVideo, deleteVideo, retryVideo,
    problems, setProblemStatus,
    review, reviewed, answerReview, resetReview,
    companies, setCompanies, companyId, setCompanyId,
    admins, setAdmins,
  }
  return <Store.Provider value={value}>{children}</Store.Provider>
}

export const useStore = () => useContext(Store)

export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
