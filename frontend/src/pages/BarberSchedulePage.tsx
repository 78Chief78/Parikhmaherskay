import { useState, useEffect } from 'react'
import { appointmentsApi } from '../api'
import { Appointment } from '../types'
import { format } from 'date-fns'
import { CheckCircle, XCircle, Clock, User, Scissors } from 'lucide-react'

export default function BarberSchedulePage() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [view, setView] = useState<'day' | 'week'>('day')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAppointments()
  }, [selectedDate, view])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const res = await appointmentsApi.barberList(selectedDate, view === 'week')
      setAppointments(res.data)
    } catch (err) {
      console.error('Failed to load appointments', err)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async (id: string) => {
    try {
      await appointmentsApi.confirm(id)
      loadAppointments()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleReject = async (id: string) => {
    if (!confirm('Отклонить запись?')) return
    try {
      await appointmentsApi.reject(id)
      loadAppointments()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleComplete = async (id: string) => {
    try {
      await appointmentsApi.complete(id)
      loadAppointments()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка')
    }
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает',
    confirmed: 'Подтверждена',
    completed: 'Завершена',
    cancelled: 'Отменена',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-3xl font-bold">Расписание</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView('day')}
            className={`px-3 py-1 rounded-lg text-sm ${view === 'day' ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}
          >
            День
          </button>
          <button
            onClick={() => setView('week')}
            className={`px-3 py-1 rounded-lg text-sm ${view === 'week' ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}
          >
            Неделя
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="input-field w-auto"
        />
        <button
          onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
          className="btn-secondary text-sm"
        >
          Сегодня
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Clock className="mx-auto mb-3" size={48} />
          <p>Записей на выбранный период нет</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => (
            <div key={appt.id} className="card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium status-${appt.status}`}>
                      {statusLabels[appt.status]}
                    </span>
                    <span className="text-sm text-gray-500">
                      {appt.appointment_date} • {appt.start_time?.slice(0, 5)} - {appt.end_time?.slice(0, 5)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-gray-400" />
                      <span>{appt.client_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Scissors size={16} className="text-primary-500" />
                      <span>{appt.service_name}</span>
                    </div>
                    <div className="text-gray-500">
                      {appt.service_price} ₽
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 self-start">
                  {appt.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleConfirm(appt.id)}
                        className="btn-primary text-sm flex items-center gap-1"
                      >
                        <CheckCircle size={16} /> Подтвердить
                      </button>
                      <button
                        onClick={() => handleReject(appt.id)}
                        className="btn-danger text-sm flex items-center gap-1"
                      >
                        <XCircle size={16} /> Отклонить
                      </button>
                    </>
                  )}
                  {appt.status === 'confirmed' && (
                    <button
                      onClick={() => handleComplete(appt.id)}
                      className="btn-primary text-sm flex items-center gap-1"
                    >
                      <CheckCircle size={16} /> Завершить
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
