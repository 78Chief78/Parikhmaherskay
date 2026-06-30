import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Scissors, Calendar, Clock, Star } from 'lucide-react'

export default function HomePage() {
  const { user } = useAuth()

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="text-center py-16">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
          Добро пожаловать в нашу парикмахерскую
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
          Запишитесь онлайн в парикмахерскую за пару кликов. Выберите услугу, мастера и удобное время.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            to={user?.role === 'client' ? '/booking' : '/services'}
            className="btn-primary text-lg px-8 py-3"
          >
            Записаться онлайн
          </Link>
          <Link to="/services" className="btn-secondary text-lg px-8 py-3">
            Наши услуги
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-6">
        <div className="card text-center">
          <Scissors className="mx-auto mb-3 text-primary-600" size={40} />
          <h3 className="font-semibold text-lg mb-2">Профессиональные мастера</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            Наши стилисты — эксперты в стрижках, окрашивании и уходе за волосами
          </p>
        </div>
        <div className="card text-center">
          <Calendar className="mx-auto mb-3 text-primary-600" size={40} />
          <h3 className="font-semibold text-lg mb-2">Удобная запись</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            Выберите дату и время — мы подберём свободный слот автоматически
          </p>
        </div>
        <div className="card text-center">
          <Clock className="mx-auto mb-3 text-primary-600" size={40} />
          <h3 className="font-semibold text-lg mb-2">Без очередей</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            Приходите точно к назначенному времени — никакого ожидания
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary-600 rounded-2xl p-8 text-center text-white">
        <h2 className="text-2xl font-bold mb-3">Готовы записаться?</h2>
        <p className="mb-6 opacity-90">Выберите удобную дату и время прямо сейчас</p>
        <Link
          to={user?.role === 'client' ? '/booking' : '/register'}
          className="inline-block bg-white text-primary-600 font-bold py-3 px-8 rounded-lg hover:bg-gray-100 transition-colors"
        >
          {user ? 'Записаться' : 'Создать аккаунт'}
        </Link>
      </section>
    </div>
  )
}
