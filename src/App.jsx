import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './data/store.jsx'
import Layout from './components/Layout.jsx'
import { Toasts } from './components/ui.jsx'
import Login from './pages/Login.jsx'
import Overview from './pages/Overview.jsx'
import Settings from './pages/Settings.jsx'
import Alerts from './pages/Alerts.jsx'
import Users from './pages/Users.jsx'
import Videos from './pages/Videos.jsx'
import Player from './pages/Player.jsx'
import Problems from './pages/Problems.jsx'
import Review from './pages/Review.jsx'
import Accuracy from './pages/Accuracy.jsx'
import Admin from './pages/Admin.jsx'
import Upload from './pages/Upload.jsx'

function Protected({ children }) {
  const { user } = useStore()
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected><Layout /></Protected>}>
          <Route path="/" element={<Overview />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/users" element={<Users />} />
          <Route path="/videos/upload" element={<Upload />} />
          <Route path="/videos/:id" element={<Player />} />
          <Route path="/problems" element={<Problems />} />
          <Route path="/review" element={<Review />} />
          <Route path="/accuracy" element={<Accuracy />} />
          <Route path="/admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </>
  )
}
