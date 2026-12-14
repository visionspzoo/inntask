import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Building2, Loader2, Plus, Edit2, Trash2, Mail, Phone, MapPin, Upload, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface Facility {
  id: string;
  name: string;
  address: string;
  manager_name: string;
  manager_email: string;
  manager_phone: string;
  manager_notes: string;
  photo_url: string | null;
  created_at: string;
}

export function AdminFacilities() {
  const { theme } = useTheme();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    manager_name: '',
    manager_email: '',
    manager_phone: '',
    manager_notes: '',
    photo_url: ''
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadFacilities();
  }, []);

  const loadFacilities = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('facilities')
      .select('*')
      .order('name', { ascending: true });

    if (!error && data) {
      setFacilities(data);
    }
    setLoading(false);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadPhoto = async (): Promise<string | null> => {
    if (!photoFile) return formData.photo_url || null;

    setUploading(true);
    try {
      const fileExt = photoFile.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `facilities/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('facility-photos')
        .upload(filePath, photoFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('facility-photos')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const photoUrl = await uploadPhoto();
    const dataToSave = { ...formData, photo_url: photoUrl };

    if (editingFacility) {
      const { error } = await supabase
        .from('facilities')
        .update(dataToSave)
        .eq('id', editingFacility.id);

      if (!error) {
        loadFacilities();
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('facilities')
        .insert([dataToSave]);

      if (!error) {
        loadFacilities();
        resetForm();
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten obiekt? Wszystkie powiązane piętra i pomieszczenia również zostaną usunięte.')) {
      return;
    }

    const { error } = await supabase
      .from('facilities')
      .delete()
      .eq('id', id);

    if (!error) {
      loadFacilities();
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      manager_name: '',
      manager_email: '',
      manager_phone: '',
      manager_notes: '',
      photo_url: ''
    });
    setPhotoFile(null);
    setPhotoPreview(null);
    setEditingFacility(null);
    setShowForm(false);
  };

  const handleEdit = (facility: Facility) => {
    setEditingFacility(facility);
    setFormData({
      name: facility.name,
      address: facility.address,
      manager_name: facility.manager_name || '',
      manager_email: facility.manager_email || '',
      manager_phone: facility.manager_phone || '',
      manager_notes: facility.manager_notes || '',
      photo_url: facility.photo_url || ''
    });
    setPhotoPreview(facility.photo_url);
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
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Obiekty</h2>
          <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Zarządzaj obiektami w systemie</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          Dodaj obiekt
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {facilities.map((facility) => (
          <div key={facility.id} className={`rounded-xl shadow-sm border p-6 ${
            theme === 'dark'
              ? 'bg-slate-800/50 border-slate-700'
              : 'bg-white border-gray-200'
          }`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-full ${
                  theme === 'dark' ? 'bg-blue-500/20' : 'bg-slate-100'
                }`}>
                  <Building2 className={`w-6 h-6 ${
                    theme === 'dark' ? 'text-blue-400' : 'text-slate-600'
                  }`} />
                </div>
                <div>
                  <h3 className={`font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-900'
                  }`}>{facility.name}</h3>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleEdit(facility)}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'text-blue-400 hover:bg-slate-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(facility.id)}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark'
                      ? 'text-red-400 hover:bg-slate-700'
                      : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <MapPin className={`w-4 h-4 mt-0.5 ${
                  theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                }`} />
                <div className="flex-1">
                  <p className={`text-xs font-medium mb-0.5 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>Adres</p>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}>{facility.address || 'Brak danych'}</p>
                </div>
              </div>

              {facility.manager_name && (
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <p className={`text-xs font-medium mb-0.5 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>Opiekun</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>{facility.manager_name}</p>
                  </div>
                </div>
              )}

              {facility.manager_email && (
                <div className="flex items-start gap-2">
                  <Mail className={`w-4 h-4 mt-0.5 ${
                    theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                  }`} />
                  <div className="flex-1">
                    <p className={`text-xs font-medium mb-0.5 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>Email</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>{facility.manager_email}</p>
                  </div>
                </div>
              )}

              {facility.manager_phone && (
                <div className="flex items-start gap-2">
                  <Phone className={`w-4 h-4 mt-0.5 ${
                    theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                  }`} />
                  <div className="flex-1">
                    <p className={`text-xs font-medium mb-0.5 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}>Telefon</p>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                    }`}>{facility.manager_phone}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {facilities.length === 0 && (
        <div className={`text-center py-12 rounded-xl border ${
          theme === 'dark'
            ? 'bg-slate-800/50 border-slate-700'
            : 'bg-white border-gray-200'
        }`}>
          <Building2 className={`w-12 h-12 mx-auto mb-3 ${
            theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
          }`} />
          <p className={`mb-4 ${
            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}>Brak obiektów w systemie</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Dodaj pierwszy obiekt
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
                {editingFacility ? 'Edytuj obiekt' : 'Dodaj nowy obiekt'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Zdjęcie obiektu
                </label>
                <div className="space-y-3">
                  {photoPreview ? (
                    <div className="relative">
                      <img
                        src={photoPreview}
                        alt="Podgląd"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFile(null);
                          setPhotoPreview(null);
                          setFormData({ ...formData, photo_url: '' });
                        }}
                        className={`absolute top-2 right-2 p-2 rounded-full transition-colors ${
                          theme === 'dark'
                            ? 'bg-slate-800/90 hover:bg-slate-700 text-white'
                            : 'bg-white/90 hover:bg-gray-100 text-gray-700'
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                      theme === 'dark'
                        ? 'border-slate-600 hover:border-slate-500 bg-slate-700/50'
                        : 'border-gray-300 hover:border-gray-400 bg-gray-50'
                    }`}>
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className={`w-10 h-10 mb-3 ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`} />
                        <p className={`mb-2 text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          <span className="font-semibold">Kliknij aby wybrać</span> lub przeciągnij zdjęcie
                        </p>
                        <p className={`text-xs ${
                          theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                        }`}>PNG, JPG (MAX. 5MB)</p>
                      </div>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handlePhotoChange}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Nazwa obiektu <span className="text-red-500">*</span>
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
                  placeholder="np. Budynek A"
                />
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Adres <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="ul. Przykładowa 123, 00-000 Warszawa"
                />
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Opiekun obiektu
                </label>
                <input
                  type="text"
                  value={formData.manager_name}
                  onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="Jan Kowalski"
                />
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Email opiekuna
                </label>
                <input
                  type="email"
                  value={formData.manager_email}
                  onChange={(e) => setFormData({ ...formData, manager_email: e.target.value })}
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="kontakt@example.com"
                />
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Telefon opiekuna
                </label>
                <input
                  type="tel"
                  value={formData.manager_phone}
                  onChange={(e) => setFormData({ ...formData, manager_phone: e.target.value })}
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="+48 123 456 789"
                />
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Uwagi dotyczące opiekuna
                </label>
                <textarea
                  value={formData.manager_notes}
                  onChange={(e) => setFormData({ ...formData, manager_notes: e.target.value })}
                  rows={3}
                  className={`w-full px-4 py-2 border-2 rounded-lg focus:outline-none focus:border-blue-500 ${
                    theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white'
                      : 'bg-white border-gray-200 text-gray-900'
                  }`}
                  placeholder="Dodatkowe informacje o opiekunie..."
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
                  disabled={uploading}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Przesyłanie...
                    </>
                  ) : (
                    <>{editingFacility ? 'Zapisz zmiany' : 'Dodaj obiekt'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
