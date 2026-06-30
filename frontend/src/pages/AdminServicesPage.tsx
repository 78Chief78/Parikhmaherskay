import { useState, useEffect } from 'react'
import { adminApi, servicesApi } from '../api'
import { Service, Category } from '../types'
import { Plus, Edit2, Trash2, Save, X } from 'lucide-react'

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '',
    category_id: '',
    description: '',
    duration_minutes: 30,
    price: 0,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [svcRes, catRes] = await Promise.all([
        servicesApi.listServices(),
        adminApi.listAllCategories(),
      ])
      setServices(svcRes.data)
      setCategories(catRes.data)
    } catch (err) {
      console.error('Failed to load data', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      if (editingId) {
        await adminApi.updateService(editingId, form)
      } else {
        await adminApi.createService(form)
      }
      resetForm()
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка сохранения')
    }
  }

  const handleEdit = (svc: Service) => {
    setEditingId(svc.id)
    setForm({
      name: svc.name,
      category_id: svc.category_id,
      description: svc.description || '',
      duration_minutes: svc.duration_minutes,
      price: svc.price,
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Деактивировать услугу?')) return
    try {
      await adminApi.deleteService(id)
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка')
    }
  }

  const resetForm = () => {
    setForm({ name: '', category_id: '', description: '', duration_minutes: 30, price: 0 })
    setShowForm(false)
    setEditingId(null)
  }

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Услуги</h1>
        <button onClick={() => { resetForm(); setShowForm(true) }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Добавить
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="font-semibold mb-3">{editingId ? 'Редактировать услугу' : 'Новая услуга'}</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Название услуги"
              className="input-field"
            />
            <select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              className="input-field"
            >
              <option value="">Выберите категорию</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="number"
              value={form.duration_minutes}
              onChange={(e) => setForm({ ...form, duration_minutes: parseInt(e.target.value) || 0 })}
              placeholder="Длительность (мин)"
              className="input-field"
            />
            <input
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
              placeholder="Цена (₽)"
              className="input-field"
            />
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Описание"
              className="input-field md:col-span-2 min-h-[60px]"
            />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} className="btn-primary flex items-center gap-1">
              <Save size={16} /> Сохранить
            </button>
            <button onClick={resetForm} className="btn-secondary">Отмена</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {services.map((svc) => (
          <div key={svc.id} className="card flex items-center justify-between">
            <div>
              <div className="font-medium">{svc.name}</div>
              <div className="text-sm text-gray-500">
                {categories.find((c) => c.id === svc.category_id)?.name} • {svc.duration_minutes} мин • {svc.price} ₽
                {!svc.is_active && <span className="ml-2 text-red-500">(неактивна)</span>}
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => handleEdit(svc)} className="p-2 text-gray-400 hover:text-primary-600">
                <Edit2 size={16} />
              </button>
              <button onClick={() => handleDelete(svc.id)} className="p-2 text-gray-400 hover:text-red-600">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
