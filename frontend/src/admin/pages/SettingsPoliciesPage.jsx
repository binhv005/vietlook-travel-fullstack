import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAdminAuth } from '../AdminAuthContext'
import { useCatalog } from '../../context/CatalogContext'
import { adminFetch, uploadAdminMedia } from '../adminApi'
import { ConfirmModal, Modal, StatusBadge, TableState } from '../AdminUi'
import { cdn } from '../../img'

export default function SettingsPoliciesPage() {
  const { showToast } = useOutletContext()
  const { user } = useAdminAuth()
  const isSuper = user?.role === 'super_admin'
  const { refresh: refreshCatalog } = useCatalog()
  const [tab, setTab] = useState(isSuper ? 'contact' : 'media')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [contact, setContact] = useState({})
  const [ratings, setRatings] = useState([])
  const [otherLoc, setOtherLoc] = useState({ count: 32, avatars: [] })
  const [heroSlides, setHeroSlides] = useState([])
  const [policies, setPolicies] = useState([])
  const [media, setMedia] = useState([])

  const [policyModal, setPolicyModal] = useState(null)
  const [deleteMediaTarget, setDeleteMediaTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (isSuper) {
        const [cfgRes, polRes, medRes] = await Promise.all([
          adminFetch('/admin/site-settings'),
          adminFetch('/admin/policies'),
          adminFetch('/admin/media'),
        ])
        const cfg = cfgRes.data || {}
        setContact(cfg.contact || {})
        setRatings(cfg.ratings || [])
        setOtherLoc(cfg.otherLocations || { count: 32, avatars: [] })
        setHeroSlides(cfg.heroSlides || [])
        setPolicies(polRes.data || [])
        setMedia(medRes.data || [])
      } else {
        const medRes = await adminFetch('/admin/media')
        setMedia(medRes.data || [])
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [isSuper])

  useEffect(() => {
    load()
  }, [load])

  const saveSetting = async (key, value, label) => {
    setSaving(true)
    try {
      await adminFetch(`/admin/site-settings/${key}`, { method: 'PUT', body: { value } })
      await refreshCatalog()
      showToast(`Đã cập nhật ${label}.`)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePolicy = async (e) => {
    e.preventDefault()
    if (!policyModal) return
    setSaving(true)
    try {
      await adminFetch(`/admin/policies/${policyModal.slug}`, {
        method: 'PUT',
        body: {
          title: policyModal.title,
          html: policyModal.html,
          modified: policyModal.modified || new Date().toISOString().slice(0, 10),
          isPending: policyModal.isPending,
        },
      })
      setPolicyModal(null)
      showToast('Đã cập nhật nội dung chính sách.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setSaving(true)
    try {
      await uploadAdminMedia(file)
      showToast('Đã tải ảnh lên thành công.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMedia = async () => {
    if (!deleteMediaTarget) return
    setSaving(true)
    try {
      await adminFetch(`/admin/media/${deleteMediaTarget.id}`, { method: 'DELETE' })
      setDeleteMediaTarget(null)
      showToast('Đã xóa file ảnh.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-3">
        {[
          ...(isSuper
            ? [
                ['contact', 'Thông tin & Pháp nhân'],
                ['brand', 'Ratings & Hero Slides'],
                ['policies', `Chính sách pháp lý (${policies.length})`],
              ]
            : []),
          ['media', `Thư viện Media (${media.length})`],
        ].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${tab === k ? 'bg-[#0f5ea8] text-white' : 'text-ink hover:bg-slate-100'}`}>
            {label}
          </button>
        ))}
      </div>

      <TableState loading={loading} error={error} empty={false} onRetry={load} />

      {!loading && !error && tab === 'contact' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveSetting('contact', contact, 'thông tin liên hệ & pháp nhân')
            }}
            className="grid gap-4 rounded-2xl border border-line bg-white p-6"
          >
            <h2 className="font-bold text-ink">Thông tin liên hệ &amp; Pháp nhân (Header / Footer / 9Pay)</h2>
            <label><span className="label">Tên công ty (EN)</span><input className="field" value={contact.companyEn || ''} onChange={(e) => setContact((c) => ({ ...c, companyEn: e.target.value }))} /></label>
            <label><span className="label">Tên công ty (VI)</span><input className="field" value={contact.companyVi || ''} onChange={(e) => setContact((c) => ({ ...c, companyVi: e.target.value }))} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label><span className="label">Hotline</span><input className="field" value={contact.phone || ''} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} /></label>
              <label><span className="label">Email</span><input type="email" className="field" value={contact.email || ''} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label><span className="label">Link gọi điện (tel:...)</span><input className="field" value={contact.phoneHref || ''} onChange={(e) => setContact((c) => ({ ...c, phoneHref: e.target.value }))} placeholder="tel:+84983393588" /></label>
              <label><span className="label">Link WhatsApp</span><input className="field" value={contact.whatsapp || ''} onChange={(e) => setContact((c) => ({ ...c, whatsapp: e.target.value }))} placeholder="https://wa.me/84983393588" /></label>
            </div>
            <label><span className="label">Địa chỉ văn phòng</span><input className="field" value={contact.address || ''} onChange={(e) => setContact((c) => ({ ...c, address: e.target.value }))} /></label>
            <label><span className="label">Mã số doanh nghiệp (Business No.)</span><input className="field" value={contact.businessNo || ''} onChange={(e) => setContact((c) => ({ ...c, businessNo: e.target.value }))} /></label>
            <label><span className="label">Giấy phép lữ hành quốc tế (License No.)</span><input className="field" value={contact.licenseNo || ''} onChange={(e) => setContact((c) => ({ ...c, licenseNo: e.target.value }))} /></label>
            <div>
              <button type="submit" disabled={saving} className="rounded-xl bg-[#0f5ea8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b2c4d] disabled:opacity-60">
                {saving ? 'Đang lưu…' : 'Lưu cấu hình liên hệ'}
              </button>
            </div>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveSetting('other_locations', { ...otherLoc, count: Number(otherLoc.count) || 32 }, 'Other locations')
            }}
            className="grid content-start gap-4 rounded-2xl border border-line bg-white p-6"
          >
            <h2 className="font-bold text-ink">Thẻ "Other locations" trên Trang chủ</h2>
            <label>
              <span className="label">Số lượng tỉnh/điểm đến khác (vd: 32)</span>
              <input type="number" min="1" className="field" value={otherLoc.count || 32} onChange={(e) => setOtherLoc((o) => ({ ...o, count: e.target.value }))} />
            </label>
            <label>
              <span className="label">Danh sách ảnh avatar (mỗi dòng 1 URL)</span>
              <textarea
                rows="5"
                className="field font-mono text-xs"
                value={(otherLoc.avatars || []).join('\n')}
                onChange={(e) => setOtherLoc((o) => ({ ...o, avatars: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) }))}
              />
            </label>
            <div>
              <button type="submit" disabled={saving} className="rounded-xl bg-[#0f5ea8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b2c4d] disabled:opacity-60">
                Lưu Other locations
              </button>
            </div>
          </form>
        </div>
      )}

      {!loading && !error && tab === 'brand' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-bold text-ink">Huy hiệu điểm đánh giá (Hero &amp; Reviews)</h2>
            {ratings.map((r, idx) => (
              <div key={r.id} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-3">
                <label><span className="label">{r.name} Score</span><input className="field" value={r.score} onChange={(e) => setRatings((arr) => arr.map((x, i) => (i === idx ? { ...x, score: e.target.value } : x)))} /></label>
                <label><span className="label">Số lượt đánh giá</span><input type="number" className="field" value={r.count} onChange={(e) => setRatings((arr) => arr.map((x, i) => (i === idx ? { ...x, count: Number(e.target.value) } : x)))} /></label>
                <label><span className="label">Link trang review</span><input className="field" value={r.href} onChange={(e) => setRatings((arr) => arr.map((x, i) => (i === idx ? { ...x, href: e.target.value } : x)))} /></label>
              </div>
            ))}
            <button type="button" disabled={saving} onClick={() => saveSetting('ratings', ratings, 'điểm đánh giá')} className="rounded-xl bg-[#0f5ea8] px-5 py-2.5 text-sm font-semibold text-white">
              Lưu điểm đánh giá
            </button>
          </section>

          <section className="space-y-4 rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-ink">Hero Slides trang chủ ({heroSlides.length} ảnh)</h2>
              <button
                type="button"
                onClick={() => setHeroSlides((arr) => [...arr, { place: '', img: '/img/tour/ha-long.webp', region: 'north' }])}
                className="rounded-lg border border-brand px-3 py-1 text-xs font-semibold text-brand hover:bg-brand-light"
              >
                + Thêm Slide
              </button>
            </div>
            <div className="space-y-3">
              {heroSlides.map((s, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_95px_auto] gap-2">
                  <input className="field !py-1.5 !text-xs" value={s.place} onChange={(e) => setHeroSlides((arr) => arr.map((x, i) => (i === idx ? { ...x, place: e.target.value } : x)))} placeholder="Place" />
                  <input className="field !py-1.5 !text-xs" value={s.img} onChange={(e) => setHeroSlides((arr) => arr.map((x, i) => (i === idx ? { ...x, img: e.target.value } : x)))} placeholder="/img/tour/..." />
                  <select className="field !py-1.5 !text-xs" value={s.region} onChange={(e) => setHeroSlides((arr) => arr.map((x, i) => (i === idx ? { ...x, region: e.target.value } : x)))}>
                    <option value="north">north</option>
                    <option value="central">central</option>
                    <option value="south">south</option>
                  </select>
                  <button
                    type="button"
                    disabled={heroSlides.length <= 1}
                    onClick={() => setHeroSlides((arr) => arr.filter((_, i) => i !== idx))}
                    className="rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                    title="Xóa slide"
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
            <button type="button" disabled={saving} onClick={() => saveSetting('hero_slides', heroSlides, 'Hero Slides')} className="rounded-xl bg-[#0f5ea8] px-5 py-2.5 text-sm font-semibold text-white">
              Lưu Hero Slides
            </button>
          </section>
        </div>
      )}

      {!loading && !error && tab === 'policies' && (
        <div className="grid gap-4 md:grid-cols-2">
          {policies.map((p) => (
            <div key={p.slug} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-ink">{p.title}</h3>
                  <StatusBadge value={p.isPending ? 'pending' : 'published'} label={p.isPending ? 'Pending nội dung thật' : 'Đã xuất bản'} />
                </div>
                <p className="mt-1 text-xs text-muted">Slug: <code>/policies/{p.slug}</code> · Cập nhật: {p.modified || '—'}</p>
              </div>
              <div className="mt-4">
                <button type="button" onClick={() => setPolicyModal({ ...p })} className="rounded-lg border border-line px-3.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand-light">
                  Chỉnh sửa nội dung
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && tab === 'media' && (
        <div className="space-y-4 rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-ink">Thư viện hình ảnh đã tải lên</h2>
              <p className="text-xs text-muted">Hỗ trợ JPEG, PNG, WebP, GIF, SVG (tối đa 5MB/ảnh).</p>
            </div>
            <label className="cursor-pointer rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b2c4d]">
              {saving ? 'Đang tải…' : '+ Upload ảnh mới'}
              <input type="file" accept="image/*" className="hidden" onChange={handleUploadFile} disabled={saving} />
            </label>
          </div>
          {media.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Chưa có ảnh nào được upload.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {media.map((m) => (
                <div key={m.id} className="overflow-hidden rounded-xl border border-line">
                  <img src={cdn(m.url)} alt={m.originalName} className="aspect-[4/3] w-full object-cover bg-slate-100" />
                  <div className="p-2.5 text-xs">
                    <p className="truncate font-semibold text-ink">{m.originalName}</p>
                    <p className="truncate text-[11px] text-muted">{m.url}</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => { navigator.clipboard?.writeText(m.url); showToast('Đã sao chép URL ảnh.') }} className="font-semibold text-brand hover:underline">Copy URL</button>
                      <button type="button" onClick={() => setDeleteMediaTarget(m)} className="font-semibold text-red-600 hover:underline">Xóa</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={Boolean(policyModal)} title={`Chỉnh sửa chính sách: ${policyModal?.slug || ''}`} onClose={() => setPolicyModal(null)} wide>
        {policyModal && (
          <form onSubmit={handleSavePolicy} className="grid gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Tiêu đề *</span><input required className="field" value={policyModal.title} onChange={(e) => setPolicyModal((p) => ({ ...p, title: e.target.value }))} /></label>
              <label><span className="label">Ngày cập nhật</span><input type="date" className="field" value={policyModal.modified || ''} onChange={(e) => setPolicyModal((p) => ({ ...p, modified: e.target.value }))} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={policyModal.isPending} onChange={(e) => setPolicyModal((p) => ({ ...p, isPending: e.target.checked }))} />
              Đánh dấu đang chờ nội dung chính thức (Pending)
            </label>
            <label>
              <span className="label">Nội dung HTML chính sách</span>
              <textarea rows="10" className="field font-mono text-xs" value={policyModal.html} onChange={(e) => setPolicyModal((p) => ({ ...p, html: e.target.value }))} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPolicyModal(null)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu chính sách'}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={Boolean(deleteMediaTarget)} title="Xóa tệp hình ảnh" message={`Xác nhận xóa file "${deleteMediaTarget?.originalName}" khỏi máy chủ?`} loading={saving} onCancel={() => setDeleteMediaTarget(null)} onConfirm={handleDeleteMedia} />
    </div>
  )
}
