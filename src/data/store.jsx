import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { seedVideos, seedProblems, seedReview, seedCompanies, seedAdmins, DEMO_LOGIN } from './seed.js'

const Store = createContext(null)

function readSession() {
  try { return JSON.parse(localStorage.getItem('nadeef-session') || 'null') } catch { return null }
}

export function StoreProvider({ children }) {
  const [user, setUser] = useState(readSession)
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

  const login = (email, password) => {
    if (email.trim().toLowerCase() === DEMO_LOGIN.email && password === DEMO_LOGIN.password) {
      const u = { email: DEMO_LOGIN.email, name: 'Demo Admin' }
      setUser(u)
      try { localStorage.setItem('nadeef-session', JSON.stringify(u)) } catch { /* storage off */ }
      return true
    }
    return false
  }
  const logout = () => {
    setUser(null)
    try { localStorage.removeItem('nadeef-session') } catch { /* storage off */ }
  }

  const addVideo = (v) => setVideos((vs) => [{ ...v, id: 'v' + Date.now() }, ...vs])
  const deleteVideo = (id) => { setVideos((vs) => vs.filter((v) => v.id !== id)); setProblems((ps) => ps.filter((p) => p.videoId !== id)) }
  const retryVideo = (id) => setVideos((vs) => vs.map((v) => (v.id === id ? { ...v, status: 'processing', progress: 0, length: '0:30' } : v)))
  const setProblemStatus = (id, status) => setProblems((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)))
  const answerReview = (id) => { setReview((r) => r.filter((x) => x.id !== id)); setReviewed((n) => n + 1) }
  const resetReview = () => { setReview(seedReview); setReviewed(0) }

  const value = {
    user, login, logout, toasts, toast,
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
