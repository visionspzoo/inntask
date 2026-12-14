import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../contexts/ThemeContext';
import { Activity, Filter, Search, User, AlertCircle, FileText, Building, Layers, DoorOpen } from 'lucide-react';

interface ActivityLog {
  id: string;
  entity_type: string;
  entity_id: string;
  action_type: string;
  description: string;
  old_value: any;
  new_value: any;
  performed_by: string | null;
  performed_by_email: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export function AdminLogs() {
  const { theme } = useTheme();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEntityType, setFilterEntityType] = useState<string>('all');
  const [filterActionType, setFilterActionType] = useState<string>('all');

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [logs, searchTerm, filterEntityType, filterActionType]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...logs];

    if (searchTerm) {
      filtered = filtered.filter(log =>
        log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.performed_by_email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterEntityType !== 'all') {
      filtered = filtered.filter(log => log.entity_type === filterEntityType);
    }

    if (filterActionType !== 'all') {
      filtered = filtered.filter(log => log.action_type === filterActionType);
    }

    setFilteredLogs(filtered);
  };

  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case 'user':
        return <User className="w-4 h-4" />;
      case 'issue':
        return <AlertCircle className="w-4 h-4" />;
      case 'facility':
        return <Building className="w-4 h-4" />;
      case 'floor':
        return <Layers className="w-4 h-4" />;
      case 'room':
        return <DoorOpen className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getEntityTypeLabel = (entityType: string) => {
    const labels: { [key: string]: string } = {
      user: 'Użytkownik',
      issue: 'Zgłoszenie',
      facility: 'Obiekt',
      floor: 'Piętro',
      room: 'Pomieszczenie'
    };
    return labels[entityType] || entityType;
  };

  const getActionTypeLabel = (actionType: string) => {
    const labels: { [key: string]: string } = {
      created: 'Utworzono',
      updated: 'Zaktualizowano',
      deleted: 'Usunięto',
      status_changed: 'Zmiana statusu',
      priority_changed: 'Zmiana priorytetu',
      login: 'Logowanie',
      logout: 'Wylogowanie'
    };
    return labels[actionType] || actionType;
  };

  const getActionColor = (actionType: string) => {
    const colors: { [key: string]: string } = {
      created: theme === 'dark' ? 'text-green-400' : 'text-green-600',
      updated: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
      deleted: theme === 'dark' ? 'text-red-400' : 'text-red-600',
      status_changed: theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600',
      priority_changed: theme === 'dark' ? 'text-orange-400' : 'text-orange-600',
      login: theme === 'dark' ? 'text-green-400' : 'text-green-600',
      logout: theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
    };
    return colors[actionType] || (theme === 'dark' ? 'text-gray-400' : 'text-gray-600');
  };

  const uniqueEntityTypes = Array.from(new Set(logs.map(log => log.entity_type)));
  const uniqueActionTypes = Array.from(new Set(logs.map(log => log.action_type)));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity className={`w-8 h-8 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
          <div>
            <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Logi aktywności
            </h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              Historia wszystkich zmian w systemie
            </p>
          </div>
        </div>
        <button
          onClick={loadLogs}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            theme === 'dark'
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          Odśwież
        </button>
      </div>

      <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm space-y-4`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
            <input
              type="text"
              placeholder="Szukaj w logach..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            />
          </div>

          <div className="relative">
            <Filter className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
            <select
              value={filterEntityType}
              onChange={(e) => setFilterEntityType(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            >
              <option value="all">Wszystkie typy</option>
              {uniqueEntityTypes.map(type => (
                <option key={type} value={type}>{getEntityTypeLabel(type)}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Filter className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
            <select
              value={filterActionType}
              onChange={(e) => setFilterActionType(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            >
              <option value="all">Wszystkie akcje</option>
              {uniqueActionTypes.map(type => (
                <option key={type} value={type}>{getActionTypeLabel(type)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
          Wyświetlono {filteredLogs.length} z {logs.length} wpisów
        </div>
      </div>

      <div className={`rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-sm overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className={theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                  Data i czas
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                  Typ
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                  Akcja
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                  Opis
                </th>
                <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${theme === 'dark' ? 'text-gray-300' : 'text-gray-500'}`}>
                  Wykonane przez
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Activity className={`w-12 h-12 mx-auto mb-4 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                    <p className={`text-lg font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Brak logów do wyświetlenia
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className={`hover:${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'} transition-colors`}>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                      <div>{new Date(log.created_at).toLocaleDateString('pl-PL')}</div>
                      <div className={theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}>
                        {new Date(log.created_at).toLocaleTimeString('pl-PL')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getEntityIcon(log.entity_type)}
                        <span className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                          {getEntityTypeLabel(log.entity_type)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${getActionColor(log.action_type)}`}>
                        {getActionTypeLabel(log.action_type)}
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                      {log.description}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {log.performed_by_email || 'System'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
