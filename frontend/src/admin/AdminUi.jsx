import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { adminFetch, uploadAdminMedia } from './adminApi'
import { cdn } from '../img'

export function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])
  return { toast, show, dismiss: () => setToast(null) }
}

export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null
  const cls =
    toast.type === 'error'
      ? 'border-red-200 bg-red-50 text-red-800'
      : toast.type === 'info'
        ? 'border-sky-200 bg-sky-50 text-sky-800'
        : 'border-emerald-200 bg-emerald-50 text-emerald-800'
  return (
    <div role="status" className={`fixed bottom-5 right-5 z-[70] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${cls}`}>
      <span className="flex-1">{toast.message}</span>
      <button type="button" onClick={onDismiss} className="rounded p-0.5 opacity-60 hover:opacity-100" aria-label="Đóng thông báo">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

const BADGE_STYLES = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  quoted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  hidden: 'bg-slate-100 text-slate-600 border-slate-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  super_admin: 'bg-purple-50 text-purple-700 border-purple-200',
  editor: 'bg-sky-50 text-sky-700 border-sky-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-red-50 text-red-700 border-red-200',
}

export function StatusBadge({ value, label }) {
  const cls = BADGE_STYLES[value] || 'bg-slate-100 text-slate-700 border-slate-200'
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label || value}
    </span>
  )
}

export function Modal({ open, title, onClose, children, wide = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]" role="dialog" aria-modal="true">
      <div className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${wide ? 'max-w-4xl' : 'max-w-xl'}`}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink" aria-label="Đóng">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Xác nhận xóa', danger = true, loading = false, onCancel, onConfirm }) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} disabled={loading} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50">
          Hủy
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand hover:bg-brand-dark'}`}
        >
          {loading ? 'Đang xử lý…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export function TableState({ loading, error, empty, onRetry, emptyText = 'Không có dữ liệu phù hợp.' }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
        Đang tải dữ liệu…
      </div>
    )
  }
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        <p className="font-semibold">{error}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-3 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700">
            Thử lại
          </button>
        )}
      </div>
    )
  }
  if (empty) {
    return (
      <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
        {emptyText}
      </div>
    )
  }
  return null
}

export function AdminPager({ page, pages, total, onChange }) {
  if (!pages || pages <= 1) {
    return total !== undefined ? <p className="mt-4 text-xs text-muted">Tổng: <b>{total}</b> bản ghi</p> : null
  }
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-xs text-muted">
        Trang <b>{page}</b> / <b>{pages}</b> · Tổng <b>{total}</b> bản ghi
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50 disabled:opacity-40"
        >
          ← Trước
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50 disabled:opacity-40"
        >
          Sau →
        </button>
      </div>
    </div>
  )
}

export function ImageInput({ label = 'Hình ảnh', value, onChange, placeholder = '/img/tour/...' }) {
  const [uploading, setUploading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [media, setMedia] = useState([])
  const [err, setErr] = useState('')

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setErr('')
    try {
      const uploaded = await uploadAdminMedia(file)
      onChange(uploaded.url)
    } catch (error) {
      setErr(error.message || 'Upload thất bại')
    } finally {
      setUploading(false)
    }
  }

  const openPicker = async () => {
    setPickerOpen(true)
    try {
      const res = await adminFetch('/admin/media')
      setMedia(res.data || [])
    } catch {
      setMedia([])
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold text-ink">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="field flex-1 !py-2 !text-sm"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <label className="cursor-pointer rounded-lg border border-line bg-slate-50 px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-100">
          {uploading ? 'Đang tải…' : 'Upload ảnh'}
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
        <button type="button" onClick={openPicker} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-brand hover:bg-brand-light">
          Thư viện
        </button>
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      {value && (
        <img src={cdn(value)} alt="" className="mt-2 h-20 w-32 rounded-lg border border-line object-cover bg-slate-100" />
      )}
      <Modal open={pickerOpen} title="Chọn ảnh đã upload" onClose={() => setPickerOpen(false)} wide>
        {media.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">Chưa có ảnh nào trong thư viện upload. Hãy dùng nút "Upload ảnh" để tải lên.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {media.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.url)
                  setPickerOpen(false)
                }}
                className="group overflow-hidden rounded-xl border border-line text-left hover:border-brand"
              >
                <img src={cdn(m.url)} alt={m.originalName} className="aspect-[4/3] w-full object-cover" />
                <p className="truncate p-2 text-xs text-ink group-hover:text-brand">{m.originalName}</p>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
