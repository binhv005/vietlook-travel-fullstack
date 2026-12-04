import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAdminAuth } from '../AdminAuthContext'
import { adminFetch } from '../adminApi'
import { ConfirmModal, Modal, StatusBadge, TableState } from '../AdminUi'

export default function UsersPage() {
  const { showToast } = useOutletContext()
  const { user: currentUser } = useAdminAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminFetch('/admin/users')
      setUsers(res.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!modal) return
    setSaving(true)
    setFormErr('')
    try {
      if (modal.editingId) {
        const body = { name: modal.form.name, role: modal.form.role, isActive: modal.form.isActive }
        if (modal.form.password) body.password = modal.form.password
        await adminFetch(`/admin/users/${modal.editingId}`, { method: 'PUT', body })
        showToast('Đã cập nhật tài khoản Admin.')
      } else {
        await adminFetch('/admin/users', { method: 'POST', body: modal.form })
        showToast('Đã tạo tài khoản Admin mới.')
      }
      setModal(null)
      load()
    } catch (err) {
      setFormErr(err.details?.[0]?.message || err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    try {
      await adminFetch(`/admin/users/${deleteTarget.id}`, { method: 'DELETE' })
      setDeleteTarget(null)
      showToast('Đã xóa tài khoản Admin.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-line bg-white p-4">
        <p className="text-sm text-muted">Quản lý tài khoản và phân quyền truy cập hệ thống quản trị (`super_admin` / `editor`).</p>
        <button
          type="button"
          onClick={() => {
            setFormErr('')
            setModal({ editingId: null, form: { email: '', name: '', password: '', role: 'editor', isActive: true } })
          }}
          className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b2c4d]"
        >
          + Thêm Tài khoản
        </button>
      </div>

      <TableState loading={loading} error={error} empty={!loading && !error && users.length === 0} onRetry={load} />

      {!loading && !error && users.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Tài khoản</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Đăng nhập gần nhất</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{u.name} {u.id === currentUser?.id && <span className="text-xs text-brand">(Bạn)</span>}</p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge value={u.role} /></td>
                    <td className="px-4 py-3"><StatusBadge value={u.isActive ? 'active' : 'inactive'} label={u.isActive ? 'Hoạt động' : 'Đã khóa'} /></td>
                    <td className="px-4 py-3 text-xs text-muted">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('vi-VN') : 'Chưa đăng nhập'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setFormErr('')
                          setModal({ editingId: u.id, form: { email: u.email, name: u.name, role: u.role, isActive: u.isActive, password: '' } })
                        }}
                        className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-light"
                      >
                        Sửa
                      </button>
                      {u.id !== currentUser?.id && (
                        <button type="button" onClick={() => setDeleteTarget(u)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
                          Xóa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(modal)} title={modal?.editingId ? 'Cập nhật tài khoản Admin' : 'Tạo tài khoản Admin mới'} onClose={() => setModal(null)}>
        {modal && (
          <form onSubmit={handleSave} className="grid gap-4">
            <label>
              <span className="label">Email *</span>
              <input type="email" required disabled={Boolean(modal.editingId)} className="field disabled:bg-slate-100" value={modal.form.email} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, email: e.target.value } }))} />
            </label>
            <label>
              <span className="label">Họ tên *</span>
              <input required className="field" value={modal.form.name} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, name: e.target.value } }))} />
            </label>
            <label>
              <span className="label">{modal.editingId ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (tối thiểu 8 ký tự) *'}</span>
              <input type="password" required={!modal.editingId} minLength={modal.form.password ? 8 : undefined} className="field" value={modal.form.password} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, password: e.target.value } }))} />
            </label>
            <label>
              <span className="label">Vai trò</span>
              <select className="field" value={modal.form.role} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, role: e.target.value } }))}>
                <option value="editor">editor (Quản lý nội dung &amp; đơn)</option>
                <option value="super_admin">super_admin (Toàn quyền + Tài khoản)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={modal.form.isActive} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, isActive: e.target.checked } }))} />
              Tài khoản đang hoạt động
            </label>
            {formErr && <p className="text-sm font-medium text-red-600">{formErr}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu'}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={Boolean(deleteTarget)} title="Xóa tài khoản Admin" message={`Xác nhận xóa tài khoản "${deleteTarget?.email}"?`} loading={saving} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </div>
  )
}
