import axios from 'axios'

const API_BASE = '/api/v1'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: attach access token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor: handle 401 and try refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE}/auth/refresh`, {
            refresh_token: refreshToken,
          })
          const { access_token, refresh_token } = res.data
          localStorage.setItem('access_token', access_token)
          localStorage.setItem('refresh_token', refresh_token)
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return api(originalRequest)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      } else {
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// ─── Auth API ───
export const authApi = {
  register: (data: import('../types').RegisterRequest) =>
    api.post('/auth/register', data),
  login: (data: import('../types').LoginRequest) =>
    api.post('/auth/login', data),
  refresh: (refresh_token: string) =>
    api.post('/auth/refresh', { refresh_token }),
  me: () => api.get('/auth/me'),
  updateMe: (data: { first_name?: string; last_name?: string; phone?: string }) =>
    api.put('/auth/me', data),
  changePassword: (old_password: string, new_password: string) =>
    api.put('/auth/password', { old_password, new_password }),
  linkTelegram: (telegram_id: string) =>
    api.post('/auth/link-telegram', { telegram_id }),
}

// ─── Services API ───
export const servicesApi = {
  listCategories: () => api.get('/categories'),
  listServices: (category_id?: string) =>
    api.get('/services', { params: category_id ? { category_id } : {} }),
  getService: (id: string) => api.get(`/services/${id}`),
}

// ─── Barbers API ───
export const barbersApi = {
  list: (service_id?: string) =>
    api.get('/barbers', { params: service_id ? { service_id } : {} }),
  get: (id: string) => api.get(`/barbers/${id}`),
  getWorkingHours: (id: string) => api.get(`/barbers/${id}/working-hours`),
  getAvailableSlots: (barber_id: string, date: string, service_id: string) =>
    api.get(`/barbers/${barber_id}/available-slots`, { params: { date, service_id } }),
}

// ─── Appointments API ───
export const appointmentsApi = {
  create: (data: import('../types').AppointmentCreate) =>
    api.post('/appointments', data),
  my: (status?: string) =>
    api.get('/appointments/my', { params: status ? { status } : {} }),
  cancel: (id: string) => api.delete(`/appointments/${id}`),
  barberList: (date?: string, week?: boolean) =>
    api.get('/appointments/barber', { params: { date, week } }),
  confirm: (id: string) => api.put(`/appointments/barber/${id}/confirm`),
  reject: (id: string) => api.put(`/appointments/barber/${id}/reject`),
  complete: (id: string) => api.put(`/appointments/barber/${id}/complete`),
}

// ─── Notes API ───
export const notesApi = {
  list: (client_id?: string) =>
    api.get('/barber/notes', { params: client_id ? { client_id } : {} }),
  create: (client_id: string, content: string) =>
    api.post('/barber/notes', { client_id, content }),
  update: (id: string, content: string) =>
    api.put(`/barber/notes/${id}`, { content }),
  delete: (id: string) => api.delete(`/barber/notes/${id}`),
}

// ─── Admin API ───
export const adminApi = {
  // Staff
  listStaff: () => api.get('/admin/staff'),
  createStaff: (data: { email: string; password: string; first_name: string; last_name?: string; phone?: string }) =>
    api.post('/admin/staff', data),
  updateStaff: (id: string, data: { first_name?: string; last_name?: string; phone?: string; is_active?: boolean }) =>
    api.put(`/admin/staff/${id}`, data),
  deleteStaff: (id: string) => api.delete(`/admin/staff/${id}`),
  assignServices: (id: string, service_ids: string[]) =>
    api.put(`/admin/staff/${id}/services`, { service_ids }),

  // Services
  createService: (data: { category_id: string; name: string; description?: string; duration_minutes: number; price: number }) =>
    api.post('/admin/services', data),
  updateService: (id: string, data: { category_id?: string; name?: string; description?: string; duration_minutes?: number; price?: number; is_active?: boolean }) =>
    api.put(`/admin/services/${id}`, data),
  deleteService: (id: string) => api.delete(`/admin/services/${id}`),

  // Categories
  listAllCategories: () => api.get('/admin/categories'),
  createCategory: (data: { name: string; sort_order?: number }) =>
    api.post('/admin/categories', data),
  updateCategory: (id: string, data: { name?: string; sort_order?: number; is_active?: boolean }) =>
    api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id: string) => api.delete(`/admin/categories/${id}`),

  // Buffer
  listBufferSettings: () => api.get('/admin/buffer-settings'),
  updateGlobalBuffer: (buffer_minutes: number) =>
    api.put('/admin/buffer-settings', { buffer_minutes }),
  updateBarberBuffer: (barber_id: string, buffer_minutes: number) =>
    api.put(`/admin/buffer-settings/${barber_id}`, { buffer_minutes }),

  // Appointments
  listAppointments: (params: { barber_id?: string; service_id?: string; date_from?: string; date_to?: string; status?: string }) =>
    api.get('/admin/appointments', { params }),
  getAppointment: (id: string) => api.get(`/admin/appointments/${id}`),

  // Clients
  listClients: (search?: string) =>
    api.get('/admin/clients', { params: search ? { search } : {} }),
  getClient: (id: string) => api.get(`/admin/clients/${id}`),
  getClientHistory: (id: string) => api.get(`/admin/clients/${id}/history`),
}

export default api
