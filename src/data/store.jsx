import { CITIES } from './analytics.js'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { seedVideos, seedProblems, seedReview, seedCompanies, seedAdmins, DEMO_LOGIN } from './seed.js'

const Store = createContext(null)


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
  const [managers, setManagers] = useState([
    { id: 'm1', name: 'Faisal Al-Harbi', email: 'faisal.manager@example.com', phone: '+966 55 111 2201', branches: ['md-taiba', 'md-taqwa'], status: 'Active', lastAt: Date.now() - 47 * 60000 },
    { id: 'm2', name: 'Omar Siddiqui', email: 'omar.manager@example.com', phone: '+966 55 111 2202', branches: ['md-rowdah'], status: 'Active', lastAt: Date.now() - 20 * 3600000 },
    { id: 'm3', name: 'Yousef Qahtani', email: 'yousef.manager@example.com', phone: '+966 55 111 2203', branches: ['mk-hira', 'mk-noor'], status: 'Active', lastAt: Date.now() - 3 * 86400000 - 5 * 3600000 },
    { id: 'm4', name: 'Bilal Rahman', email: 'bilal.manager@example.com', phone: '+966 55 111 2204', branches: ['md-ghamama', 'md-badaah'], status: 'Invited', lastAt: null },
  ])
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
      const u = { email: profile.email, name: profile.name }
      setUser(u)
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
    user, setUser, sites, setSites, login, logout, toasts, toast, profile, setProfile, managers, setManagers, changeOwnPassword,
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
