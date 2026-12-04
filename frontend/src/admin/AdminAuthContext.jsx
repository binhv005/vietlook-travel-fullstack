import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { adminFetch, clearAdminToken, getAdminToken, setAdminToken, setUnauthorizedHandler } from './adminApi'

const AdminAuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  logout: () => {},
  refreshUser: async () => {},
})

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getAdminToken()))

  const logout = useCallback(() => {
    clearAdminToken()
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const token = getAdminToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    setLoading(true)
    try {
      const res = await adminFetch('/admin/auth/me')
      setUser(res.data)
      return res.data
    } catch {
      clearAdminToken()
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = useCallback(async (email, password) => {
    const res = await adminFetch('/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setAdminToken(res.data.token)
    setUser(res.data.user)
    return res.data.user
  }, [])

  return (
    <AdminAuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AdminAuthContext.Provider>
  )
}

export const useAdminAuth = () => useContext(AdminAuthContext)

export function RequireAdmin({ children }) {
  const { user, loading } = useAdminAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f7fb] text-sm font-medium text-[#5a6575]">
        Đang xác thực phiên quản trị…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return children
}

export function RequireSuperAdmin({ children }) {
  const { user } = useAdminAuth()
  if (user?.role !== 'super_admin') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Không có quyền truy cập</p>
        <p className="mt-1">Chức năng quản lý tài khoản Admin chỉ dành cho vai trò <b>super_admin</b>.</p>
      </div>
    )
  }
  return children
}
