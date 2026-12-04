import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { apiFetch } from '../../services/api'
import { adminFetch } from '../adminApi'
import { AdminPager, ConfirmModal, ImageInput, Modal, TableState } from '../AdminUi'
import { cdn } from '../../img'

const TOPICS = ['north', 'central', 'south', 'food', 'seasons', 'tips']

const EMPTY_POST = {
  slug: '',
  title: '',
  date: new Date().toISOString().slice(0, 10),
  lang: 'en',
  categoriesText: 'Blog',
  topics: ['north'],
  img: '/img/tour/ha-long.webp',
  excerpt: '',
  html: '',
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export default function PostsPage() {
  const { showToast } = useOutletContext()
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSlug, setEditingSlug] = useState(null)
  const [form, setForm] = useState(EMPTY_POST)
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '20' })
      if (q.trim()) qs.set('q', q.trim())
      if (topic) qs.set('topic', topic)
      const res = await apiFetch(`/posts?${qs}`)
      setItems(res.data || [])
      setMeta(res.meta || { total: 0, page: 1, pages: 1 })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, q, topic])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditingSlug(null)
    setForm(EMPTY_POST)
    setFormErr('')
    setModalOpen(true)
  }

  const openEdit = async (slug) => {
    setFormErr('')
    try {
      const res = await apiFetch(`/posts/${encodeURIComponent(slug)}`)
      const p = res.data.post
      setEditingSlug(p.slug)
      setForm({
        slug: p.slug,
        title: p.title || '',
        date: p.date || '',
        lang: p.lang || 'en',
        categoriesText: (p.categories || []).join(', '),
        topics: p.topics || [],
        img: p.img || '',
        excerpt: p.excerpt || '',
        html: p.html || '',
      })
      setModalOpen(true)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const toggleTopic = (tp) => {
    setForm((f) => ({
      ...f,
      topics: f.topics.includes(tp) ? f.topics.filter((x) => x !== tp) : [...f.topics, tp],
    }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormErr('')
    const payload = {
      slug: form.slug.trim(),
      title: form.title.trim(),
      date: form.date.trim() || null,
      lang: form.lang || 'en',
      categories: form.categoriesText.split(',').map((s) => s.trim()).filter(Boolean),
      topics: form.topics,
      img: form.img.trim() || null,
      excerpt: form.excerpt.trim() || null,
      html: form.html,
    }
    try {
      if (editingSlug) {
        await adminFetch(`/admin/posts/${encodeURIComponent(editingSlug)}`, { method: 'PUT', body: payload })
        showToast('Đã cập nhật bài viết.')
      } else {
        await adminFetch('/admin/posts', { method: 'POST', body: payload })
        showToast('Đã đăng bài viết mới.')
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
      await adminFetch(`/admin/posts/${encodeURIComponent(deleteTarget.slug)}`, { method: 'DELETE' })
      setDeleteTarget(null)
      showToast('Đã xóa bài viết.')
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
            placeholder="Tìm theo tiêu đề hoặc tóm tắt bài viết…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
          />
          <select className="field w-auto !py-2 !text-sm" value={topic} onChange={(e) => { setTopic(e.target.value); setPage(1) }}>
            <option value="">Tất cả chủ đề</option>
            {TOPICS.map((tp) => (
              <option key={tp} value={tp}>{tp}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={openCreate} className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d]">
          + Viết bài mới
        </button>
      </div>

      <TableState loading={loading} error={error} empty={!loading && !error && items.length === 0} onRetry={load} />

      {!loading && !error && items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Bài viết</th>
                  <th className="px-4 py-3">Chủ đề</th>
                  <th className="px-4 py-3">Ngày đăng</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((p) => (
                  <tr key={p.slug} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.img && <img src={cdn(p.img)} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover bg-slate-100" />}
                        <div className="min-w-0">
                          <p className="max-w-lg truncate font-semibold text-ink">{p.title}</p>
                          <p className="text-xs text-muted">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{p.topics?.join(', ') || p.categories?.join(', ') || '—'}</td>
                    <td className="px-4 py-3 text-xs text-muted">{p.date || '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link to={`/travel-guide/${p.slug}`} target="_blank" rel="noreferrer" className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:text-ink">Xem</Link>
                      <button type="button" onClick={() => openEdit(p.slug)} className="mr-2 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-light">Sửa</button>
                      <button type="button" onClick={() => setDeleteTarget(p)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AdminPager page={meta.page} pages={meta.pages} total={meta.total} onChange={setPage} />

      <Modal open={modalOpen} title={editingSlug ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">Tiêu đề *</span>
            <input
              required
              className="field"
              value={form.title}
              onChange={(e) => {
                const title = e.target.value
                setForm((f) => ({ ...f, title, ...(!editingSlug ? { slug: slugify(title) } : {}) }))
              }}
            />
          </label>
          <label><span className="label">Slug URL *</span><input required disabled={Boolean(editingSlug)} className="field disabled:bg-slate-100" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Ngày đăng (YYYY-MM-DD)</span><input type="date" className="field" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} /></label>
            <label>
              <span className="label">Ngôn ngữ</span>
              <select className="field" value={form.lang} onChange={(e) => setForm((f) => ({ ...f, lang: e.target.value }))}>
                <option value="en">English (en)</option>
                <option value="zh">中文 (zh)</option>
              </select>
            </label>
          </div>
          <label className="sm:col-span-2"><span className="label">Categories (phân cách dấu phẩy — bỏ "Blog" để hiển thị ở mục News Trang chủ)</span><input className="field" value={form.categoriesText} onChange={(e) => setForm((f) => ({ ...f, categoriesText: e.target.value }))} placeholder="News" /></label>
          <div className="sm:col-span-2">
            <span className="label">Chủ đề (Topics)</span>
            <div className="flex flex-wrap gap-3 pt-1 text-sm">
              {TOPICS.map((tp) => (
                <label key={tp} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={form.topics.includes(tp)} onChange={() => toggleTopic(tp)} />
                  <span className="capitalize">{tp}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2"><ImageInput label="Ảnh đại diện" value={form.img} onChange={(img) => setForm((f) => ({ ...f, img }))} /></div>
          <label className="sm:col-span-2"><span className="label">Mô tả SEO / Trích đoạn</span><textarea rows="2" className="field" value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} /></label>
          <label className="sm:col-span-2"><span className="label">Nội dung bài viết (HTML)</span><textarea rows="8" className="field font-mono text-xs" value={form.html} onChange={(e) => setForm((f) => ({ ...f, html: e.target.value }))} /></label>
          {formErr && <p className="sm:col-span-2 text-sm font-medium text-red-600">{formErr}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0b2c4d] disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu bài viết'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal open={Boolean(deleteTarget)} title="Xóa bài viết" message={`Xác nhận xóa bài viết "${deleteTarget?.title}"?`} loading={saving} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </div>
  )
}
