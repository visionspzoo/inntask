import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Layers, Loader2, Plus, Edit2, Trash2, Building2 } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface Floor {
  id: string;
  name: string;
  facility_id: string;
  created_at: string;
  facilities?: {
    name: string;
  };
}

interface Facility {
  id: string;
  name: string;
}

export function AdminFloors() {
  const { theme } = useTheme();
  const [floors, setFloors] = useState<Floor[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingFloor, setEditingFloor] = useState<Floor | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    facility_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    const [floorsResult, facilitiesResult] = await Promise.all([
      supabase
        .from('floors')
        .select('*, facilities(name)')
        .order('name', { ascending: true }),
      supabase
        .from('facilities')
        .select('id, name')
        .order('name', { ascending: true })
    ]);

    if (!floorsResult.error && floorsResult.data) {
      setFloors(floorsResult.data);
    }

    if (!facilitiesResult.error && facilitiesResult.data) {
      setFacilities(facilitiesResult.data);
    }

    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingFloor) {
      const { error } = await supabase
        .from('floors')
        .update(formData)
        .eq('id', editingFloor.id);

      if (!error) {
        loadData();
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('floors')
        .insert([formData]);

      if (!error) {
        loadData();
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć to piętro? Wszystkie powiązane pomieszczenia również zostaną usunięte.')) {
      return;
    }

    const { error } = await supabase
      .from('floors')
      .delete()
      .eq('id', id);

    if (!error) {
      loadData();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      facility_id: ''
    });
    setEditingFloor(null);
    setShowForm(false);
  };

  const handleEdit = (floor: Floor) => {
    setEditingFloor(floor);
    setFormData({
      name: floor.name,
      facility_id: floor.facility_id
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
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Piętra</h2>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Zarządzaj piętrami w obiektach</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          Dodaj piętro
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
                }`}>Nazwa piętra</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Obiekt</th>
                <th className={`px-6 py-3 text-right text-xs font-semibold uppercase ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>Akcje</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-slate-700' : 'divide-gray-200'}`}>
              {floors.map((floor) => (
                <tr key={floor.id} className={theme === 'dark' ? 'hover:bg-slate-700/50' : 'hover:bg-gray-50'}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        theme === 'dark' ? 'bg-blue-500/20' : 'bg-slate-100'
                      }`}>
                        <Layers className={`w-5 h-5 ${
                          theme === 'dark' ? 'text-blue-400' : 'text-slate-600'
                        }`} />
                      </div>
                      <span className={`font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>{floor.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Building2 className={`w-4 h-4 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                      <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
                        {floor.facilities?.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(floor)}
                        className={`p-2 rounded-lg transition-colors ${
                          theme === 'dark'
                            ? 'text-blue-400 hover:bg-slate-700'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(floor.id)}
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

      {floors.length === 0 && (
        <div className={`text-center py-12 rounded-xl border ${
          theme === 'dark'
            ? 'bg-slate-800/50 border-slate-700'
            : 'bg-white border-gray-200'
        }`}>
          <Layers className={`w-12 h-12 mx-auto mb-3 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
          }`} />
          <p className={`mb-4 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>Brak pięter w systemie</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Dodaj pierwsze piętro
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
                {editingFloor ? 'Edytuj piętro' : 'Dodaj nowe piętro'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Obiekt <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.facility_id}
                  onChange={(e) => setFormData({ ...formData, facility_id: e.target.value })}
                  required
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                >
                  <option value="">Wybierz obiekt</option>
                  {facilities.map((facility) => (
                    <option key={facility.id} value={facility.id}>
                      {facility.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Nazwa piętra <span className="text-red-500">*</span>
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
                  placeholder="np. Parter, Piętro 1"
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
                  {editingFloor ? 'Zapisz zmiany' : 'Dodaj piętro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
