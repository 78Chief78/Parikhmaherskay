import { useState, useEffect } from 'react'
import { notesApi } from '../api'
import { BarberNote } from '../types'
import { Plus, Trash2, Edit2, Save, X } from 'lucide-react'

export default function BarberNotesPage() {
  const [notes, setNotes] = useState<BarberNote[]>([])
  const [loading, setLoading] = useState(true)
  const [newClientId, setNewClientId] = useState('')
  const [newContent, setNewContent] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')

  useEffect(() => {
    loadNotes()
  }, [])

  const loadNotes = async () => {
    setLoading(true)
    try {
      const res = await notesApi.list()
      setNotes(res.data)
    } catch (err) {
      console.error('Failed to load notes', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!newClientId || !newContent.trim()) return
    try {
      await notesApi.create(newClientId, newContent)
      setNewClientId('')
      setNewContent('')
      loadNotes()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка создания заметки')
    }
  }

  const handleUpdate = async (id: string) => {
    if (!editContent.trim()) return
    try {
      await notesApi.update(id, editContent)
      setEditingId(null)
      loadNotes()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка обновления')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить заметку?')) return
    try {
      await notesApi.delete(id)
      loadNotes()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Ошибка удаления')
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Заметки о клиентах</h1>

      {/* Create new note */}
      <div className="card">
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <Plus size={18} /> Новая заметка
        </h2>
        <div className="space-y-3">
          <input
            type="text"
            value={newClientId}
            onChange={(e) => setNewClientId(e.target.value)}
            placeholder="ID клиента"
            className="input-field"
          />
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Текст заметки о клиенте..."
            className="input-field min-h-[80px] resize-y"
          />
          <button onClick={handleCreate} className="btn-primary text-sm">
            Сохранить
          </button>
        </div>
      </div>

      {/* Notes list */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-8 text-gray-500">Заметок пока нет</div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="text-sm text-gray-500 mb-1">
                    Клиент: {note.client_name} • {new Date(note.created_at).toLocaleDateString('ru-RU')}
                  </div>
                  {editingId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="input-field min-h-[60px] resize-y"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleUpdate(note.id)} className="btn-primary text-sm flex items-center gap-1">
                          <Save size={14} /> Сохранить
                        </button>
                        <button onClick={() => setEditingId(null)} className="btn-secondary text-sm">
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm">{note.content}</p>
                  )}
                </div>
                {editingId !== note.id && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditingId(note.id); setEditContent(note.content) }}
                      className="p-1 text-gray-400 hover:text-primary-600"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(note.id)}
                      className="p-1 text-gray-400 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
