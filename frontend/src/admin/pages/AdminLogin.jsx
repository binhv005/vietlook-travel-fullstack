import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../AdminAuthContext'
import { cdn } from '../../img'

export default function AdminLogin() {
  const { user, login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to={location.state?.from || '/admin'} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email.trim(), password)
      navigate(location.state?.from || '/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra thông tin.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f7fb] px-4 py-12 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src={cdn('/logo.png')} alt="Vietlook Travel" className="h-14 w-auto object-contain" />
          <h1 className="mt-4 text-xl font-bold text-[#0b2c4d]">Đăng nhập Quản trị</h1>
          <p className="mt-1 text-sm text-muted">Hệ thống quản lý nội dung &amp; đơn đặt Vietlook Travel</p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <label>
            <span className="label">Email quản trị</span>
            <input
              type="email"
              required
              autoComplete="email"
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@vietlooktravel.com"
            />
          </label>
          <label>
            <span className="label">Mật khẩu</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 rounded-xl bg-[#0f5ea8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b2c4d] disabled:opacity-60"
          >
            {loading ? 'Đang xác thực…' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-4 text-center">
          <Link to="/" className="text-xs font-semibold text-brand hover:underline">
            ← Quay lại trang chủ Vietlook Travel
          </Link>
        </div>
      </div>
    </div>
  )
}
