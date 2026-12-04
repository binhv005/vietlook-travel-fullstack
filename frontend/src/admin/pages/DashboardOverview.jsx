import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  ArrowRight,
  Database,
  FileText,
  Inbox,
  Map,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useAdminAuth } from '../AdminAuthContext'
import { adminFetch } from '../adminApi'
import { StatusBadge, TableState } from '../AdminUi'

const TYPE_LABELS = {
  'trip-plan': 'Lập kế hoạch',
  booking: 'Đặt tour',
  'car-quote': 'Báo giá xe',
  'fast-track': 'Visa / Fast-track',
  partner: 'Đối tác B2B',
}

export default function DashboardOverview() {
  const outletContext = useOutletContext()
  const showToast = outletContext?.showToast
  const { user } = useAdminAuth()
  const isSuper = user?.role === 'super_admin'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [demoBusy, setDemoBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminFetch('/admin/stats')
      setData(res.data)
    } catch (err) {
      setError(err.message || 'Không tải được số liệu thống kê')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSeedDemo = async () => {
    setDemoBusy(true)
    try {
      const res = await adminFetch('/admin/demo-data', { method: 'POST' })
      const msg = res.data?.inserted
        ? `Đã tạo ${res.data.inserted} đơn yêu cầu mẫu cho Dashboard`
        : `Đã đồng bộ ${res.data?.totalDemo ?? 14} đơn yêu cầu mẫu cho Dashboard`
      showToast?.(msg, 'success')
      await load()
    } catch (err) {
      showToast?.(err.message || 'Không thể tạo dữ liệu mẫu', 'error')
    } finally {
      setDemoBusy(false)
    }
  }

  const handleClearDemo = async () => {
    setDemoBusy(true)
    try {
      const res = await adminFetch('/admin/demo-data', { method: 'DELETE' })
      showToast?.(`Đã xóa ${res.data?.deleted ?? 0} đơn yêu cầu mẫu`, 'info')
      await load()
    } catch (err) {
      showToast?.(err.message || 'Không thể xóa dữ liệu mẫu', 'error')
    } finally {
      setDemoBusy(false)
    }
  }

  if (loading || error || !data) {
    return <TableState loading={loading} error={error} empty={!data} onRetry={load} />
  }

  const { counts, inquiriesByType, inquiriesByStatus, dailyTrend, recentInquiries } = data
  const maxTrend = Math.max(1, ...dailyTrend.map((d) => d.count))
  const demoCount = counts.demoInquiries ?? 0

  const kpis = [
    { label: 'Yêu cầu mới', value: counts.inquiriesNew, sub: `Tổng ${counts.inquiriesTotal} yêu cầu`, tone: 'text-[#0f5ea8]', iconBg: 'bg-[#eef6fd] text-[#0f5ea8]', icon: Inbox, to: isSuper ? '/admin/inquiries' : '/admin' },
    { label: 'Tour & Trải nghiệm', value: counts.tours, sub: `+ ${counts.carRoutes} tuyến xe · ${counts.packages} gói nổi bật`, tone: 'text-ink', iconBg: 'bg-slate-100 text-slate-700', icon: Map, to: '/admin/tours' },
    { label: 'Bài viết Travel Guide', value: counts.posts, sub: `${counts.destinations} điểm đến chính`, tone: 'text-ink', iconBg: 'bg-amber-50 text-amber-700', icon: FileText, to: '/admin/posts' },
    { label: 'Đánh giá hiển thị', value: counts.reviewsPublished, sub: `Tổng ${counts.reviewsTotal} đánh giá · ${counts.pendingPolicies} chính sách chờ`, tone: 'text-emerald-700', iconBg: 'bg-emerald-50 text-emerald-700', icon: Star, to: '/admin/reviews' },
  ]

  return (
    <div className="space-y-6">
      {/* Demo Data Toolbar (super_admin only) */}
      {isSuper && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-[#eef6fd] text-[#0f5ea8]">
            <Database className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Dữ liệu mẫu Dashboard</p>
            <p className="text-xs text-muted">
              {demoCount > 0
                ? `Đang có ${demoCount} đơn yêu cầu mẫu (VL-DEMO-*) hiển thị trên biểu đồ và danh sách.`
                : 'Tạo nhanh 14 đơn khách hàng mẫu trải đều 14 ngày gần nhất để xem trước biểu đồ và thống kê.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={demoBusy}
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${demoBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
          <button
            type="button"
            disabled={demoBusy}
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f5ea8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0d4d8a] disabled:opacity-60"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {demoCount > 0 ? 'Cập nhật lại dữ liệu mẫu' : 'Tạo dữ liệu mẫu'}
          </button>
          {demoCount > 0 && (
            <button
              type="button"
              disabled={demoBusy}
              onClick={handleClearDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Xóa dữ liệu mẫu ({demoCount})
            </button>
          )}
        </div>
      </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const KpiIcon = k.icon
          return (
            <Link key={k.label} to={k.to} className="rounded-2xl border border-line bg-white p-5 transition hover:border-brand/40 hover:shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">{k.label}</p>
                <span className={`grid size-8 place-items-center rounded-lg ${k.iconBg}`}>
                  <KpiIcon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className={`mt-2 text-3xl font-extrabold ${k.tone}`}>{k.value}</p>
              <p className="mt-1.5 text-xs text-muted">{k.sub}</p>
            </Link>
          )
        })}
      </div>

      {/* Chart + Breakdown */}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#eef6fd] text-[#0f5ea8]">
                <TrendingUp className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Xu hướng yêu cầu từ khách hàng (14 ngày gần nhất)</h2>
                <p className="text-xs text-muted">Số liệu thực tế ghi nhận từ 5 biểu mẫu trên website</p>
              </div>
            </div>
            <span className="rounded-lg bg-[#eef6fd] px-2.5 py-1 text-xs font-semibold text-[#0f5ea8]">
              Tổng: {dailyTrend.reduce((acc, d) => acc + d.count, 0)} đơn
            </span>
          </div>
          <div className="flex h-44 items-end gap-1.5 pt-4">
            {dailyTrend.map((d) => {
              const pct = Math.round((d.count / maxTrend) * 100)
              return (
                <div key={d.date} className="group flex flex-1 flex-col items-center gap-1.5" title={`${d.date}: ${d.count}`}>
                  <span className="text-[10px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">{d.count}</span>
                  <div className="flex h-32 w-full items-end rounded-md bg-slate-100 p-0.5">
                    <div
                      className="w-full rounded bg-[#0f5ea8] transition-all group-hover:bg-[#f29111]"
                      style={{ height: `${d.count ? Math.max(pct, 8) : 2}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted">{d.date.slice(5)}</span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-white p-5">
          <h2 className="text-sm font-bold text-ink">Phân bổ theo dịch vụ &amp; trạng thái</h2>
          <div className="space-y-2.5">
            {Object.entries(inquiriesByType).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between text-sm">
                <span className="text-muted">{TYPE_LABELS[type] || type}</span>
                <span className="font-bold text-ink">{count}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-line pt-4">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">Theo trạng thái xử lý</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(inquiriesByStatus).map(([st, cnt]) => (
                <span key={st} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs">
                  <StatusBadge value={st} />
                  <b className="text-ink">{cnt}</b>
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Inquiries (super_admin only — contains PII) */}
      {isSuper && (
        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Yêu cầu gần đây</h2>
            <Link to="/admin/inquiries" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Xem tất cả
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Chưa có yêu cầu nào được gửi từ khách hàng.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase text-muted">
                    <th className="py-2.5 pr-4">Mã tham chiếu</th>
                    <th className="py-2.5 pr-4">Loại</th>
                    <th className="py-2.5 pr-4">Khách hàng</th>
                    <th className="py-2.5 pr-4">Trạng thái</th>
                    <th className="py-2.5">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentInquiries.map((inq) => (
                    <tr key={inq.referenceCode} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-brand">{inq.referenceCode}</td>
                      <td className="py-2.5 pr-4 text-xs">{TYPE_LABELS[inq.type] || inq.type}</td>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-ink">{inq.fullName || '—'}</p>
                        <p className="text-xs text-muted">{inq.email || inq.preferredContact || '—'}</p>
                      </td>
                      <td className="py-2.5 pr-4"><StatusBadge value={inq.status} /></td>
                      <td className="py-2.5 text-xs text-muted">{new Date(inq.createdAt).toLocaleString('vi-VN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
