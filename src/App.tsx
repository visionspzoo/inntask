import { useState, useEffect } from 'react';
import { FacilitySelector } from './components/FacilitySelector';
import { IssueForm } from './components/IssueForm';
import { IssuesList } from './components/IssuesList';
import { IssueDetail } from './components/IssueDetail';
import { Login } from './components/Login';
import { Account } from './components/Account';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import { useAuth } from './contexts/AuthContext';
import { useAdminAuth } from './contexts/AdminAuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { Plus, List, Wrench, User, LogOut, Sun, Moon } from 'lucide-react';

type View = 'new' | 'list' | 'account';

interface IssueWithDetails {
  id: string;
  room_id: string;
  description: string;
  photo_url: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  reported_by: string;
  created_at: string;
  updated_at: string;
  room_name?: string;
  floor_name?: string;
  facility_name?: string;
}

function MobileAppContent() {
  const { user, loading, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [view, setView] = useState<View>('new');
  const [selectedRoom, setSelectedRoom] = useState<{
    id: string;
    path: string;
  } | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithDetails | null>(null);

  const handleRoomSelect = (roomId: string, roomPath: string) => {
    setSelectedRoom({ id: roomId, path: roomPath });
  };

  const handleSuccess = () => {
    setSelectedRoom(null);
    setView('list');
  };

  const handleCancel = () => {
    setSelectedRoom(null);
  };

  const handleNewReport = () => {
    setSelectedRoom(null);
    setView('new');
  };

  const handleLogout = async () => {
    await signOut();
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-blue-100'}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (view === 'account') {
    return <Account onBack={() => setView('list')} />;
  }

  if (selectedIssue) {
    return <IssueDetail issue={selectedIssue} onBack={() => setSelectedIssue(null)} userEmail={user?.email || 'Unknown'} userName={user?.full_name || 'Unknown'} />;
  }

  return (
    <div className={`min-h-screen flex flex-col ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <header className={`px-4 py-4 text-white sticky top-0 z-10 shadow-lg ${theme === 'dark' ? 'bg-gradient-to-r from-gray-800 to-gray-900' : 'bg-gradient-to-r from-blue-600 to-blue-700'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">System Inntask</h1>
              <p className="text-xs text-blue-100">Panel zgłoszeniowy</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 bg-white/20 rounded-lg hover:bg-white/30 active:bg-white/40 transition-colors"
              title={theme === 'dark' ? 'Tryb jasny' : 'Tryb ciemny'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setView('account')}
              className="p-2 bg-white/20 rounded-lg hover:bg-white/30 active:bg-white/40 transition-colors"
            >
              <User className="w-5 h-5" />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 bg-white/20 rounded-lg hover:bg-white/30 active:bg-white/40 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <nav className={`sticky top-[72px] z-10 shadow-sm ${theme === 'dark' ? 'bg-gray-800 border-b border-gray-700' : 'bg-white border-b border-gray-200'}`}>
        <div className="flex">
          <button
            onClick={() => setView('new')}
            className={`flex-1 px-4 py-4 font-semibold transition-all ${
              view === 'new'
                ? theme === 'dark'
                  ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400'
                  : 'bg-white text-blue-600 border-b-2 border-blue-600'
                : theme === 'dark'
                ? 'bg-gray-700 text-gray-400 active:bg-gray-600'
                : 'bg-gray-50 text-gray-600 active:bg-gray-100'
            }`}
          >
            <div className="flex flex-col items-center gap-1">
              <Plus className="w-5 h-5" />
              <span className="text-xs">Zgłoś</span>
            </div>
          </button>
          <button
            onClick={() => setView('list')}
            className={`flex-1 px-4 py-4 font-semibold transition-all ${
              view === 'list'
                ? theme === 'dark'
                  ? 'bg-gray-800 text-blue-400 border-b-2 border-blue-400'
                  : 'bg-white text-blue-600 border-b-2 border-blue-600'
                : theme === 'dark'
                ? 'bg-gray-700 text-gray-400 active:bg-gray-600'
                : 'bg-gray-50 text-gray-600 active:bg-gray-100'
            }`}
          >
            <div className="flex flex-col items-center gap-1">
              <List className="w-5 h-5" />
              <span className="text-xs">Lista</span>
            </div>
          </button>
        </div>
      </nav>

      <main className="flex-1 overflow-y-auto">
        <div className="p-4 pb-20">
          {view === 'new' && (
            <>
              {!selectedRoom ? (
                <FacilitySelector onRoomSelect={handleRoomSelect} />
              ) : (
                <IssueForm
                  roomId={selectedRoom.id}
                  roomPath={selectedRoom.path}
                  onSuccess={handleSuccess}
                  onCancel={handleCancel}
                />
              )}
            </>
          )}

          {view === 'list' && (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Zgłoszenia
                </h2>
                <button
                  onClick={handleNewReport}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg font-medium active:bg-blue-700 transition-colors flex items-center gap-1.5 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Nowe
                </button>
              </div>
              <IssuesList onIssueSelect={setSelectedIssue} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function AdminApp() {
  const { adminUser } = useAdminAuth();

  if (!adminUser) {
    return <AdminLogin />;
  }

  return <AdminDashboard />;
}

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(false);

  useEffect(() => {
    setIsAdminRoute(window.location.pathname.startsWith('/admin'));

    const handlePopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (isAdminRoute) {
    return <AdminApp />;
  }

  return (
    <ThemeProvider>
      <MobileAppContent />
    </ThemeProvider>
  );
}

export default App;
