import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { adminFetch } from '../adminApi'
import { AdminPager, ConfirmModal, Modal, StatusBadge, TableState } from '../AdminUi'

const TYPES = [
  ['', 'Tất cả loại'],
  ['trip-plan', 'Lập kế hoạch'],
  ['booking', 'Đặt tour'],
  ['car-quote', 'Báo giá xe'],
  ['fast-track', 'Visa / Fast-track'],
  ['partner', 'Đối tác B2B'],
]

const STATUSES = ['new', 'contacted', 'quoted', 'confirmed', 'cancelled']

export default function InquiriesPage() {
  const { showToast } = useOutletContext()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '20' })
      if (type) qs.set('type', type)
      if (status) qs.set('status', status)
      if (q.trim()) qs.set('q', q.trim())
      const res = await adminFetch(`/admin/inquiries?${qs}`)
      setItems(res.data || [])
      setMeta(res.meta || { total: 0, page: 1, pages: 1 })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, type, status, q])

  useEffect(() => {
    load()
  }, [load])

  const openDetail = async (ref) => {
    try {
      const res = await adminFetch(`/admin/inquiries/${encodeURIComponent(ref)}`)
      setDetail(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const updateStatus = async (ref, nextStatus) => {
    try {
      const res = await adminFetch(`/admin/inquiries/${encodeURIComponent(ref)}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      })
      setItems((prev) => prev.map((x) => (x.referenceCode === ref ? { ...x, status: nextStatus } : x)))
      if (detail?.referenceCode === ref) setDetail(res.data)
      showToast(`Đã cập nhật trạng thái ${ref} -> ${nextStatus}`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await adminFetch(`/admin/inquiries/${encodeURIComponent(deleteTarget.referenceCode)}`, { method: 'DELETE' })
      setDeleteTarget(null)
      if (detail?.referenceCode === deleteTarget.referenceCode) setDetail(null)
      showToast('Đã xóa yêu cầu.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4">
        <input
          className="field min-w-[220px] flex-1 !py-2 !text-sm"
          placeholder="Tìm theo mã, tên, email, SĐT…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="field w-auto !py-2 !text-sm"
          value={type}
          onChange={(e) => {
            setType(e.target.value)
            setPage(1)
          }}
        >
          {TYPES.map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        <select
          className="field w-auto !py-2 !text-sm"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <TableState loading={loading} error={error} empty={!loading && !error && items.length === 0} onRetry={load} emptyText="Chưa có yêu cầu nào khớp bộ lọc." />

      {!loading && !error && items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày gửi</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.referenceCode} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-brand">{item.referenceCode}</td>
                    <td className="px-4 py-3 text-xs font-medium">{TYPES.find(([k]) => k === item.type)?.[1] || item.type}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{item.fullName || '—'}</p>
                      <p className="text-xs text-muted">{item.email || item.preferredContact || item.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Trạng thái ${item.referenceCode}`}
                        className="rounded-lg border border-line bg-white px-2 py-1 text-xs font-semibold"
                        value={item.status}
                        onChange={(e) => updateStatus(item.referenceCode, e.target.value)}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{new Date(item.createdAt).toLocaleString('vi-VN')}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openDetail(item.referenceCode)} className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:bg-slate-100">
                        Chi tiết
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AdminPager page={meta.page} pages={meta.pages} total={meta.total} onChange={setPage} />

      <Modal open={Boolean(detail)} title={`Chi tiết yêu cầu ${detail?.referenceCode || ''}`} onClose={() => setDetail(null)} wide>
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div><span className="text-xs text-muted">Loại dịch vụ:</span> <b className="block">{detail.type}</b></div>
              <div><span className="text-xs text-muted">Trạng thái:</span> <div className="mt-0.5"><StatusBadge value={detail.status} /></div></div>
              <div><span className="text-xs text-muted">Họ tên:</span> <b className="block">{detail.fullName || '—'}</b></div>
              <div><span className="text-xs text-muted">Email / Liên hệ:</span> <b className="block">{detail.email || detail.preferredContact || '—'}</b></div>
              <div><span className="text-xs text-muted">Điện thoại:</span> <b className="block">{detail.phone || '—'}</b></div>
              <div><span className="text-xs text-muted">Ngôn ngữ UI / Nguồn:</span> <b className="block">{detail.uiLang} · {detail.sourcePath || '—'}</b></div>
            </div>
            {detail.details && (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Thông tin chi tiết nghiệp vụ</h4>
                <div className="grid gap-2 rounded-xl border border-line p-4 sm:grid-cols-2">
                  {Object.entries(detail.details)
                    .filter(([k]) => k !== 'inquiry_id')
                    .map(([k, v]) => (
                      <div key={k} className="text-xs">
                        <span className="text-muted">{k}:</span>{' '}
                        <span className="font-semibold text-ink break-words">{v === null || v === '' ? '—' : String(v)}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa yêu cầu khách hàng"
        message={`Bạn có chắc muốn xóa yêu cầu "${deleteTarget?.referenceCode}"? Thao tác này không thể hoàn tác.`}
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
