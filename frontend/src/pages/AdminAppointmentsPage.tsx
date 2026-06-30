import { useState, useEffect } from 'react'
import { adminApi } from '../api'
import { Appointment } from '../types'
import { Calendar, Filter, User, Scissors } from 'lucide-react'

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    status: '',
    barber_id: '',
  })

  useEffect(() => {
    loadAppointments()
  }, [])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (filters.date_from) params.date_from = filters.date_from
      if (filters.date_to) params.date_to = filters.date_to
      if (filters.status) params.status = filters.status
      if (filters.barber_id) params.barber_id = filters.barber_id
      const res = await adminApi.listAppointments(params)
      setAppointments(res.data)
    } catch (err) {
      console.error('Failed to load appointments', err)
    } finally {
      setLoading(false)
    }
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает',
    confirmed: 'Подтверждена',
    cancelled: 'Отменена',
    completed: 'Завершена',
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Все записи</h1>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={16} />
          <span className="font-medium text-sm">Фильтры</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-gray-500">С даты</label>
            <input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} className="input-field text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-500">По дату</label>
            <input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} className="input-field text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Статус</label>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="input-field text-sm">
              <option value="">Все</option>
              <option value="pending">Ожидает</option>
              <option value="confirmed">Подтверждена</option>
              <option value="completed">Завершена</option>
              <option value="cancelled">Отменена</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={loadAppointments} className="btn-primary w-full text-sm">Применить</button>
          </div>
        </div>
      </div>

      {/* Appointments table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Calendar className="mx-auto mb-3" size={48} />
          <p>Записей не найдено</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-2 font-medium">Дата</th>
                <th className="text-left py-3 px-2 font-medium">Время</th>
                <th className="text-left py-3 px-2 font-medium">Клиент</th>
                <th className="text-left py-3 px-2 font-medium">Мастер</th>
                <th className="text-left py-3 px-2 font-medium">Услуга</th>
                <th className="text-left py-3 px-2 font-medium">Цена</th>
                <th className="text-left py-3 px-2 font-medium">Статус</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt.id} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-3 px-2">{appt.appointment_date}</td>
                  <td className="py-3 px-2">{appt.start_time?.slice(0, 5)} - {appt.end_time?.slice(0, 5)}</td>
                  <td className="py-3 px-2">{appt.client_name}</td>
                  <td className="py-3 px-2">{appt.barber_name}</td>
                  <td className="py-3 px-2">{appt.service_name}</td>
                  <td className="py-3 px-2">{appt.service_price} ₽</td>
                  <td className="py-3 px-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium status-${appt.status}`}>
                      {statusLabels[appt.status] || appt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
