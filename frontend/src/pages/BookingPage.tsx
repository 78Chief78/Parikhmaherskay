import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { servicesApi, barbersApi, appointmentsApi } from '../api'
import { Category, Service, Barber, TimeSlot } from '../types'
import { format, addDays } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Check, ChevronRight, ChevronLeft, Clock, DollarSign } from 'lucide-react'

type Step = 'service' | 'barber' | 'datetime' | 'confirm'

export default function BookingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedServiceId = searchParams.get('service')

  const [step, setStep] = useState<Step>(preselectedServiceId ? 'barber' : 'service')
  const [categories, setCategories] = useState<Category[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [barbers, setBarbers] = useState<Barber[]>([])
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Generate next 14 days
  const dates = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i))

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (preselectedServiceId && services.length > 0) {
      const svc = services.find((s) => s.id === preselectedServiceId)
      if (svc) setSelectedService(svc)
    }
  }, [preselectedServiceId, services])

  useEffect(() => {
    if (selectedService) loadBarbers()
  }, [selectedService])

  useEffect(() => {
    if (selectedBarber && selectedDate && selectedService) loadSlots()
  }, [selectedBarber, selectedDate, selectedService])

  const loadInitialData = async () => {
    try {
      const [catRes, svcRes] = await Promise.all([
        servicesApi.listCategories(),
        servicesApi.listServices(),
      ])
      setCategories(catRes.data)
      setServices(svcRes.data)
    } catch (err) {
      console.error('Failed to load data', err)
    }
  }

  const loadBarbers = async () => {
    if (!selectedService) return
    try {
      const res = await barbersApi.list(selectedService.id)
      setBarbers(res.data)
    } catch (err) {
      console.error('Failed to load barbers', err)
    }
  }

  const loadSlots = async () => {
    if (!selectedBarber || !selectedDate || !selectedService) return
    setLoading(true)
    try {
      const res = await barbersApi.getAvailableSlots(
        selectedBarber.id,
        selectedDate,
        selectedService.id
      )
      setSlots(res.data)
    } catch (err) {
      console.error('Failed to load slots', err)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    if (!selectedService || !selectedBarber || !selectedDate || !selectedSlot) return
    setLoading(true)
    setError('')
    try {
      await appointmentsApi.create({
        service_id: selectedService.id,
        barber_id: selectedBarber.id,
        appointment_date: selectedDate,
        start_time: selectedSlot.start_time,
      })
      setSuccess(true)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка создания записи')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="text-green-600" size={32} />
        </div>
        <h2 className="text-2xl font-bold mb-2">Запись создана!</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          {selectedService?.name} • {selectedBarber?.first_name} • {selectedDate} в {selectedSlot?.start_time}
        </p>
        <div className="flex justify-center gap-4">
          <button onClick={() => navigate('/appointments')} className="btn-primary">
            Мои записи
          </button>
          <button onClick={() => { setSuccess(false); setStep('service') }} className="btn-secondary">
            Записаться ещё
          </button>
        </div>
      </div>
    )
  }

  const filteredServices = selectedCategory
    ? services.filter((s) => s.category_id === selectedCategory)
    : services

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Онлайн-запись</h1>

      {/* Progress steps */}
      <div className="flex items-center gap-2 text-sm">
        {[
          { key: 'service', label: 'Услуга' },
          { key: 'barber', label: 'Мастер' },
          { key: 'datetime', label: 'Дата и время' },
          { key: 'confirm', label: 'Подтверждение' },
        ].map((s, i) => (
          <div key={s.key} className="flex items-center">
            {i > 0 && <ChevronRight size={16} className="text-gray-400 mx-1" />}
            <span
              className={`px-3 py-1 rounded-full ${
                step === s.key
                  ? 'bg-primary-600 text-white'
                  : ['service', 'barber', 'datetime', 'confirm'].indexOf(step) > i
                  ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                  : 'bg-gray-200 text-gray-500 dark:bg-gray-700'
              }`}
            >
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Step: Service */}
      {step === 'service' && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Выберите услугу</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-1 rounded-full text-sm ${selectedCategory === null ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}
            >
              Все
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 rounded-full text-sm ${selectedCategory === cat.id ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {filteredServices.map((svc) => (
              <button
                key={svc.id}
                onClick={() => { setSelectedService(svc); setStep('barber') }}
                className={`card text-left hover:border-primary-500 transition-colors ${
                  selectedService?.id === svc.id ? 'border-primary-500 ring-2 ring-primary-200' : ''
                }`}
              >
                <div className="font-medium">{svc.name}</div>
                <div className="flex gap-4 mt-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Clock size={14} />{svc.duration_minutes} мин</span>
                  <span className="flex items-center gap-1"><DollarSign size={14} />{svc.price} ₽</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step: Barber */}
      {step === 'barber' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Выберите мастера</h2>
            <button onClick={() => setStep('service')} className="text-sm text-primary-600 flex items-center gap-1">
              <ChevronLeft size={16} /> Назад
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {barbers.map((barber) => (
              <button
                key={barber.id}
                onClick={() => { setSelectedBarber(barber); setStep('datetime') }}
                className={`card text-left hover:border-primary-500 transition-colors ${
                  selectedBarber?.id === barber.id ? 'border-primary-500 ring-2 ring-primary-200' : ''
                }`}
              >
                <div className="font-medium">{barber.first_name} {barber.last_name}</div>
                <div className="text-sm text-gray-500 mt-1">
                  {barber.services.length} услуг
                </div>
              </button>
            ))}
            {barbers.length === 0 && (
              <p className="text-gray-500 col-span-2">Нет доступных мастеров для этой услуги</p>
            )}
          </div>
        </div>
      )}

      {/* Step: DateTime */}
      {step === 'datetime' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Выберите дату и время</h2>
            <button onClick={() => setStep('barber')} className="text-sm text-primary-600 flex items-center gap-1">
              <ChevronLeft size={16} /> Назад
            </button>
          </div>

          {/* Date picker */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {dates.map((date) => {
              const dateStr = format(date, 'yyyy-MM-dd')
              return (
                <button
                  key={dateStr}
                  onClick={() => { setSelectedDate(dateStr); setSelectedSlot(null) }}
                  className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    selectedDate === dateStr
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div>{format(date, 'EEE', { locale: ru })}</div>
                  <div className="text-lg">{format(date, 'd')}</div>
                  <div className="text-xs">{format(date, 'MMM', { locale: ru })}</div>
                </button>
              )
            })}
          </div>

          {/* Time slots */}
          {selectedDate && (
            <div>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {slots.filter((s) => s.available).map((slot) => (
                    <button
                      key={slot.start_time}
                      onClick={() => { setSelectedSlot(slot); setStep('confirm') }}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        selectedSlot?.start_time === slot.start_time
                          ? 'bg-primary-600 text-white'
                          : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300'
                      }`}
                    >
                      {slot.start_time.slice(0, 5)}
                    </button>
                  ))}
                  {slots.filter((s) => s.available).length === 0 && (
                    <p className="col-span-full text-gray-500 text-center py-8">
                      Нет свободных слотов на эту дату
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step: Confirm */}
      {step === 'confirm' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Подтверждение записи</h2>
            <button onClick={() => setStep('datetime')} className="text-sm text-primary-600 flex items-center gap-1">
              <ChevronLeft size={16} /> Назад
            </button>
          </div>

          <div className="card max-w-md">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Услуга:</span>
                <span className="font-medium">{selectedService?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Мастер:</span>
                <span className="font-medium">{selectedBarber?.first_name} {selectedBarber?.last_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Дата:</span>
                <span className="font-medium">{selectedDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Время:</span>
                <span className="font-medium">{selectedSlot?.start_time.slice(0, 5)} - {selectedSlot?.end_time.slice(0, 5)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Длительность:</span>
                <span className="font-medium">{selectedService?.duration_minutes} мин</span>
              </div>
              <div className="flex justify-between border-t pt-3">
                <span className="text-gray-500">Стоимость:</span>
                <span className="font-bold text-lg text-primary-600">{selectedService?.price} ₽</span>
              </div>
            </div>

            <button
              onClick={handleConfirm}
              disabled={loading}
              className="btn-primary w-full mt-6"
            >
              {loading ? 'Запись...' : 'Подтвердить запись'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
