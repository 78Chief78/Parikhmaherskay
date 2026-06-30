import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import ClientLayout from './layouts/ClientLayout'
import BarberLayout from './layouts/BarberLayout'
import AdminLayout from './layouts/AdminLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import HomePage from './pages/HomePage'
import ServicesPage from './pages/ServicesPage'
import BookingPage from './pages/BookingPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import ProfilePage from './pages/ProfilePage'
import BarberSchedulePage from './pages/BarberSchedulePage'
import BarberNotesPage from './pages/BarberNotesPage'
import BarberHoursPage from './pages/BarberHoursPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminServicesPage from './pages/AdminServicesPage'
import AdminStaffPage from './pages/AdminStaffPage'
import AdminAppointmentsPage from './pages/AdminAppointmentsPage'
import AdminClientsPage from './pages/AdminClientsPage'
import AdminSettingsPage from './pages/AdminSettingsPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Client routes */}
          <Route element={<ClientLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route
              path="/booking"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <BookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/appointments"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Barber routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['barber', 'admin']}>
                <BarberLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/barber/schedule" element={<BarberSchedulePage />} />
            <Route path="/barber/notes" element={<BarberNotesPage />} />
            <Route path="/barber/hours" element={<BarberHoursPage />} />
          </Route>

          {/* Admin routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/services" element={<AdminServicesPage />} />
            <Route path="/admin/staff" element={<AdminStaffPage />} />
            <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
            <Route path="/admin/clients" element={<AdminClientsPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
