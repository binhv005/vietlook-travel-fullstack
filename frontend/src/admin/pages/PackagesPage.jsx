import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { apiFetch } from '../../services/api'
import { adminFetch } from '../adminApi'
import { ConfirmModal, ImageInput, Modal, StatusBadge, TableState } from '../AdminUi'
import { cdn } from '../../img'

const EMPTY_PKG = {
  id: '',
  title: '',
  route: '',
  desc: '',
  days: 7,
  nights: 6,
  price: 500,
  oldPrice: '',
  img: '/img/tour/ha-long.webp',
  featured: false,
  regions: ['north'],
  highlightsText: '',
  sortOrder: 10,
}

export default function PackagesPage() {
  const { showToast } = useOutletContext()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_PKG)
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiFetch('/packages')
      setItems(res.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_PKG)
    setFormErr('')
    setModalOpen(true)
  }

  const openEdit = (p, idx) => {
    setEditingId(p.id)
    setForm({
      id: p.id,
      title: p.title,
      route: p.route,
      desc: p.desc || '',
      days: p.days,
      nights: p.nights,
      price: p.price,
      oldPrice: p.oldPrice ?? '',
      img: p.img,
      featured: Boolean(p.featured),
      regions: p.regions || [],
      highlightsText: (p.highlights || []).join('\n'),
      sortOrder: idx + 1,
    })
    setFormErr('')
    setModalOpen(true)
  }

  const toggleRegion = (r) => {
    setForm((f) => ({
      ...f,
      regions: f.regions.includes(r) ? f.regions.filter((x) => x !== r) : [...f.regions, r],
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormErr('')
    const payload = {
      id: form.id.trim(),
      title: form.title.trim(),
      route: form.route.trim(),
      desc: form.desc.trim(),
      days: Number(form.days),
      nights: Number(form.nights),
      price: Number(form.price),
      oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
      img: form.img.trim(),
      featured: Boolean(form.featured),
      regions: form.regions,
      highlights: form.highlightsText.split('\n').map((s) => s.trim()).filter(Boolean),
      sortOrder: Number(form.sortOrder) || 0,
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/packages/${encodeURIComponent(editingId)}`, { method: 'PUT', body: payload })
        showToast('Đã cập nhật gói tour.')
      } else {
        await adminFetch('/admin/packages', { method: 'POST', body: payload })
        showToast('Đã tạo gói tour mới.')
      }
      setModalOpen(false)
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
      await adminFetch(`/admin/packages/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' })
      setDeleteTarget(null)
      showToast('Đã xóa gói tour.')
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
        <p className="text-sm text-muted">Các gói tour dài ngày hiển thị nổi bật trên Trang chủ &amp; Mega Menu.</p>
        <button type="button" onClick={openCreate} className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d]">
          + Thêm Gói Tour
        </button>
      </div>

      <TableState loading={loading} error={error} empty={!loading && !error && items.length === 0} onRetry={load} />

      {!loading && !error && items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Gói Tour</th>
                  <th className="px-4 py-3">Tuyến</th>
                  <th className="px-4 py-3">Thời lượng</th>
                  <th className="px-4 py-3">Giá (USD)</th>
                  <th className="px-4 py-3">Nổi bật</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={cdn(p.img)} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
                        <div>
                          <p className="font-semibold text-ink">{p.title}</p>
                          <p className="text-xs text-muted">{p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{p.route}</td>
                    <td className="px-4 py-3 text-xs">{p.days}D {p.nights}N</td>
                    <td className="px-4 py-3 text-xs font-bold text-ink">
                      ${p.price} {p.oldPrice ? <del className="ml-1 font-normal text-muted">${p.oldPrice}</del> : null}
                    </td>
                    <td className="px-4 py-3">{p.featured ? <StatusBadge value="published" label="Featured" /> : '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link to={`/tours/${p.id}`} target="_blank" rel="noreferrer" className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:text-ink">Xem</Link>
                      <button type="button" onClick={() => openEdit(p, idx)} className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-light">Sửa</button>
                      <button type="button" onClick={() => setDeleteTarget(p)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title={editingId ? 'Chỉnh sửa Gói Tour' : 'Thêm Gói Tour mới'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <label><span className="label">ID (slug) *</span><input required disabled={Boolean(editingId)} className="field disabled:bg-slate-100" value={form.id} onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))} placeholder="classic-14" /></label>
          <label><span className="label">Thứ tự hiển thị</span><input type="number" className="field" value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))} /></label>
          <label className="sm:col-span-2"><span className="label">Tiêu đề *</span><input required className="field" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></label>
          <label className="sm:col-span-2"><span className="label">Tuyến điểm dừng (cách nhau bằng " – ") *</span><input required className="field" value={form.route} onChange={(e) => setForm((f) => ({ ...f, route: e.target.value }))} placeholder="Hanoi – Ha Long – Ninh Binh" /></label>
          <label><span className="label">Số ngày *</span><input required type="number" min="1" className="field" value={form.days} onChange={(e) => setForm((f) => ({ ...f, days: e.target.value }))} /></label>
          <label><span className="label">Số đêm *</span><input required type="number" min="0" className="field" value={form.nights} onChange={(e) => setForm((f) => ({ ...f, nights: e.target.value }))} /></label>
          <label><span className="label">Giá bán (USD) *</span><input required type="number" min="0" className="field" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} /></label>
          <label><span className="label">Giá gốc (USD)</span><input type="number" min="0" className="field" value={form.oldPrice} onChange={(e) => setForm((f) => ({ ...f, oldPrice: e.target.value }))} /></label>
          <div className="sm:col-span-2">
            <span className="label">Vùng miền *</span>
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              {['north', 'central', 'south'].map((r) => (
                <label key={r} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.regions.includes(r)} onChange={() => toggleRegion(r)} />
                  <span className="capitalize">{r}</span>
                </label>
              ))}
              <label className="ml-auto flex items-center gap-2 font-semibold text-brand">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))} />
                Đặt làm Tour nổi bật (Featured)
              </label>
            </div>
          </div>
          <div className="sm:col-span-2"><ImageInput label="Ảnh bìa *" value={form.img} onChange={(img) => setForm((f) => ({ ...f, img }))} /></div>
          <label className="sm:col-span-2"><span className="label">Mô tả</span><textarea rows="2" className="field" value={form.desc} onChange={(e) => setForm((f) => ({ ...f, desc: e.target.value }))} /></label>
          <label className="sm:col-span-2"><span className="label">Điểm nổi bật (mỗi dòng 1 mục)</span><textarea rows="3" className="field text-xs" value={form.highlightsText} onChange={(e) => setForm((f) => ({ ...f, highlightsText: e.target.value }))} /></label>
          {formErr && <p className="sm:col-span-2 text-sm font-medium text-red-600">{formErr}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d] disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal open={Boolean(deleteTarget)} title="Xóa Gói Tour" message={`Xác nhận xóa gói "${deleteTarget?.title}"?`} loading={saving} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </div>
  )
}
