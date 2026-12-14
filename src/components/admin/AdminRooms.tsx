import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { DoorOpen, Loader2, Plus, Edit2, Trash2, Building2, Layers } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface Room {
  id: string;
  name: string;
  floor_id: string;
  created_at: string;
  floors?: {
    name: string;
    facilities?: {
      name: string;
    };
  };
}

interface Floor {
  id: string;
  name: string;
  facility_id: string;
  facilities?: {
    name: string;
  } | {
    name: string;
  }[];
}

export function AdminRooms() {
  const { theme } = useTheme();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    floor_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    const [roomsResult, floorsResult] = await Promise.all([
      supabase
        .from('rooms')
        .select('*, floors(name, facilities(name))')
        .order('name', { ascending: true }),
      supabase
        .from('floors')
        .select('id, name, facility_id, facilities(name)')
        .order('name', { ascending: true })
    ]);

    if (!roomsResult.error && roomsResult.data) {
      setRooms(roomsResult.data);
    }

    if (!floorsResult.error && floorsResult.data) {
      setFloors(floorsResult.data);
    }

    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingRoom) {
      const { error } = await supabase
        .from('rooms')
        .update(formData)
        .eq('id', editingRoom.id);

      if (!error) {
        loadData();
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('rooms')
        .insert([formData]);

      if (!error) {
        loadData();
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć to pomieszczenie?')) {
      return;
    }

    const { error } = await supabase
      .from('rooms')
      .delete()
      .eq('id', id);

    if (!error) {
      loadData();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      floor_id: ''
    });
    setEditingRoom(null);
    setShowForm(false);
  };

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name,
      floor_id: room.floor_id
    });
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className={`w-8 h-8 animate-spin ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Pomieszczenia</h2>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Zarządzaj pomieszczeniami w obiektach</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          Dodaj pomieszczenie
        </button>
      </div>

      <div className={`rounded-xl shadow-sm border ${
        theme === 'dark'
          ? 'bg-slate-800/50 border-slate-700'
          : 'bg-white border-gray-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={`border-b ${
              theme === 'dark'
                ? 'bg-slate-700/50 border-slate-600'
                : 'bg-gray-50 border-gray-200'
            }`}>
              <tr>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Nazwa pomieszczenia</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Piętro</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Obiekt</th>
                <th className={`px-6 py-3 text-right text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Akcje</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-slate-700' : 'divide-gray-200'}`}>
              {rooms.map((room) => (
                <tr key={room.id} className={theme === 'dark' ? 'hover:bg-slate-700/50' : 'hover:bg-gray-50'}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        theme === 'dark' ? 'bg-blue-500/20' : 'bg-slate-100'
                      }`}>
                        <DoorOpen className={`w-5 h-5 ${
                          theme === 'dark' ? 'text-blue-400' : 'text-slate-600'
                        }`} />
                      </div>
                      <span className={`font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{room.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Layers className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                      <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                        {room.floors?.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Building2 className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                      <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                        {room.floors?.facilities?.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(room)}
                        className={`p-2 rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'text-blue-400 hover:bg-slate-700'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(room.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'text-red-400 hover:bg-slate-700'
                            : 'text-red-600 hover:bg-red-50'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rooms.length === 0 && (
        <div className={`text-center py-12 rounded-xl border ${
          theme === 'dark'
            ? 'bg-slate-800/50 border-slate-700'
            : 'bg-white border-gray-200'
        }`}>
          <DoorOpen className={`w-12 h-12 mx-auto mb-3 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
          }`} />
          <p className={`mb-4 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>Brak pomieszczeń w systemie</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Dodaj pierwsze pomieszczenie
          </button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50" onClick={resetForm}>
          <div className={`rounded-2xl shadow-2xl max-w-lg w-full ${
            theme === 'dark'
              ? 'bg-slate-800 border border-slate-700'
              : 'bg-white'
          }`} onClick={(e) => e.stopPropagation()}>
            <div className={`p-6 border-b ${
              theme === 'dark' ? 'border-slate-700' : 'border-gray-200'
            }`}>
              <h3 className={`text-xl font-bold ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {editingRoom ? 'Edytuj pomieszczenie' : 'Dodaj nowe pomieszczenie'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Piętro <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.floor_id}
                  onChange={(e) => setFormData({ ...formData, floor_id: e.target.value })}
                  required
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                >
                  <option value="">Wybierz piętro</option>
                  {floors.map((floor) => (
                    <option key={floor.id} value={floor.id}>
                      {floor.facilities?.name} - {floor.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Nazwa pomieszczenia <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="np. Sala 101, Biuro dyrektora"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className={`flex-1 py-2.5 font-semibold rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'bg-slate-700 text-white hover:bg-slate-600'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
                >
                  {editingRoom ? 'Zapisz zmiany' : 'Dodaj pomieszczenie'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
