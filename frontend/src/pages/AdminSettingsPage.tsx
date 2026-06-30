import { useEffect, useState } from 'react';
import { adminApi } from '@/api';
import { Settings, Save } from 'lucide-react';

interface BufferSetting {
  id: string;
  barber_id: string | null;
  barber_name?: string;
  buffer_minutes: number;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<BufferSetting[]>([]);
  const [globalBuffer, setGlobalBuffer] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const { data } = await adminApi.listBufferSettings();
      setSettings(data);
      const global = data.find((s: BufferSetting) => !s.barber_id);
      if (global) setGlobalBuffer(global.buffer_minutes);
    } catch {
      console.error('Ошибка загрузки настроек');
    } finally {
      setLoading(false);
    }
  }

  async function saveGlobal() {
    setSaving(true);
    setMessage('');
    try {
      await adminApi.updateGlobalBuffer(globalBuffer);
      setMessage('Глобальные настройки сохранены');
      load();
    } catch {
      setMessage('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  }

  async function saveBarber(barberId: string, minutes: number) {
    setSaving(true);
    setMessage('');
    try {
      await adminApi.updateBarberBuffer(barberId, minutes);
      setMessage('Настройки сотрудника сохранены');
      load();
    } catch {
      setMessage('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-purple-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const barberSettings = settings.filter(s => s.barber_id);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white flex items-center gap-2">
        <Settings className="h-6 w-6" />
        Настройки системы
      </h1>

      {message && (
        <div className={`p-3 rounded-lg mb-4 ${message.includes('Ошибка') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {message}
        </div>
      )}

      {/* Глобальные настройки буфера */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
          Глобальный буфер между записями
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Время (в минутах) между окончанием одной записи и началом следующей. 
          Применяется ко всем сотрудникам, у которых нет индивидуальной настройки.
        </p>
        <div className="flex items-center gap-4">
          <input
            type="number"
            min={0}
            max={60}
            value={globalBuffer}
            onChange={e => setGlobalBuffer(Number(e.target.value))}
            className="input-field w-24"
          />
          <span className="text-gray-600 dark:text-gray-400">минут</span>
          <button onClick={saveGlobal} disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="h-4 w-4" />
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>

      {/* Индивидуальные настройки буфера */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
          Индивидуальные настройки буфера
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Если у сотрудника есть индивидуальная настройка, она используется вместо глобальной.
        </p>
        {barberSettings.length === 0 ? (
          <p className="text-gray-500">Нет индивидуальных настроек</p>
        ) : (
          <div className="space-y-3">
            {barberSettings.map(setting => (
              <BarberBufferRow
                key={setting.id}
                setting={setting}
                onSave={saveBarber}
                saving={saving}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BarberBufferRow({
  setting,
  onSave,
  saving,
}: {
  setting: BufferSetting;
  onSave: (barberId: string, minutes: number) => Promise<void>;
  saving: boolean;
}) {
  const [minutes, setMinutes] = useState(setting.buffer_minutes);

  return (
    <div className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
      <span className="font-medium text-gray-900 dark:text-white flex-1">
        {setting.barber_name || `Сотрудник #${setting.barber_id}`}
      </span>
      <input
        type="number"
        min={0}
        max={60}
        value={minutes}
        onChange={e => setMinutes(Number(e.target.value))}
        className="input-field w-20"
      />
      <span className="text-gray-600 dark:text-gray-400 text-sm">мин</span>
      <button
        onClick={() => onSave(setting.barber_id!, minutes)}
        disabled={saving}
        className="btn-secondary text-sm"
      >
        <Save className="h-3 w-3" />
      </button>
    </div>
  );
}
