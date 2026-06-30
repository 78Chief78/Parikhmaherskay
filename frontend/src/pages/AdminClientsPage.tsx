import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '@/api';
import type { User } from '@/types';
import { Search, UserCircle, Mail, Phone, Calendar } from 'lucide-react';

export default function AdminClientsPage() {
  const [clients, setClients] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const { data } = await adminApi.listClients(search || undefined);
      setClients(data);
    } catch {
      console.error('Ошибка загрузки клиентов');
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    load();
  }

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin h-8 w-8 border-4 border-purple-600 border-t-transparent rounded-full" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Клиенты</h1>

      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск по имени, email или телефону..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">Найти</button>
        </div>
      </form>

      {clients.length === 0 ? (
        <p className="text-gray-500 text-center py-8">Клиенты не найдены</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clients.map(client => (
            <div key={client.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                  <UserCircle className="h-8 w-8 text-purple-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {client.first_name} {client.last_name}
                  </p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span>{client.email}</span>
                </div>
                {client.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span>{client.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Зарегистрирован: {new Date(client.created_at).toLocaleDateString('ru-RU')}</span>
                </div>
              </div>
              <Link
                to={`/admin/clients/${client.id}/history`}
                className="mt-4 block text-center text-purple-600 hover:text-purple-700 text-sm font-medium"
              >
                История записей →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
