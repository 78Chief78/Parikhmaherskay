import { useState, useEffect } from 'react'
import { barbersApi } from '../api'
import { useAuth } from '../auth/AuthContext'
import { WorkingHours } from '../types'
import { Clock, Save } from 'lucide-react'

const DAY_NAMES = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']

interface WorkingHoursForm {
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export default function BarberHoursPage() {
  const { user } = useAuth()
  const [hours, setHours] = useState<WorkingHoursForm[]>(
    DAY_NAMES.map((_, i) => ({
      day_of_week: i,
      start_time: '09:00',
      end_time: '18:00',
      is_active: i < 5, // Mon-Fri active by default
    }))
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user) loadHours()
  }, [user])

  const loadHours = async () => {
    try {
      const res = await barbersApi.getWorkingHours(user!.id)
      if (res.data.length > 0) {
        const loaded = DAY_NAMES.map((_, i) => {
          const existing = res.data.find((h: WorkingHours) => h.day_of_week === i)
          return {
            day_of_week: i,
            start_time: existing?.start_time?.slice(0, 5) || '09:00',
            end_time: existing?.end_time?.slice(0, 5) || '18:00',
            is_active: existing?.is_active ?? (i < 5),
          }
        })
        setHours(loaded)
      }
    } catch (err) {
      console.error('Failed to load working hours', err)
    }
  }

  const handleChange = (index: number, field: keyof WorkingHoursForm, value: any) => {
    const updated = [...hours]
    updated[index] = { ...updated[index], [field]: value }
    setHours(updated)
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      // The API expects PUT with list of working hours
      const token = localStorage.getItem('access_token')
      const res = await fetch('/api/v1/barber/working-hours', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(hours),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || 'Ошибка сохранения')
      }
      setMessage('Расписание сохранено')
    } catch (err: any) {
      setMessage(err.message || 'Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Моё рабочее время</h1>

      {message && (
        <div className={`p-3 rounded-lg text-sm ${message.includes('Ошибка') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
          {message}
        </div>
      )}

      <div className="card">
        <div className="space-y-4">
          {hours.map((h, i) => (
            <div key={h.day_of_week} className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 w-32">
                <input
                  type="checkbox"
                  checked={h.is_active}
                  onChange={(e) => handleChange(i, 'is_active', e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className={`text-sm font-medium ${!h.is_active ? 'text-gray-400' : ''}`}>
                  {DAY_NAMES[i]}
                </span>
              </label>
              {h.is_active && (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={h.start_time}
                    onChange={(e) => handleChange(i, 'start_time', e.target.value)}
                    className="input-field w-auto text-sm"
                  />
                  <span className="text-gray-400">—</span>
                  <input
                    type="time"
                    value={h.end_time}
                    onChange={(e) => handleChange(i, 'end_time', e.target.value)}
                    className="input-field w-auto text-sm"
                  />
                </div>
              )}
              {!h.is_active && (
                <span className="text-sm text-gray-400">Выходной</span>
              )}
            </div>
          ))}
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2 mt-6">
          <Save size={16} />
          {saving ? 'Сохранение...' : 'Сохранить расписание'}
        </button>
      </div>
    </div>
  )
}
