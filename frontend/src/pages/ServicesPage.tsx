import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { servicesApi } from '../api'
import { Category, Service } from '../types'
import { Scissors, Clock, DollarSign } from 'lucide-react'

export default function ServicesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [catRes, svcRes] = await Promise.all([
        servicesApi.listCategories(),
        servicesApi.listServices(),
      ])
      setCategories(catRes.data)
      setServices(svcRes.data)
    } catch (err) {
      console.error('Failed to load services', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredServices = selectedCategory
    ? services.filter((s) => s.category_id === selectedCategory)
    : services

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Наши услуги</h1>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            selectedCategory === null
              ? 'bg-primary-600 text-white'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
          }`}
        >
          Все
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedCategory === cat.id
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Services grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredServices.map((service) => (
          <div key={service.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-lg">{service.name}</h3>
              <Scissors className="text-primary-500 flex-shrink-0" size={20} />
            </div>
            {service.description && (
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">{service.description}</p>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-gray-500 text-sm">
                <Clock size={16} />
                {service.duration_minutes} мин
              </div>
              <div className="flex items-center gap-1 font-bold text-primary-600">
                <DollarSign size={16} />
                {service.price} ₽
              </div>
            </div>
            <Link
              to={`/booking?service=${service.id}`}
              className="btn-primary w-full mt-4 text-center text-sm"
            >
              Записаться
            </Link>
          </div>
        ))}
      </div>

      {filteredServices.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          Услуги не найдены
        </div>
      )}
    </div>
  )
}
