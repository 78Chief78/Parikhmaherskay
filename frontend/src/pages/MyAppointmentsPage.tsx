import { useState, useEffect } from 'react'
import { appointmentsApi } from '../api'
import { Appointment } from '../types'
import { Calendar, Clock, User, Scissors, X, CheckCircle, XCircle } from 'lucide-react'

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [filter, setFilter] = useState<string>('upcoming')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAppointments()
  }, [filter])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const res = await appointmentsApi.my(filter)
      setAppointments(res.data)
    } catch (err) {
      console.error('Failed to load appointments', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (id: string) => {
    if (!confirm('Вы уверены, что хотите отменить запись?')) return
    try {
      await appointmentsApi.cancel(id)
      loadAppointments()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка отмены записи')
    }
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает подтверждения',
    confirmed: 'Подтверждена',
    cancelled: 'Отменена',
    completed: 'Завершена',
  }

  const statusIcons: Record<string, React.ReactNode> = {
    pending: <Clock size={16} className="text-yellow-500" />,
    confirmed: <CheckCircle size={16} className="text-green-500" />,
    cancelled: <XCircle size={16} className="text-red-500" />,
    completed: <CheckCircle size={16} className="text-blue-500" />,
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Мои записи</h1>

      {/* Filters */}
      <div className="flex gap-2">
        {[
          { key: 'upcoming', label: 'Предстоящие' },
          { key: 'past', label: 'Прошедшие' },
          { key: 'cancelled', label: 'Отменённые' },
          { key: '', label: 'Все' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              filter === f.key
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Appointments list */}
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
        <div className="space-y-3">
          {appointments.map((appt) => (
            <div key={appt.id} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium status-${appt.status}`}>
                    {statusIcons[appt.status]}
                    {statusLabels[appt.status]}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Scissors size={16} className="text-primary-500" />
                    <span>{appt.service_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-gray-400" />
                    <span>{appt.barber_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-gray-400" />
                    <span>{appt.appointment_date} в {appt.start_time?.slice(0, 5)}</span>
                  </div>
                </div>
                {appt.service_price && (
                  <div className="text-sm text-gray-500 mt-1">
                    Стоимость: {appt.service_price} ₽
                  </div>
                )}
              </div>
              {(appt.status === 'pending' || appt.status === 'confirmed') && (
                <button
                  onClick={() => handleCancel(appt.id)}
                  className="btn-danger text-sm flex items-center gap-1 self-start"
                >
                  <X size={16} />
                  Отменить
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
