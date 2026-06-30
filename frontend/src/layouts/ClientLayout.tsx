import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Menu, X, Scissors, User, Calendar, LogOut } from 'lucide-react'

export default function ClientLayout() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  const navLinks = [
    { to: '/', label: 'Главная', icon: <Scissors size={18} /> },
    { to: '/services', label: 'Услуги', icon: <Scissors size={18} /> },
    ...(user?.role === 'client'
      ? [
          { to: '/booking', label: 'Записаться', icon: <Calendar size={18} /> },
          { to: '/appointments', label: 'Мои записи', icon: <Calendar size={18} /> },
        ]
      : []),
    ...(user
      ? [{ to: '/profile', label: 'Профиль', icon: <User size={18} /> }]
      : []),
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-primary-600 font-bold text-xl">
            <Scissors size={24} />
            <span className="hidden sm:inline">Парикмахерская</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-4">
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
                {link.label}
              </Link>
            ))}

            {user ? (
              <button
                onClick={logout}
                className="flex items-center gap-1 text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 text-sm font-medium"
              >
                <LogOut size={18} />
                Выход
              </button>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="btn-secondary text-sm">
                  Вход
                </Link>
                <Link to="/register" className="btn-primary text-sm">
                  Регистрация
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-gray-600 dark:text-gray-400"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <nav className="md:hidden border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive(link.to)
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                {link.icon}
                {link.label}
              </Link>
            ))}
            {user ? (
              <button
                onClick={() => { logout(); setMenuOpen(false) }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600"
              >
                <LogOut size={18} />
                Выход
              </button>
            ) : (
              <div className="flex gap-2 px-3 py-2">
                <Link to="/login" className="btn-secondary text-sm" onClick={() => setMenuOpen(false)}>
                  Вход
                </Link>
                <Link to="/register" className="btn-primary text-sm" onClick={() => setMenuOpen(false)}>
                  Регистрация
                </Link>
              </div>
            )}
          </nav>
        )}
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-4 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} Парикмахерская. Все права защищены.
      </footer>
    </div>
  )
}
