import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  LayoutDashboard, Scissors, Users, Calendar, UserCircle, Settings, LogOut, Shield,
} from 'lucide-react'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()

  const navLinks = [
    { to: '/admin', label: 'Дашборд', icon: <LayoutDashboard size={18} /> },
    { to: '/admin/services', label: 'Услуги', icon: <Scissors size={18} /> },
    { to: '/admin/staff', label: 'Сотрудники', icon: <Users size={18} /> },
    { to: '/admin/appointments', label: 'Записи', icon: <Calendar size={18} /> },
    { to: '/admin/clients', label: 'Клиенты', icon: <UserCircle size={18} /> },
    { to: '/admin/settings', label: 'Настройки', icon: <Settings size={18} /> },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden lg:flex">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <Link to="/admin" className="flex items-center gap-2 text-primary-600 font-bold text-xl">
            <Shield size={24} />
            Админ-панель
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(link.to)
                  ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                  : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
              }`}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 mb-2">{user?.first_name} {user?.last_name}</div>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700">
            <LogOut size={16} />
            Выход
          </button>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="flex-1 flex flex-col">
        <header className="lg:hidden bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-50">
          <div className="px-4 py-3 flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2 text-primary-600 font-bold">
              <Shield size={20} /> Админ
            </Link>
            <button onClick={logout} className="text-gray-600 hover:text-red-600">
              <LogOut size={18} />
            </button>
          </div>
          <nav className="flex overflow-x-auto px-4 pb-2 gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                  isActive(link.to)
                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                {link.icon}
                {link.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
