import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Briefcase,
  Car,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { useAdminAuth } from './AdminAuthContext'
import { adminFetch, setAdminToken } from './adminApi'
import { Modal, StatusBadge, ToastBanner, useToast } from './AdminUi'
import { cdn } from '../img'

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/inquiries', label: 'Đơn & Yêu cầu', icon: Inbox, superOnly: true },
  { to: '/admin/tours', label: 'Tour & Tuyến xe', icon: Map },
  { to: '/admin/packages', label: 'Gói Tour dài ngày', icon: Briefcase },
  { to: '/admin/posts', label: 'Travel Guide & Tin tức', icon: FileText },
  { to: '/admin/services', label: 'Điểm đến · Xe · Visa', icon: Car },
  { to: '/admin/reviews', label: 'Đánh giá & Đối tác B2B', icon: Star },
  { to: '/admin/settings', label: 'Cấu hình · Chính sách · Media', icon: Settings },
  { to: '/admin/users', label: 'Tài khoản Admin', icon: ShieldCheck, superOnly: true },
]

const CRUMBS = {
  '/admin': 'Tổng quan',
  '/admin/inquiries': 'Đơn & Yêu cầu khách hàng',
  '/admin/tours': 'Quản lý Tour & Tuyến xe',
  '/admin/packages': 'Quản lý Gói Tour nổi bật',
  '/admin/posts': 'Quản lý Travel Guide & Tin tức',
  '/admin/services': 'Điểm đến · Đội xe · Visa Fast-Track',
  '/admin/reviews': 'Đánh giá & Dự án B2B',
  '/admin/settings': 'Cấu hình Website · Chính sách · Media',
  '/admin/users': 'Quản lý Tài khoản Admin',
}

export default function AdminLayout() {
  const { user, logout } = useAdminAuth()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwErr, setPwErr] = useState('')
  const { toast, show: showToast, dismiss } = useToast()

  const visibleNav = NAV_ITEMS.filter((item) => !item.superOnly || user?.role === 'super_admin')
  const pageTitle = CRUMBS[pathname] || 'Admin'

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPwSaving(true)
    setPwErr('')
    try {
      const res = await adminFetch('/admin/auth/change-password', { method: 'POST', body: pwForm })
      if (res?.data?.token) setAdminToken(res.data.token)
      setPwOpen(false)
      setPwForm({ currentPassword: '', newPassword: '' })
      showToast('Đã đổi mật khẩu thành công.')
    } catch (err) {
      setPwErr(err.message)
    } finally {
      setPwSaving(false)
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0b2c4d] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
          <img src={cdn('/logo-mark.png')} alt="Vietlook" className="size-8 shrink-0 rounded-full bg-white p-0.5" />
          {!collapsed && (
            <span className="truncate text-sm font-bold tracking-wide">
              VIETLOOK <span className="text-[#f29111]">ADMIN</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="hidden rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:block"
          title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          {collapsed ? <ChevronsRight className="size-4" aria-hidden="true" /> : <ChevronsLeft className="size-4" aria-hidden="true" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label="Admin Navigation">
        {visibleNav.map((item) => {
          const NavIcon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-[#0f5ea8] text-white shadow-sm' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <NavIcon className="size-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="mb-2 rounded-xl bg-white/5 px-3 py-2 text-xs">
            <p className="truncate font-semibold text-white">{user?.name}</p>
            <p className="truncate text-white/60">{user?.email}</p>
          </div>
        )}
        <Link
          to="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white/90 hover:bg-white/10"
        >
          <Globe className="size-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Xem Website</span>}
        </Link>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#f3f7fb] text-ink">
      {/* Desktop sidebar */}
      <aside className={`hidden shrink-0 transition-all duration-200 lg:block ${collapsed ? 'w-[4.5rem]' : 'w-64'}`}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full w-64 shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-line p-2 text-ink lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <nav className="flex items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
                <Link to="/admin" className="hover:text-brand">Admin</Link>
                {pathname !== '/admin' && (
                  <>
                    <span>/</span>
                    <span className="truncate font-medium text-ink">{pageTitle}</span>
                  </>
                )}
              </nav>
              <h1 className="truncate text-base font-bold text-ink sm:text-lg">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <StatusBadge value={user?.role} label={user?.role === 'super_admin' ? 'Super Admin' : 'Editor'} />
            <button
              type="button"
              onClick={() => setPwOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50"
            >
              <KeyRound className="size-3.5" aria-hidden="true" />
              Đổi mật khẩu
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Đăng xuất
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ showToast }} />
        </main>
      </div>

      <Modal open={pwOpen} title="Đổi mật khẩu tài khoản Admin" onClose={() => setPwOpen(false)}>
        <form onSubmit={handlePasswordSubmit} className="grid gap-4">
          <label>
            <span className="label">Mật khẩu hiện tại</span>
            <input
              type="password"
              required
              className="field"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
            />
          </label>
          <label>
            <span className="label">Mật khẩu mới (tối thiểu 8 ký tự)</span>
            <input
              type="password"
              required
              minLength={8}
              className="field"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
            />
          </label>
          {pwErr && <p className="text-sm font-medium text-red-600">{pwErr}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPwOpen(false)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">
              Hủy
            </button>
            <button type="submit" disabled={pwSaving} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
              {pwSaving ? 'Đang lưu…' : 'Cập nhật mật khẩu'}
            </button>
          </div>
        </form>
      </Modal>

      <ToastBanner toast={toast} onDismiss={dismiss} />
    </div>
  )
}
