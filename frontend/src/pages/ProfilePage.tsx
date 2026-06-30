import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { authApi } from '../api'
import { User, Mail, Phone, Shield, Save } from 'lucide-react'

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      const res = await authApi.updateMe(form)
      updateUser(res.data)
      setMessage('Профиль обновлён')
    } catch (err: any) {
      setMessage(err.response?.data?.detail || 'Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">Профиль</h1>

      <div className="card space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
            <User className="text-primary-600" size={24} />
          </div>
          <div>
            <div className="font-semibold">{user.first_name} {user.last_name}</div>
            <div className="text-sm text-gray-500">{user.email}</div>
          </div>
          <span className="ml-auto px-2 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300">
            {user.role === 'client' ? 'Клиент' : user.role === 'barber' ? 'Мастер' : 'Админ'}
          </span>
        </div>

        {message && (
          <div className={`p-3 rounded-lg text-sm ${message.includes('Ошибка') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
            {message}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Имя</label>
          <input
            type="text"
            name="first_name"
            value={form.first_name}
            onChange={handleChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Фамилия</label>
          <input
            type="text"
            name="last_name"
            value={form.last_name}
            onChange={handleChange}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Телефон</label>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            className="input-field"
          />
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save size={16} />
          {saving ? 'Сохранение...' : 'Сохранить'}
        </button>
      </div>

      {/* Telegram linking */}
      <div className="card">
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <Shield size={18} /> Telegram-уведомления
        </h2>
        <p className="text-sm text-gray-500 mb-3">
          Привяжите Telegram для получения уведомлений о записях
        </p>
        {user.telegram_id ? (
          <div className="text-sm text-green-600">✓ Telegram привязан</div>
        ) : (
          <div className="text-sm text-gray-500">Telegram не привязан</div>
        )}
      </div>
    </div>
  )
}
