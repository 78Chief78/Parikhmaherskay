// API types matching backend schemas

// Auth
export interface User {
  id: string
  email: string
  first_name: string
  last_name: string | null
  phone: string | null
  role: 'client' | 'barber' | 'admin'
  telegram_id: string | null
  is_active: boolean
  created_at: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  first_name: string
  last_name?: string
  phone?: string
}

// Services
export interface Category {
  id: string
  name: string
  sort_order: number
  is_active: boolean
}

export interface Service {
  id: string
  category_id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  is_active: boolean
  category?: Category
}

// Barbers
export interface StaffServiceItem {
  id: string
  service_id: string
  service_name: string | null
  service_price: number | null
}

export interface Barber {
  id: string
  first_name: string
  last_name: string | null
  services: StaffServiceItem[]
}

// Appointments
export interface Appointment {
  id: string
  client_id: string
  barber_id: string
  service_id: string
  appointment_date: string
  start_time: string
  end_time: string
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  cancellation_reason: string | null
  created_at: string
  client_name?: string
  barber_name?: string
  service_name?: string
  service_duration?: number
  service_price?: number
}

export interface AppointmentCreate {
  service_id: string
  barber_id: string
  appointment_date: string
  start_time: string
}

export interface TimeSlot {
  start_time: string
  end_time: string
  available: boolean
}

// Working Hours
export interface WorkingHours {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

// Notes
export interface BarberNote {
  id: string
  client_id: string
  barber_id: string
  content: string
  created_at: string
  client_name?: string
}

// Buffer
export interface BufferSetting {
  id: string
  user_id: string | null
  buffer_minutes: number
  created_at: string
}
