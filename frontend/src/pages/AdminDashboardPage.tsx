import { useState, useEffect } from 'react'
import { adminApi } from '../api'
import { Calendar, Users, Scissors, DollarSign } from 'lucide-react'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalAppointments: 0,
    todayAppointments: 0,
    totalClients: 0,
    totalStaff: 0,
    recentAppointments: [] as any[],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const [apptRes, clientsRes, staffRes] = await Promise.all([
        adminApi.listAppointments({ date_from: today, date_to: today }),
        adminApi.listClients(),
        adminApi.listStaff(),
      ])

      const allApptRes = await adminApi.listAppointments({})

      setStats({
        totalAppointments: allApptRes.data.length,
        todayAppointments: apptRes.data.length,
        totalClients: clientsRes.data.length,
        totalStaff: staffRes.data.length,
        recentAppointments: allApptRes.data.slice(0, 5),
      })
    } catch (err) {
      console.error('Failed to load stats', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Дашборд</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
              <Calendar className="text-blue-600" size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.todayAppointments}</div>
              <div className="text-xs text-gray-500">Записей сегодня</div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
              <Calendar className="text-purple-600" size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <div className="text-xs text-gray-500">Всего записей</div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
              <Users className="text-green-600" size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalClients}</div>
              <div className="text-xs text-gray-500">Клиентов</div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-100 dark:bg-pink-900 rounded-lg flex items-center justify-center">
              <Scissors className="text-pink-600" size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalStaff}</div>
              <div className="text-xs text-gray-500">Сотрудников</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent appointments */}
      <div className="card">
        <h2 className="font-semibold mb-4">Последние записи</h2>
        {stats.recentAppointments.length === 0 ? (
          <p className="text-gray-500 text-sm">Записей пока нет</p>
        ) : (
          <div className="space-y-3">
            {stats.recentAppointments.map((appt: any) => (
              <div key={appt.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <div>
                  <div className="font-medium text-sm">{appt.client_name} → {appt.barber_name}</div>
                  <div className="text-xs text-gray-500">{appt.service_name} • {appt.appointment_date} {appt.start_time?.slice(0, 5)}</div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium status-${appt.status}`}>
                  {appt.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
