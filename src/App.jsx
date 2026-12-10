import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

import Login      from './pages/Login'
import Layout     from './components/Layout'
import Dashboard  from './pages/Dashboard'
import Products   from './pages/Products'
import AddProduct from './pages/AddProduct'
import DailyLog   from './pages/DailyLog'
import History    from './pages/History'
import SalesInfo  from './pages/SalesInfo'
import Restock    from './pages/Restock'
import Settings   from './pages/Settings'

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    // Cek sesi login di sessionStorage
    // (sesi habis saat tab / browser ditutup)
    const session = sessionStorage.getItem('kk_session')
    if (session === '1') setLoggedIn(true)
    setLoading(false)
  }, [])

  const handleLogin = () => {
    sessionStorage.setItem('kk_session', '1')
    setLoggedIn(true)
  }

  const handleLogout = () => {
    sessionStorage.removeItem('kk_session')
    setLoggedIn(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <p className="text-orange-500 text-lg">Memuat…</p>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman login */}
        <Route
          path="/login"
          element={loggedIn ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />}
        />

        {/* Semua halaman yang butuh autentikasi */}
        <Route
          path="/*"
          element={
            loggedIn ? (
              <Layout onLogout={handleLogout}>
                <Routes>
                  <Route path="/"           element={<Dashboard />} />
                  <Route path="/produk"     element={<Products />} />
                  <Route path="/produk/tambah" element={<AddProduct />} />
                  <Route path="/catat"      element={<DailyLog />} />
                  <Route path="/riwayat"    element={<History />} />
                  <Route path="/penjualan"  element={<SalesInfo />} />
                  <Route path="/restock"    element={<Restock />} />
                  <Route path="/pengaturan" element={<Settings />} />
                  {/* Fallback */}
                  <Route path="*"           element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
