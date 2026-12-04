import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { apiFetch } from '../../services/api'
import { adminFetch } from '../adminApi'
import { AdminPager, ConfirmModal, ImageInput, Modal, StatusBadge, TableState } from '../AdminUi'
import { cdn } from '../../img'

const EMPTY_TOUR = {
  id: '',
  code: '',
  title: '',
  kind: 'tour',
  lang: 'en',
  days: '',
  nights: '',
  priceFrom: '',
  currency: 'USD',
  img: '/img/tour/ha-long.webp',
  summary: '',
  regions: ['north'],
  typesText: '',
  inclusionsText: '',
  exclusionsText: '',
  childrenText: '',
  cancellationText: '',
  outlineText: '',
  html: '',
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export default function ToursPage() {
  const { showToast } = useOutletContext()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')
  const [region, setRegion] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_TOUR)
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({ kind, page: String(page), limit: '20' })
      if (q.trim()) qs.set('q', q.trim())
      if (region) qs.set('region', region)
      const res = await apiFetch(`/tours?${qs}`)
      setItems(res.data || [])
      setMeta(res.meta || { total: 0, page: 1, pages: 1 })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [kind, page, q, region])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_TOUR)
    setFormErr('')
    setModalOpen(true)
  }

  const openEdit = async (id) => {
    setFormErr('')
    try {
      const res = await apiFetch(`/tours/${encodeURIComponent(id)}`)
      const t = res.data.tour
      setEditingId(t.id)
      setForm({
        id: t.id,
        code: t.code || '',
        title: t.title || '',
        kind: t.kind || 'tour',
        lang: t.lang || 'en',
        days: t.days ?? '',
        nights: t.nights ?? '',
        priceFrom: t.priceFrom ?? '',
        currency: t.currency || 'USD',
        img: t.img || '',
        summary: t.summary || '',
        regions: t.region || [],
        typesText: (t.types || []).join(', '),
        inclusionsText: (t.inclusions || []).join('\n'),
        exclusionsText: (t.exclusions || []).join('\n'),
        childrenText: (t.children || []).join('\n'),
        cancellationText: (t.cancellation || []).join('\n'),
        outlineText: (t.outline || []).join('\n'),
        html: t.html || '',
      })
      setModalOpen(true)
    } catch (err) {
      showToast(err.message, 'error')
    }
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
    const splitLines = (txt) => txt.split('\n').map((s) => s.trim()).filter(Boolean)
    const payload = {
      id: form.id.trim(),
      code: form.code.trim() || null,
      title: form.title.trim(),
      kind: form.kind,
      lang: form.lang,
      days: form.days === '' ? null : Number(form.days),
      nights: form.nights === '' ? null : Number(form.nights),
      priceFrom: form.priceFrom === '' ? null : Number(form.priceFrom),
      currency: form.currency.trim() || null,
      img: form.img.trim() || null,
      summary: form.summary.trim() || null,
      regions: form.regions,
      types: form.typesText.split(',').map((s) => s.trim()).filter(Boolean),
      inclusions: splitLines(form.inclusionsText),
      exclusions: splitLines(form.exclusionsText),
      children: splitLines(form.childrenText),
      cancellation: splitLines(form.cancellationText),
      outline: splitLines(form.outlineText),
      html: form.html,
    }
    try {
      if (editingId) {
        await adminFetch(`/admin/tours/${encodeURIComponent(editingId)}`, { method: 'PUT', body: payload })
        showToast('Đã cập nhật tour thành công.')
      } else {
        await adminFetch('/admin/tours', { method: 'POST', body: payload })
        showToast('Đã thêm tour mới thành công.')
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
      await adminFetch(`/admin/tours/${encodeURIComponent(deleteTarget.id)}`, { method: 'DELETE' })
      setDeleteTarget(null)
      showToast('Đã xóa tour.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            className="field min-w-[200px] flex-1 !py-2 !text-sm"
            placeholder="Tìm theo tên tour, mã code, loại…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
          />
          <select className="field w-auto !py-2 !text-sm" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1) }}>
            <option value="all">Tất cả loại</option>
            <option value="tour">Tour</option>
            <option value="experience">Experience</option>
            <option value="car">Car Route</option>
          </select>
          <select className="field w-auto !py-2 !text-sm" value={region} onChange={(e) => { setRegion(e.target.value); setPage(1) }}>
            <option value="">Tất cả vùng</option>
            <option value="north">Miền Bắc</option>
            <option value="central">Miền Trung</option>
            <option value="south">Miền Nam</option>
          </select>
        </div>
        <button type="button" onClick={openCreate} className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d]">
          + Thêm Tour / Tuyến xe
        </button>
      </div>

      <TableState loading={loading} error={error} empty={!loading && !error && items.length === 0} onRetry={load} />

      {!loading && !error && items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Tour</th>
                  <th className="px-4 py-3">Loại / Vùng</th>
                  <th className="px-4 py-3">Thời lượng</th>
                  <th className="px-4 py-3">Giá từ</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {t.img && <img src={cdn(t.img)} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover bg-slate-100" />}
                        <div className="min-w-0">
                          <p className="max-w-md truncate font-semibold text-ink">{t.title}</p>
                          <p className="text-xs text-muted">{t.code ? `${t.code} · ` : ''}{t.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusBadge value={t.kind} />
                      <p className="mt-1 text-muted">{t.region?.join(', ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{t.days ? `${t.days}D ${t.nights || 0}N` : '—'}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-ink">
                      {t.priceFrom ? `${t.currency || 'USD'} ${t.priceFrom.toLocaleString('en-US')}` : 'On request'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link to={`/tours/${t.id}`} target="_blank" rel="noreferrer" className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:text-ink">
                        Xem
                      </Link>
                      <button type="button" onClick={() => openEdit(t.id)} className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-light">
                        Sửa
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(t)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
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

      <Modal open={modalOpen} title={editingId ? 'Chỉnh sửa Tour' : 'Thêm Tour / Tuyến xe mới'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">Tiêu đề *</span>
            <input
              required
              className="field"
              value={form.title}
              onChange={(e) => {
                const title = e.target.value
                setForm((f) => ({ ...f, title, ...(!editingId ? { id: slugify(title) } : {}) }))
              }}
            />
          </label>
          <label>
            <span className="label">Slug ID *</span>
            <input required disabled={Boolean(editingId)} className="field disabled:bg-slate-100" value={form.id} onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))} />
          </label>
          <label>
            <span className="label">Mã Tour (Code)</span>
            <input className="field" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="MB11" />
          </label>
          <label>
            <span className="label">Phân loại</span>
            <select className="field" value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}>
              <option value="tour">Tour</option>
              <option value="experience">Experience</option>
              <option value="car">Car Route</option>
            </select>
          </label>
          <div>
            <span className="label">Vùng miền</span>
            <div className="flex flex-wrap gap-3 pt-2 text-sm">
              {['north', 'central', 'south'].map((r) => (
                <label key={r} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.regions.includes(r)} onChange={() => toggleRegion(r)} />
                  <span className="capitalize">{r}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Số ngày</span><input type="number" min="0" className="field" value={form.days} onChange={(e) => setForm((f) => ({ ...f, days: e.target.value }))} /></label>
            <label><span className="label">Số đêm</span><input type="number" min="0" className="field" value={form.nights} onChange={(e) => setForm((f) => ({ ...f, nights: e.target.value }))} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Giá từ</span><input type="number" min="0" step="any" className="field" value={form.priceFrom} onChange={(e) => setForm((f) => ({ ...f, priceFrom: e.target.value }))} /></label>
            <label>
              <span className="label">Tiền tệ</span>
              <select className="field" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}>
                <option value="USD">USD</option>
                <option value="VND">VND</option>
              </select>
            </label>
          </div>
          <div className="sm:col-span-2">
            <ImageInput label="Ảnh đại diện" value={form.img} onChange={(img) => setForm((f) => ({ ...f, img }))} />
          </div>
          <label className="sm:col-span-2">
            <span className="label">Nhãn điểm đến / Types (phân cách bằng dấu phẩy)</span>
            <input className="field" value={form.typesText} onChange={(e) => setForm((f) => ({ ...f, typesText: e.target.value }))} placeholder="Ha Noi Tour, Tour Packages" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Tóm tắt ngắn</span>
            <textarea rows="2" className="field" value={form.summary} onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} />
          </label>
          <label>
            <span className="label">Bao gồm (mỗi dòng 1 mục)</span>
            <textarea rows="4" className="field text-xs" value={form.inclusionsText} onChange={(e) => setForm((f) => ({ ...f, inclusionsText: e.target.value }))} />
          </label>
          <label>
            <span className="label">Không bao gồm (mỗi dòng 1 mục)</span>
            <textarea rows="4" className="field text-xs" value={form.exclusionsText} onChange={(e) => setForm((f) => ({ ...f, exclusionsText: e.target.value }))} />
          </label>
          <label>
            <span className="label">Chính sách trẻ em (mỗi dòng 1 mục)</span>
            <textarea rows="3" className="field text-xs" value={form.childrenText} onChange={(e) => setForm((f) => ({ ...f, childrenText: e.target.value }))} />
          </label>
          <label>
            <span className="label">Chính sách hoàn hủy (mỗi dòng 1 mục)</span>
            <textarea rows="3" className="field text-xs" value={form.cancellationText} onChange={(e) => setForm((f) => ({ ...f, cancellationText: e.target.value }))} />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Lịch trình tóm tắt (mỗi dòng 1 ngày, vd: Day 1: Hanoi arrival)</span>
            <textarea rows="3" className="field text-xs" value={form.outlineText} onChange={(e) => setForm((f) => ({ ...f, outlineText: e.target.value }))} />
          </label>
          <label className="sm:col-span-2">
            <span className="label">Nội dung chi tiết (HTML)</span>
            <textarea rows="6" className="field font-mono text-xs" value={form.html} onChange={(e) => setForm((f) => ({ ...f, html: e.target.value }))} />
          </label>

          {formErr && <p className="sm:col-span-2 text-sm font-medium text-red-600">{formErr}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d] disabled:opacity-60">
              {saving ? 'Đang lưu…' : 'Lưu Tour'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa Tour"
        message={`Bạn có chắc muốn xóa "${deleteTarget?.title}"?`}
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
