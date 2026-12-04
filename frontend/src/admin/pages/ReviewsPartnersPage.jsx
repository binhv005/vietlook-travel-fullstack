import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Star } from 'lucide-react'
import { apiFetch } from '../../services/api'
import { adminFetch } from '../adminApi'
import { ConfirmModal, ImageInput, Modal, StatusBadge, TableState } from '../AdminUi'
import { cdn } from '../../img'

export default function ReviewsPartnersPage() {
  const { showToast } = useOutletContext()
  const [tab, setTab] = useState('reviews')
  const [reviews, setReviews] = useState([])
  const [projects, setProjects] = useState([])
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
      const [revRes, projRes] = await Promise.all([adminFetch('/admin/reviews'), apiFetch('/partner-projects')])
      setReviews(revRes.data || [])
      setProjects(projRes.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const togglePublish = async (r) => {
    try {
      await adminFetch(`/admin/reviews/${r.id}`, {
        method: 'PUT',
        body: { ...r, isPublished: !r.isPublished },
      })
      showToast(r.isPublished ? 'Đã ẩn đánh giá.' : 'Đã duyệt hiển thị đánh giá.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!modal) return
    setSaving(true)
    setFormErr('')
    try {
      const { kind, editing, form } = modal
      if (kind === 'review') {
        const body = { ...form, rating: Number(form.rating) }
        await adminFetch(editing ? `/admin/reviews/${editing}` : '/admin/reviews', { method: editing ? 'PUT' : 'POST', body })
      } else {
        const body = { ...form, title: form.title?.trim() || null, summary: form.summary?.trim() || null, sortOrder: Number(form.sortOrder) || 0 }
        await adminFetch(editing ? `/admin/partner-projects/${editing}` : '/admin/partner-projects', { method: editing ? 'PUT' : 'POST', body })
      }
      setModal(null)
      showToast('Đã lưu thành công.')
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
      await adminFetch(deleteTarget.url, { method: 'DELETE' })
      setDeleteTarget(null)
      showToast('Đã xóa thành công.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white p-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('reviews')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'reviews' ? 'bg-[#0f5ea8] text-white' : 'text-ink hover:bg-slate-100'}`}>
            Đánh giá khách hàng ({reviews.length})
          </button>
          <button type="button" onClick={() => setTab('projects')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === 'projects' ? 'bg-[#0f5ea8] text-white' : 'text-ink hover:bg-slate-100'}`}>
            Dự án hợp tác B2B ({projects.length})
          </button>
        </div>
        {tab === 'reviews' ? (
          <button
            type="button"
            onClick={() => setModal({ kind: 'review', editing: null, form: { name: '', date: '12/2026', place: 'Vietnam', title: '', img: '/img/tour/ha-long.webp', text: '', rating: 5, source: 'tripadvisor', isPublished: true } })}
            className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white"
          >
            + Thêm Đánh giá
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setModal({ kind: 'project', editing: null, form: { title: '', img: '/img/tour/emperor-cruises.webp', summary: '', isPending: false, sortOrder: projects.length + 1 } })}
            className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white"
          >
            + Thêm Dự án B2B
          </button>
        )}
      </div>

      <TableState loading={loading} error={error} empty={false} onRetry={load} />

      {!loading && !error && tab === 'reviews' && (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <div key={r.id} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-ink">{r.title}</h3>
                    <p className="flex flex-wrap items-center gap-1 text-xs text-muted">
                      <span>{r.name} · {r.place} · {r.date} ·</span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                        <Star className="size-3.5 fill-[#f6b01e] text-[#f6b01e]" aria-hidden="true" />
                        {r.rating}
                      </span>
                    </p>
                  </div>
                  <StatusBadge value={r.isPublished ? 'published' : 'hidden'} label={r.isPublished ? 'Hiển thị' : 'Đang ẩn'} />
                </div>
                <p className="mt-2 text-sm text-ink/80">{r.text}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 border-t border-line pt-3">
                <button type="button" onClick={() => togglePublish(r)} className="text-xs font-semibold text-brand hover:underline">
                  {r.isPublished ? 'Ẩn đánh giá' : 'Duyệt hiển thị'}
                </button>
                <button type="button" onClick={() => setModal({ kind: 'review', editing: r.id, form: { ...r } })} className="text-xs font-semibold text-ink hover:underline">Sửa</button>
                <button type="button" onClick={() => setDeleteTarget({ title: r.title, url: `/admin/reviews/${r.id}` })} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && tab === 'projects' && (
        <div className="grid gap-4 sm:grid-cols-3">
          {projects.map((p, idx) => (
            <div key={p.id} className="rounded-2xl border border-line bg-white p-4">
              <img src={cdn(p.img)} alt={p.title || ''} className="aspect-[4/3] w-full rounded-xl object-cover" />
              <div className="mt-3 flex items-center justify-between gap-2">
                <h3 className="truncate font-bold text-ink">{p.title || 'Chưa đặt tiêu đề'}</h3>
                {p.isPending && <StatusBadge value="pending" label="Pending" />}
              </div>
              {p.summary && <p className="mt-1 text-xs text-muted">{p.summary}</p>}
              <div className="mt-3 flex gap-3">
                <button type="button" onClick={() => setModal({ kind: 'project', editing: p.id, form: { title: p.title || '', img: p.img, summary: p.summary || '', isPending: p.isPending, sortOrder: idx + 1 } })} className="text-xs font-semibold text-brand hover:underline">Sửa</button>
                <button type="button" onClick={() => setDeleteTarget({ title: p.title || p.img, url: `/admin/partner-projects/${p.id}` })} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(modal)} title={modal?.editing ? 'Chỉnh sửa' : 'Thêm mới'} onClose={() => setModal(null)}>
        {modal && (
          <form onSubmit={handleSave} className="grid gap-4">
            {modal.kind === 'review' ? (
              <>
                <label><span className="label">Tên khách hàng *</span><input required className="field" value={modal.form.name} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, name: e.target.value } }))} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className="label">Địa điểm</span><input className="field" value={modal.form.place} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, place: e.target.value } }))} /></label>
                  <label><span className="label">Ngày (vd: 12/2026)</span><input className="field" value={modal.form.date} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, date: e.target.value } }))} /></label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className="label">Nguồn</span><select className="field" value={modal.form.source} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, source: e.target.value } }))}><option value="tripadvisor">tripadvisor</option><option value="google">google</option><option value="direct">direct</option></select></label>
                  <label><span className="label">Số sao (1-5)</span><input type="number" min="1" max="5" step="0.5" className="field" value={modal.form.rating} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, rating: e.target.value } }))} /></label>
                </div>
                <label><span className="label">Tiêu đề *</span><input required className="field" value={modal.form.title} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, title: e.target.value } }))} /></label>
                <label><span className="label">Nội dung đánh giá *</span><textarea required rows="3" className="field" value={modal.form.text} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, text: e.target.value } }))} /></label>
                <ImageInput value={modal.form.img} onChange={(v) => setModal((m) => ({ ...m, form: { ...m.form, img: v } }))} />
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={modal.form.isPublished} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, isPublished: e.target.checked } }))} /> Cho phép hiển thị trên website</label>
              </>
            ) : (
              <>
                <label><span className="label">Tiêu đề dự án</span><input className="field" value={modal.form.title} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, title: e.target.value } }))} /></label>
                <ImageInput value={modal.form.img} onChange={(v) => setModal((m) => ({ ...m, form: { ...m.form, img: v } }))} />
                <label><span className="label">Tóm tắt</span><textarea rows="2" className="field" value={modal.form.summary} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, summary: e.target.value } }))} /></label>
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={modal.form.isPending} onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, isPending: e.target.checked } }))} /> Đang chờ chi tiết (Pending)</label>
              </>
            )}
            {formErr && <p className="text-sm font-medium text-red-600">{formErr}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu'}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={Boolean(deleteTarget)} title="Xác nhận xóa" message={`Xác nhận xóa "${deleteTarget?.title}"?`} loading={saving} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </div>
  )
}
