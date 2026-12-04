import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { apiFetch } from '../../services/api'
import { adminFetch } from '../adminApi'
import { ConfirmModal, ImageInput, Modal, TableState } from '../AdminUi'
import { cdn } from '../../img'

export default function ServicesPage() {
  const { showToast } = useOutletContext()
  const [tab, setTab] = useState('destinations')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [destinations, setDestinations] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [cities, setCities] = useState([])
  const [fastTrack, setFastTrack] = useState({ airports: [], packages: [] })
  const [experiences, setExperiences] = useState([])

  const [modal, setModal] = useState(null) // { kind, editing, form }
  const [saving, setSaving] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [destRes, carsRes, ftRes, expRes] = await Promise.all([
        adminFetch('/admin/destinations'),
        apiFetch('/cars/overview'),
        apiFetch('/fast-track'),
        adminFetch('/admin/experiences'),
      ])
      setDestinations(destRes.data || [])
      setVehicles(carsRes.data.vehicles || [])
      setCities(carsRes.data.cities || [])
      setFastTrack(ftRes.data || { airports: [], packages: [] })
      setExperiences(expRes.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const openModal = (kind, editing, form) => {
    setFormErr('')
    setModal({ kind, editing, form })
  }

  const setField = (k, v) => setModal((m) => ({ ...m, form: { ...m.form, [k]: v } }))

  const handleSave = async (e) => {
    e.preventDefault()
    if (!modal) return
    setSaving(true)
    setFormErr('')
    try {
      const { kind, editing, form } = modal
      if (kind === 'destination') {
        const body = { ...form, tags: form.tagsText.split(',').map((s) => s.trim()).filter(Boolean), more: Number(form.more) || 0, sortOrder: Number(form.sortOrder) || 0 }
        await adminFetch(editing ? `/admin/destinations/${editing}` : '/admin/destinations', { method: editing ? 'PUT' : 'POST', body })
      } else if (kind === 'vehicle') {
        const body = { ...form, seats: Number(form.seats), price: form.price === '' ? null : Number(form.price), thumbs: form.thumbsText.split('\n').map((s) => s.trim()).filter(Boolean), sortOrder: Number(form.sortOrder) || 0 }
        await adminFetch(editing ? `/admin/vehicles/${editing}` : '/admin/vehicles', { method: editing ? 'PUT' : 'POST', body })
      } else if (kind === 'city') {
        const body = { ...form, sortOrder: Number(form.sortOrder) || 0 }
        await adminFetch(editing ? `/admin/car-cities/${editing}` : '/admin/car-cities', { method: editing ? 'PUT' : 'POST', body })
      } else if (kind === 'fasttrack') {
        const prices = {}
        for (const a of fastTrack.airports) {
          const raw = form.prices[a.code]
          prices[a.code] = raw === '' || raw === null || raw === undefined ? null : Number(raw)
        }
        await adminFetch(`/admin/fast-track/${editing}`, {
          method: 'PUT',
          body: { group: form.group, en: form.en, zh: form.zh, desc: { en: form.descEn, zh: form.descZh }, prices },
        })
      } else if (kind === 'experience') {
        const body = { ...form, price: form.price === '' ? null : Number(form.price), sortOrder: Number(form.sortOrder) || 0 }
        await adminFetch(editing ? `/admin/experiences/${editing}` : '/admin/experiences', { method: editing ? 'PUT' : 'POST', body })
      }
      setModal(null)
      showToast('Đã lưu thay đổi thành công.')
      loadAll()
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
      loadAll()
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
          ['destinations', `Điểm đến (${destinations.length})`],
          ['cars', `Đội xe (${vehicles.length}) & Thành phố (${cities.length})`],
          ['fasttrack', `Visa & Fast-Track (${fastTrack.packages.length}×${fastTrack.airports.length})`],
          ['experiences', `Culture & Cruises (${experiences.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${tab === k ? 'bg-[#0f5ea8] text-white' : 'text-ink hover:bg-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <TableState loading={loading} error={error} empty={false} onRetry={loadAll} />

      {!loading && !error && tab === 'destinations' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openModal('destination', null, { region: 'north', name: '', img: '/img/tour/ha-long.webp', tagsText: '', more: 0, desc: '', sortOrder: 1 })}
              className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b2c4d]"
            >
              + Thêm Điểm đến
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {destinations.map((d) => (
              <div key={d.id} className="flex gap-3 rounded-2xl border border-line bg-white p-4">
                <img src={cdn(d.img)} alt={d.name} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase text-[#f29111]">{d.region}</span>
                  <h3 className="truncate font-bold text-ink">{d.name}</h3>
                  <p className="line-clamp-2 text-xs text-muted">{d.desc}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openModal('destination', d.id, { region: d.region, name: d.name, img: d.img, tagsText: d.tags.join(', '), more: d.more, desc: d.desc, sortOrder: d.sortOrder })}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ title: d.name, url: `/admin/destinations/${d.id}` })}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && !error && tab === 'cars' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-ink">Dòng xe (Vehicles)</h2>
              <button
                type="button"
                onClick={() => openModal('vehicle', null, { key: '', name: '', seats: 4, models: '', img: '/l1/sedan-studio.webp', studio: true, thumbsText: '', price: '', sortOrder: 10 })}
                className="rounded-xl bg-[#0f5ea8] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                + Thêm xe
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((v, idx) => (
                <div key={v.key} className="rounded-xl border border-line p-4">
                  <img src={cdn(v.img)} alt={v.name} className="h-24 w-full object-contain bg-slate-50 rounded-lg" />
                  <h3 className="mt-2 font-bold text-ink">{v.name} ({v.seats} chỗ)</h3>
                  <p className="text-xs text-muted">{v.models}</p>
                  <p className="mt-1 text-xs font-semibold text-brand">{v.price ? `Từ USD ${v.price}` : 'Theo yêu cầu'}</p>
                  <div className="mt-3 flex gap-3">
                    <button
                      type="button"
                      onClick={() => openModal('vehicle', v.key, { key: v.key, name: v.name, seats: v.seats, models: v.models, img: v.img, studio: v.studio, thumbsText: (v.thumbs || []).join('\n'), price: v.price ?? '', sortOrder: idx + 1 })}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Sửa
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ title: v.name, url: `/admin/vehicles/${v.key}` })} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-ink">Thành phố dịch vụ xe riêng</h2>
              <button
                type="button"
                onClick={() => openModal('city', null, { slug: '', name: '', type: '', airport: '', img: '/img/tour/hanoi6.webp', tile: '/img/tour/hanoi6.webp', sortOrder: 10 })}
                className="rounded-xl bg-[#0f5ea8] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                + Thêm thành phố
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs uppercase text-muted">
                  <tr><th className="py-2">Thành phố</th><th className="py-2">Nhãn tuyến xe</th><th className="py-2">Sân bay</th><th className="py-2 text-right">Thao tác</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {cities.map((c, idx) => (
                    <tr key={c.slug}>
                      <td className="py-2.5 font-semibold">{c.name}</td>
                      <td className="py-2.5 text-xs text-muted">{c.type}</td>
                      <td className="py-2.5 text-xs text-muted">{c.airport}</td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button type="button" onClick={() => openModal('city', c.slug, { ...c, sortOrder: idx + 1 })} className="mr-3 text-xs font-semibold text-brand hover:underline">Sửa</button>
                        <button type="button" onClick={() => setDeleteTarget({ title: c.name, url: `/admin/car-cities/${c.slug}` })} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {!loading && !error && tab === 'fasttrack' && (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Gói dịch vụ (EN / ZH)</th>
                  {fastTrack.airports.map((a) => <th key={a.code} className="px-3 py-3 text-center">{a.code}</th>)}
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {fastTrack.packages.map((f) => (
                  <tr key={f.n} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-muted">{f.n}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{f.en}</p>
                      <p className="text-xs text-muted">{f.zh} · <span className="uppercase">{f.group}</span></p>
                    </td>
                    {fastTrack.airports.map((a) => (
                      <td key={a.code} className="px-3 py-3 text-center font-semibold">
                        {f.prices[a.code] !== null && f.prices[a.code] !== undefined ? `$${f.prices[a.code]}` : '—'}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openModal('fasttrack', f.n, { group: f.group, en: f.en, zh: f.zh, descEn: f.desc.en, descZh: f.desc.zh, prices: { ...f.prices } })}
                        className="rounded-lg border border-line px-3 py-1 text-xs font-semibold text-brand hover:bg-brand-light"
                      >
                        Sửa giá
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && tab === 'experiences' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openModal('experience', null, { category: 'culture', title: '', img: '/img/tour/ha-long.webp', price: '', sortOrder: 1 })}
              className="rounded-xl bg-[#0f5ea8] px-4 py-2 text-xs font-semibold text-white"
            >
              + Thêm Trải nghiệm
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {experiences.map((ex) => (
              <div key={ex.id} className="rounded-2xl border border-line bg-white p-4">
                <img src={cdn(ex.img)} alt={ex.title} className="aspect-[16/10] w-full rounded-xl object-cover" />
                <span className="mt-2 inline-block text-[11px] font-bold uppercase text-[#f29111]">{ex.category}</span>
                <h3 className="line-clamp-2 text-sm font-bold text-ink">{ex.title}</h3>
                <p className="mt-1 text-xs text-muted">{ex.price ? `USD ${ex.price}` : 'On request'}</p>
                <div className="mt-3 flex gap-3">
                  <button type="button" onClick={() => openModal('experience', ex.id, { ...ex, price: ex.price ?? '' })} className="text-xs font-semibold text-brand hover:underline">Sửa</button>
                  <button type="button" onClick={() => setDeleteTarget({ title: ex.title, url: `/admin/experiences/${ex.id}` })} className="text-xs font-semibold text-red-600 hover:underline">Xóa</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={Boolean(modal)} title={modal?.editing ? 'Chỉnh sửa dữ liệu' : 'Thêm mới'} onClose={() => setModal(null)} wide>
        {modal && (
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
            {modal.kind === 'destination' && (
              <>
                <label><span className="label">Vùng miền</span><select className="field" value={modal.form.region} onChange={(e) => setField('region', e.target.value)}><option value="north">north</option><option value="central">central</option><option value="south">south</option></select></label>
                <label><span className="label">Tên điểm đến *</span><input required className="field" value={modal.form.name} onChange={(e) => setField('name', e.target.value)} /></label>
                <label><span className="label">Tags (dấu phẩy)</span><input className="field" value={modal.form.tagsText} onChange={(e) => setField('tagsText', e.target.value)} /></label>
                <label><span className="label">Số điểm thêm (+more)</span><input type="number" className="field" value={modal.form.more} onChange={(e) => setField('more', e.target.value)} /></label>
                <div className="sm:col-span-2"><ImageInput value={modal.form.img} onChange={(v) => setField('img', v)} /></div>
                <label className="sm:col-span-2"><span className="label">Mô tả *</span><textarea required rows="2" className="field" value={modal.form.desc} onChange={(e) => setField('desc', e.target.value)} /></label>
              </>
            )}

            {modal.kind === 'vehicle' && (
              <>
                <label><span className="label">Key (slug) *</span><input required disabled={Boolean(modal.editing)} className="field disabled:bg-slate-100" value={modal.form.key} onChange={(e) => setField('key', e.target.value)} /></label>
                <label><span className="label">Tên dòng xe *</span><input required className="field" value={modal.form.name} onChange={(e) => setField('name', e.target.value)} /></label>
                <label><span className="label">Số chỗ *</span><input required type="number" className="field" value={modal.form.seats} onChange={(e) => setField('seats', e.target.value)} /></label>
                <label><span className="label">Giá từ (USD, trống = theo yêu cầu)</span><input type="number" className="field" value={modal.form.price} onChange={(e) => setField('price', e.target.value)} /></label>
                <label className="sm:col-span-2"><span className="label">Mẫu xe *</span><input required className="field" value={modal.form.models} onChange={(e) => setField('models', e.target.value)} /></label>
                <div className="sm:col-span-2"><ImageInput label="Ảnh chính *" value={modal.form.img} onChange={(v) => setField('img', v)} /></div>
                <label className="sm:col-span-2"><span className="label">Ảnh gallery phụ (mỗi dòng 1 URL)</span><textarea rows="3" className="field text-xs" value={modal.form.thumbsText} onChange={(e) => setField('thumbsText', e.target.value)} /></label>
              </>
            )}

            {modal.kind === 'city' && (
              <>
                <label><span className="label">Slug *</span><input required disabled={Boolean(modal.editing)} className="field disabled:bg-slate-100" value={modal.form.slug} onChange={(e) => setField('slug', e.target.value)} /></label>
                <label><span className="label">Tên thành phố *</span><input required className="field" value={modal.form.name} onChange={(e) => setField('name', e.target.value)} /></label>
                <label><span className="label">Nhãn lọc tuyến xe (type) *</span><input required className="field" value={modal.form.type} onChange={(e) => setField('type', e.target.value)} /></label>
                <label><span className="label">Sân bay *</span><input required className="field" value={modal.form.airport} onChange={(e) => setField('airport', e.target.value)} /></label>
                <div className="sm:col-span-2"><ImageInput label="Ảnh Banner *" value={modal.form.img} onChange={(v) => setField('img', v)} /></div>
                <div className="sm:col-span-2"><ImageInput label="Ảnh Mega Menu Tile *" value={modal.form.tile} onChange={(v) => setField('tile', v)} /></div>
              </>
            )}

            {modal.kind === 'fasttrack' && (
              <>
                <label><span className="label">Nhóm</span><select className="field" value={modal.form.group} onChange={(e) => setField('group', e.target.value)}><option value="arrival">arrival</option><option value="departure">departure</option><option value="extra">extra</option></select></label>
                <label><span className="label">Tên tiếng Anh *</span><input required className="field" value={modal.form.en} onChange={(e) => setField('en', e.target.value)} /></label>
                <label className="sm:col-span-2"><span className="label">Tên tiếng Trung *</span><input required className="field" value={modal.form.zh} onChange={(e) => setField('zh', e.target.value)} /></label>
                <label className="sm:col-span-2"><span className="label">Mô tả EN *</span><input required className="field" value={modal.form.descEn} onChange={(e) => setField('descEn', e.target.value)} /></label>
                <label className="sm:col-span-2"><span className="label">Mô tả ZH *</span><input required className="field" value={modal.form.descZh} onChange={(e) => setField('descZh', e.target.value)} /></label>
                <div className="sm:col-span-2">
                  <span className="label">Bảng giá theo sân bay (USD — để trống nếu sân bay không hỗ trợ)</span>
                  <div className="grid grid-cols-5 gap-2">
                    {fastTrack.airports.map((a) => (
                      <label key={a.code} className="text-center">
                        <span className="block text-xs font-bold text-muted">{a.code}</span>
                        <input
                          type="number"
                          min="0"
                          className="field mt-1 text-center !px-2 !py-1.5"
                          value={modal.form.prices[a.code] ?? ''}
                          onChange={(e) => setField('prices', { ...modal.form.prices, [a.code]: e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {modal.kind === 'experience' && (
              <>
                <label><span className="label">Nhóm</span><select className="field" value={modal.form.category} onChange={(e) => setField('category', e.target.value)}><option value="culture">culture</option><option value="cruises">cruises</option></select></label>
                <label><span className="label">Giá từ (USD, trống = theo yêu cầu)</span><input type="number" className="field" value={modal.form.price} onChange={(e) => setField('price', e.target.value)} /></label>
                <label className="sm:col-span-2"><span className="label">Tiêu đề *</span><input required className="field" value={modal.form.title} onChange={(e) => setField('title', e.target.value)} /></label>
                <div className="sm:col-span-2"><ImageInput label="Ảnh *" value={modal.form.img} onChange={(v) => setField('img', v)} /></div>
              </>
            )}

            {formErr && <p className="sm:col-span-2 text-sm font-medium text-red-600">{formErr}</p>}
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#0f5ea8] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu'}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={Boolean(deleteTarget)} title="Xác nhận xóa" message={`Bạn có chắc muốn xóa "${deleteTarget?.title}"?`} loading={saving} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
    </div>
  )
}
