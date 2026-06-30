import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Calendar, StickyNote, Clock, LogOut, Scissors } from 'lucide-react'

export default function BarberLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  const navLinks = [
    { to: '/barber/schedule', label: 'Расписание', icon: <Calendar size={18} /> },
    { to: '/barber/notes', label: 'Заметки', icon: <StickyNote size={18} /> },
    { to: '/barber/hours', label: 'Мои часы', icon: <Clock size={18} /> },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/barber/schedule" className="flex items-center gap-2 text-primary-600 font-bold text-xl">
            <Scissors size={24} />
            <span className="hidden sm:inline">Панель мастера</span>
          </Link>
          <nav className="flex items-center gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                }`}
              >
                {link.icon}
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            ))}
            <span className="text-sm text-gray-500 hidden sm:inline">{user?.first_name}</span>
            <button onClick={logout} className="text-gray-600 hover:text-red-600 dark:text-gray-400">
              <LogOut size={18} />
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
