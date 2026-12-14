import { useState, useRef, ChangeEvent, FormEvent, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Camera, X, Upload, CheckCircle, AlertTriangle } from 'lucide-react';

interface IssueFormProps {
  roomId: string;
  roomPath: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function IssueForm({ roomId, roomPath, onSuccess, onCancel }: IssueFormProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [description, setDescription] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user && user.full_name) {
      setReportedBy(user.full_name);
    }
  }, [user]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (photos.length + files.length > 5) {
      alert('Możesz dodać maksymalnie 5 zdjęć.');
      return;
    }

    const validFiles = files.filter(file => {
      if (file.size > 5242880) {
        alert(`Zdjęcie ${file.name} jest za duże. Maksymalny rozmiar to 5MB.`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      setPhotos(prev => [...prev, ...validFiles]);

      validFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreviews(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const uploadPhoto = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from('issue-photos')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('issue-photos')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      return null;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      alert('Proszę wprowadzić opis problemu.');
      return;
    }

    if (!user) {
      alert('Musisz być zalogowany, aby zgłosić problem.');
      return;
    }

    setUploading(true);

    try {
      const { data: issueData, error: issueError } = await supabase
        .from('issues')
        .insert({
          room_id: roomId,
          description: description.trim(),
          reported_by: reportedBy || user.email,
          photo_url: null,
          status: 'open',
          priority: priority
        })
        .select()
        .single();

      if (issueError) throw issueError;

      if (photos.length > 0) {
        const uploadPromises = photos.map(async (file) => {
          const photoUrl = await uploadPhoto(file);
          if (photoUrl) {
            return supabase
              .from('issue_photos')
              .insert({
                issue_id: issueData.id,
                photo_url: photoUrl,
                uploaded_by: reportedBy || user.email
              });
          }
        });

        await Promise.all(uploadPromises);
      }

      setSubmitted(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (error: any) {
      console.error('Error submitting issue:', error);
      const errorMessage = error?.message || 'Nieznany błąd';
      alert(`Błąd podczas zgłaszania usterki: ${errorMessage}`);
      setUploading(false);
    }
  };

  if (submitted) {
    return (
      <div className="text-center py-12">
        <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
          theme === 'dark' ? 'bg-green-900/30' : 'bg-green-100'
        }`}>
          <CheckCircle className={`w-8 h-8 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
        </div>
        <h3 className={`text-lg font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Zgłoszenie wysłane!
        </h3>
        <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
          Dziękujemy za zgłoszenie usterki.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className={`rounded-lg p-3 border ${
        theme === 'dark'
          ? 'bg-blue-900/20 border-blue-800'
          : 'bg-blue-50 border-blue-200'
      }`}>
        <div className={`text-xs font-semibold mb-0.5 ${theme === 'dark' ? 'text-blue-300' : 'text-blue-900'}`}>Lokalizacja:</div>
        <div className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400' : 'text-blue-700'}`}>{roomPath}</div>
      </div>

      <div>
        <label htmlFor="reportedBy" className={`block text-sm font-bold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          Imię i nazwisko <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="reportedBy"
          value={reportedBy}
          readOnly
          disabled
          className={`w-full px-4 py-3 text-base border-2 rounded-lg cursor-not-allowed ${
            theme === 'dark'
              ? 'border-gray-700 bg-gray-800 text-gray-500'
              : 'border-gray-300 bg-gray-100 text-gray-600'
          }`}
          placeholder="Jan Kowalski"
          required
        />
      </div>

      <div>
        <label htmlFor="description" className={`block text-sm font-bold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          Opis problemu <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className={`w-full px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500'
              : 'border-gray-300 text-gray-900'
          }`}
          placeholder="Opisz problem..."
          required
        />
      </div>

      <div>
        <label className={`block text-sm font-bold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          Priorytet <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPriority('low')}
            className={`px-4 py-3 rounded-lg font-semibold transition-all text-sm border-2 ${
              priority === 'low'
                ? theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-gray-200'
                  : 'bg-gray-100 border-gray-400 text-gray-900'
                : theme === 'dark'
                ? 'bg-gray-800 border-gray-700 text-gray-400 active:bg-gray-700'
                : 'bg-white border-gray-300 text-gray-600 active:bg-gray-50'
            }`}
          >
            Niski
          </button>
          <button
            type="button"
            onClick={() => setPriority('medium')}
            className={`px-4 py-3 rounded-lg font-semibold transition-all text-sm border-2 ${
              priority === 'medium'
                ? theme === 'dark'
                  ? 'bg-blue-900/30 border-blue-700 text-blue-300'
                  : 'bg-blue-100 border-blue-400 text-blue-900'
                : theme === 'dark'
                ? 'bg-gray-800 border-gray-700 text-gray-400 active:bg-gray-700'
                : 'bg-white border-gray-300 text-gray-600 active:bg-gray-50'
            }`}
          >
            Średni
          </button>
          <button
            type="button"
            onClick={() => setPriority('high')}
            className={`px-4 py-3 rounded-lg font-semibold transition-all text-sm border-2 ${
              priority === 'high'
                ? theme === 'dark'
                  ? 'bg-orange-900/30 border-orange-700 text-orange-300'
                  : 'bg-orange-100 border-orange-400 text-orange-900'
                : theme === 'dark'
                ? 'bg-gray-800 border-gray-700 text-gray-400 active:bg-gray-700'
                : 'bg-white border-gray-300 text-gray-600 active:bg-gray-50'
            }`}
          >
            Wysoki
          </button>
          <button
            type="button"
            onClick={() => setPriority('critical')}
            className={`px-4 py-3 rounded-lg font-semibold transition-all text-sm border-2 flex items-center justify-center gap-1.5 ${
              priority === 'critical'
                ? theme === 'dark'
                  ? 'bg-red-900/30 border-red-700 text-red-300'
                  : 'bg-red-100 border-red-400 text-red-900'
                : theme === 'dark'
                ? 'bg-gray-800 border-gray-700 text-gray-400 active:bg-gray-700'
                : 'bg-white border-gray-300 text-gray-600 active:bg-gray-50'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            Krytyczny
          </button>
        </div>
      </div>

      <div>
        <label className={`block text-sm font-bold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
          Zdjęcia (opcjonalnie, max 5)
        </label>

        {photoPreviews.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-2">
            {photoPreviews.map((preview, index) => (
              <div key={index} className="relative">
                <img
                  src={preview}
                  alt={`Preview ${index + 1}`}
                  className={`w-full h-32 object-cover rounded-lg border-2 ${
                    theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute top-1.5 right-1.5 p-1.5 bg-red-500 text-white rounded-full active:bg-red-600 transition-colors shadow-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {photos.length < 5 && (
          <div className="relative">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              onChange={handlePhotoChange}
              className="hidden"
              id="photo-upload"
            />
            <label
              htmlFor="photo-upload"
              className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-all ${
                theme === 'dark'
                  ? 'border-gray-700 bg-gray-800 active:border-blue-400 active:bg-gray-700'
                  : 'border-gray-300 bg-white active:border-blue-500 active:bg-blue-50'
              }`}
            >
              <div className={`p-3 rounded-full mb-2 ${
                theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
              }`}>
                <Camera className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              </div>
              <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Dodaj zdjęcie</span>
              <span className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>{photos.length}/5</span>
            </label>
          </div>
        )}
      </div>

      <div className={`flex gap-3 pt-2 sticky bottom-0 pb-4 -mx-4 px-4 ${
        theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
      }`}>
        <button
          type="button"
          onClick={onCancel}
          disabled={uploading}
          className={`flex-1 px-6 py-4 border-2 rounded-lg font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-base ${
            theme === 'dark'
              ? 'border-gray-700 text-gray-300 active:bg-gray-800'
              : 'border-gray-300 text-gray-700 active:bg-gray-50'
          }`}
        >
          Anuluj
        </button>
        <button
          type="submit"
          disabled={uploading}
          className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-lg font-bold active:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base shadow-lg"
        >
          {uploading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Wysyłanie...</span>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              <span>Zgłoś</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
