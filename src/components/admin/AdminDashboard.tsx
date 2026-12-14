import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  Layers,
  DoorOpen,
  AlertCircle,
  LogOut,
  Sun,
  Moon,
  Activity,
  BarChart3
} from 'lucide-react';
import { AdminIssues } from './AdminIssues';
import { AdminUsers } from './AdminUsers';
import { AdminFacilities } from './AdminFacilities';
import { AdminFloors } from './AdminFloors';
import { AdminRooms } from './AdminRooms';
import { AdminLogs } from './AdminLogs';
import { AdminStatistics } from './AdminStatistics';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { ThemeProvider, useTheme } from '../../contexts/ThemeContext';

type View = 'issues' | 'users' | 'facilities' | 'floors' | 'rooms' | 'logs' | 'statistics';

function AdminDashboardContent() {
  const [currentView, setCurrentView] = useState<View>('issues');
  const { adminUser, signOut } = useAdminAuth();
  const { theme, toggleTheme } = useTheme();

  const navigation = [
    { id: 'issues' as View, label: 'Zgłoszenia', icon: AlertCircle },
    { id: 'statistics' as View, label: 'Statystyki', icon: BarChart3 },
    { id: 'users' as View, label: 'Użytkownicy', icon: Users },
    { id: 'facilities' as View, label: 'Obiekty', icon: Building2 },
    { id: 'floors' as View, label: 'Piętra', icon: Layers },
    { id: 'rooms' as View, label: 'Pomieszczenia', icon: DoorOpen },
    { id: 'logs' as View, label: 'Logi', icon: Activity },
  ];

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <div className={`min-h-screen flex ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <aside className={`w-64 flex flex-col fixed left-0 top-0 bottom-0 ${theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900 border-r border-gray-200'}`}>
        <div className={`p-6 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-blue-600' : 'bg-blue-500'}`}>
              <LayoutDashboard className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Inntask Admin</h1>
              {adminUser && (
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {adminUser.full_name}
                </p>
              )}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setCurrentView(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive
                        ? theme === 'dark'
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
                          : 'bg-blue-500 text-white shadow-md'
                        : theme === 'dark'
                        ? 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={`p-4 border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} space-y-2`}>
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <span className="font-medium">{theme === 'dark' ? 'Jasny motyw' : 'Ciemny motyw'}</span>
          </button>

          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              theme === 'dark'
                ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
                : 'bg-red-50 text-red-600 hover:bg-red-100'
            }`}
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Wyloguj się</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto ml-64">
        <div className="max-w-7xl mx-auto p-8">
          {currentView === 'issues' && <AdminIssues />}
          {currentView === 'statistics' && <AdminStatistics />}
          {currentView === 'users' && <AdminUsers />}
          {currentView === 'facilities' && <AdminFacilities />}
          {currentView === 'floors' && <AdminFloors />}
          {currentView === 'rooms' && <AdminRooms />}
          {currentView === 'logs' && <AdminLogs />}
        </div>
      </main>
    </div>
  );
}

export function AdminDashboard() {
  return (
    <ThemeProvider>
      <AdminDashboardContent />
    </ThemeProvider>
  );
}
