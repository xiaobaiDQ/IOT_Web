import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import useUserStore from './stores/userStore'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DeviceListPage from './pages/DeviceListPage'
import DeviceDetailPage from './pages/DeviceDetailPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminProductsPage from './pages/admin/AdminProductsPage'
import AdminDevicesPage from './pages/admin/AdminDevicesPage'
import AdminLogsPage from './pages/admin/AdminLogsPage'

function PrivateRoute({ children }) {
  const token = useUserStore((s) => s.token)
  return token ? children : <Navigate to="/login" />
}

function AdminRoute({ children }) {
  const user = useUserStore((s) => s.user)
  if (!user) return null
  return user.role === 'admin' ? children : <Navigate to="/" />
}

export default function App() {
  const { token, fetchUser } = useUserStore()

  useEffect(() => {
    if (token) fetchUser()
  }, [token, fetchUser])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<DeviceListPage />} />
          <Route path="devices/:deviceId" element={<DeviceDetailPage />} />
          <Route
            path="admin/users"
            element={<AdminRoute><AdminUsersPage /></AdminRoute>}
          />
          <Route
            path="admin/products"
            element={<AdminRoute><AdminProductsPage /></AdminRoute>}
          />
          <Route
            path="admin/devices"
            element={<AdminRoute><AdminDevicesPage /></AdminRoute>}
          />
          <Route
            path="admin/logs"
            element={<AdminRoute><AdminLogsPage /></AdminRoute>}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
