import { Route, Routes } from 'react-router-dom'
import { AdminAuthProvider, RequireAdmin, RequireSuperAdmin } from './AdminAuthContext'
import AdminLayout from './AdminLayout'
import AdminLogin from './pages/AdminLogin'
import DashboardOverview from './pages/DashboardOverview'
import InquiriesPage from './pages/InquiriesPage'
import ToursPage from './pages/ToursPage'
import PackagesPage from './pages/PackagesPage'
import PostsPage from './pages/PostsPage'
import ServicesPage from './pages/ServicesPage'
import ReviewsPartnersPage from './pages/ReviewsPartnersPage'
import SettingsPoliciesPage from './pages/SettingsPoliciesPage'
import UsersPage from './pages/UsersPage'

export default function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<DashboardOverview />} />
          <Route
            path="inquiries"
            element={
              <RequireSuperAdmin>
                <InquiriesPage />
              </RequireSuperAdmin>
            }
          />
          <Route path="tours" element={<ToursPage />} />
          <Route path="packages" element={<PackagesPage />} />
          <Route path="posts" element={<PostsPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="reviews" element={<ReviewsPartnersPage />} />
          <Route path="settings" element={<SettingsPoliciesPage />} />
          <Route
            path="users"
            element={
              <RequireSuperAdmin>
                <UsersPage />
              </RequireSuperAdmin>
            }
          />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
