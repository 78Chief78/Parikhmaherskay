import { useState, useEffect } from 'react'
import { adminApi, servicesApi } from '../api'
import { Barber, Service } from '../types'
import { Plus, Edit2, Trash2, Save, X } from 'lucide-react'

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<Barber[]>([])
  const [allServices, setAllServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ email: '', password: '', first_name: '', last_name: '', phone: '' })
  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [assigningId, setAssigningId] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [staffRes, svcRes] = await Promise.all([
        adminApi.listStaff(),
        servicesApi.listServices(),
      ])
      setStaff(staffRes.data)
      setAllServices(svcRes.data)
    } catch (err) {
      console.error('Failed to load data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    try {
      await adminApi.createStaff(form)
      resetForm()
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка создания')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Деактивировать сотрудника?')) return
    try {
      await adminApi.deleteStaff(id)
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка')
    }
  }

  const handleAssignServices = async () => {
    if (!assigningId) return
    try {
      await adminApi.assignServices(assigningId, selectedServices)
      setAssigningId(null)
      setSelectedServices([])
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка назначения услуг')
    }
  }

  const startAssign = (barber: Barber) => {
    setAssigningId(barber.id)
    setSelectedServices(barber.services.map((s) => s.service_id))
  }

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    )
  }

  const resetForm = () => {
    setForm({ email: '', password: '', first_name: '', last_name: '', phone: '' })
    setShowForm(false)
    setEditingId(null)
  }

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Сотрудники</h1>
        <button onClick={() => { resetForm(); setShowForm(true) }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Добавить
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="font-semibold mb-3">Новый сотрудник</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="input-field" />
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Пароль" className="input-field" />
            <input type="text" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="Имя" className="input-field" />
            <input type="text" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Фамилия" className="input-field" />
            <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Телефон" className="input-field" />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleCreate} className="btn-primary flex items-center gap-1"><Save size={16} /> Создать</button>
            <button onClick={resetForm} className="btn-secondary">Отмена</button>
          </div>
        </div>
      )}

      {assigningId && (
        <div className="card">
          <h2 className="font-semibold mb-3">Назначить услуги</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
            {allServices.map((svc) => (
              <label key={svc.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedServices.includes(svc.id)}
                  onChange={() => toggleService(svc.id)}
                  className="rounded border-gray-300 text-primary-600"
                />
                {svc.name}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={handleAssignServices} className="btn-primary text-sm"><Save size={14} /> Сохранить</button>
            <button onClick={() => setAssigningId(null)} className="btn-secondary text-sm">Отмена</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {staff.map((s) => (
          <div key={s.id} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-medium">{s.first_name} {s.last_name}</div>
              <div className="text-sm text-gray-500">
                Услуги: {s.services.length > 0 ? s.services.map((sv) => sv.service_name).join(', ') : 'Не назначены'}
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => startAssign(s)} className="btn-secondary text-xs">Услуги</button>
              <button onClick={() => handleDelete(s.id)} className="p-2 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
