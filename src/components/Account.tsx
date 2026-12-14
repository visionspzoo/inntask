import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { User, Lock, AlertCircle, CheckCircle2, ArrowLeft, Phone, UserCircle } from 'lucide-react';

interface AccountProps {
  onBack: () => void;
}

interface UserProfile {
  full_name: string;
  phone: string;
}

export function Account({ onBack }: AccountProps) {
  const { user, updatePassword } = useAuth();
  const { theme } = useTheme();
  const [profile, setProfile] = useState<UserProfile>({ full_name: '', phone: '' });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    setProfile({
      full_name: user.full_name,
      phone: user.phone || ''
    });
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setProfileLoading(true);

    const { error } = await supabase
      .from('users')
      .update({
        full_name: profile.full_name,
        phone: profile.phone
      })
      .eq('id', user?.id);

    if (error) {
      setError('Nie udało się zaktualizować profilu');
    } else {
      setSuccess('Profil został zaktualizowany pomyślnie');
      if (user) {
        const updatedUser = { ...user, full_name: profile.full_name, phone: profile.phone };
        localStorage.setItem('user_session', JSON.stringify(updatedUser));
      }
    }

    setProfileLoading(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('Hasło musi mieć co najmniej 6 znaków');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Hasła nie są identyczne');
      return;
    }

    setLoading(true);
    const { error } = await updatePassword(newPassword);

    if (error) {
      setError('Nie udało się zmienić hasła');
    } else {
      setSuccess('Hasło zostało zmienione pomyślnie');
      setNewPassword('');
      setConfirmPassword('');
    }

    setLoading(false);
  };

  return (
    <div className={`min-h-screen flex flex-col ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <header className={`px-4 py-4 text-white sticky top-0 z-10 shadow-lg ${
        theme === 'dark' ? 'bg-gradient-to-r from-gray-800 to-gray-900' : 'bg-gradient-to-r from-blue-600 to-blue-700'
      }`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 bg-white/20 rounded-lg hover:bg-white/30 active:bg-white/40 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Moje konto</h1>
              <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-blue-100'}`}>{user?.email}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="p-4 pb-20 space-y-4">
          <div className={`rounded-xl shadow-sm border overflow-hidden ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}>
            <div className="p-4">
              <h2 className={`text-base font-bold mb-3 flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                <UserCircle className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                Dane osobowe
              </h2>

              {error && (
                <div className={`mb-3 p-3 border rounded-lg flex items-start gap-2 ${
                  theme === 'dark' ? 'bg-red-900/20 border-red-800' : 'bg-red-50 border-red-200'
                }`}>
                  <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`} />
                  <p className={`text-xs ${theme === 'dark' ? 'text-red-300' : 'text-red-800'}`}>{error}</p>
                </div>
              )}

              {success && (
                <div className={`mb-3 p-3 border rounded-lg flex items-start gap-2 ${
                  theme === 'dark' ? 'bg-green-900/20 border-green-800' : 'bg-green-50 border-green-200'
                }`}>
                  <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                  <p className={`text-xs ${theme === 'dark' ? 'text-green-300' : 'text-green-800'}`}>{success}</p>
                </div>
              )}

              <form onSubmit={handleProfileUpdate} className="space-y-3">
                <div>
                  <label htmlFor="email" className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Adres email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={user?.email || ''}
                    readOnly
                    disabled
                    className={`w-full px-4 py-3 border-2 rounded-xl cursor-not-allowed ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-500'
                        : 'bg-gray-100 border-gray-200 text-gray-600'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="fullName" className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Imię i nazwisko
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={profile.full_name || ''}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    required
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:border-blue-500 transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-200 focus:bg-gray-700'
                        : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white'
                    }`}
                    placeholder="Brak danych"
                  />
                </div>

                <div>
                  <label htmlFor="phone" className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Numer telefonu
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={profile.phone || ''}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    required
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:border-blue-500 transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-200 focus:bg-gray-700'
                        : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white'
                    }`}
                    placeholder="Brak danych"
                  />
                </div>

                <button
                  type="submit"
                  disabled={profileLoading}
                  className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {profileLoading ? 'Zapisywanie...' : 'Zapisz dane'}
                </button>
              </form>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm border overflow-hidden ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}>
            <div className="p-4">
              <h2 className={`text-base font-bold mb-3 flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                <Lock className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                Zmiana hasła
              </h2>

              {error && (
                <div className={`mb-3 p-3 border rounded-lg flex items-start gap-2 ${
                  theme === 'dark' ? 'bg-red-900/20 border-red-800' : 'bg-red-50 border-red-200'
                }`}>
                  <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`} />
                  <p className={`text-xs ${theme === 'dark' ? 'text-red-300' : 'text-red-800'}`}>{error}</p>
                </div>
              )}

              {success && (
                <div className={`mb-3 p-3 border rounded-lg flex items-start gap-2 ${
                  theme === 'dark' ? 'bg-green-900/20 border-green-800' : 'bg-green-50 border-green-200'
                }`}>
                  <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                  <p className={`text-xs ${theme === 'dark' ? 'text-green-300' : 'text-green-800'}`}>{success}</p>
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="space-y-3">
                <div>
                  <label htmlFor="newPassword" className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Nowe hasło
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:border-blue-500 transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-200 focus:bg-gray-700'
                        : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white'
                    }`}
                    placeholder="••••••••"
                  />
                  <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>Minimum 6 znaków</p>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Potwierdź nowe hasło
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:border-blue-500 transition-colors ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-gray-200 focus:bg-gray-700'
                        : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white'
                    }`}
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {loading ? 'Zapisywanie...' : 'Zmień hasło'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
