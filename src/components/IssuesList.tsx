import { useEffect, useState } from 'react';
import { supabase, Issue } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import { AlertCircle, Clock, CheckCircle2, XCircle, ImageIcon, ChevronRight, AlertTriangle, Flag } from 'lucide-react';

interface IssueWithDetails extends Issue {
  room_name?: string;
  floor_name?: string;
  facility_name?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

interface IssuesListProps {
  onIssueSelect?: (issue: IssueWithDetails) => void;
}

export function IssuesList({ onIssueSelect }: IssuesListProps = {}) {
  const { theme } = useTheme();
  const [issues, setIssues] = useState<IssueWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved' | 'closed'>('all');

  useEffect(() => {
    loadIssues();

    const subscription = supabase
      .channel('issues-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, () => {
        loadIssues();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('issues')
        .select(`
          *,
          rooms (
            name,
            floors (
              name,
              facilities (
                name
              )
            )
          ),
          issue_photos (
            photo_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const issuesWithDetails = data.map((issue: any) => ({
        ...issue,
        room_name: issue.rooms?.name,
        floor_name: issue.rooms?.floors?.name,
        facility_name: issue.rooms?.floors?.facilities?.name,
        first_photo: issue.issue_photos?.[0]?.photo_url || issue.photo_url
      }));

      setIssues(issuesWithDetails);
    } catch (error) {
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'open':
        return {
          label: 'Otwarte',
          icon: AlertCircle,
          color: theme === 'dark' ? 'text-red-400' : 'text-red-600',
          bgColor: theme === 'dark' ? 'bg-red-900/30' : 'bg-red-100',
          borderColor: theme === 'dark' ? 'border-red-800' : 'border-red-200'
        };
      case 'in_progress':
        return {
          label: 'W trakcie',
          icon: Clock,
          color: theme === 'dark' ? 'text-yellow-400' : 'text-yellow-600',
          bgColor: theme === 'dark' ? 'bg-yellow-900/30' : 'bg-yellow-100',
          borderColor: theme === 'dark' ? 'border-yellow-800' : 'border-yellow-200'
        };
      case 'resolved':
        return {
          label: 'Rozwiązane',
          icon: CheckCircle2,
          color: theme === 'dark' ? 'text-green-400' : 'text-green-600',
          bgColor: theme === 'dark' ? 'bg-green-900/30' : 'bg-green-100',
          borderColor: theme === 'dark' ? 'border-green-800' : 'border-green-200'
        };
      case 'closed':
        return {
          label: 'Zamknięte',
          icon: XCircle,
          color: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
          bgColor: theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100',
          borderColor: theme === 'dark' ? 'border-gray-600' : 'border-gray-200'
        };
      default:
        return {
          label: status,
          icon: AlertCircle,
          color: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
          bgColor: theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100',
          borderColor: theme === 'dark' ? 'border-gray-600' : 'border-gray-200'
        };
    }
  };

  const getPriorityConfig = (priority?: string) => {
    switch (priority) {
      case 'critical':
        return {
          label: 'Krytyczny',
          icon: AlertTriangle,
          color: theme === 'dark' ? 'text-red-400' : 'text-red-600',
          bgColor: theme === 'dark' ? 'bg-red-900/30' : 'bg-red-100'
        };
      case 'high':
        return {
          label: 'Wysoki',
          icon: Flag,
          color: theme === 'dark' ? 'text-orange-400' : 'text-orange-600',
          bgColor: theme === 'dark' ? 'bg-orange-900/30' : 'bg-orange-100'
        };
      case 'medium':
        return {
          label: 'Średni',
          icon: Flag,
          color: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
          bgColor: theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
        };
      case 'low':
        return {
          label: 'Niski',
          icon: Flag,
          color: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
          bgColor: theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
        };
      default:
        return {
          label: 'Średni',
          icon: Flag,
          color: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
          bgColor: theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
        };
    }
  };

  const filteredIssues = filter === 'all'
    ? issues
    : issues.filter(issue => issue.status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm ${
            filter === 'all'
              ? 'bg-blue-600 text-white shadow-md'
              : theme === 'dark'
              ? 'bg-gray-800 text-gray-300 active:bg-gray-700 border-2 border-gray-700'
              : 'bg-white text-gray-600 active:bg-gray-100 border-2 border-gray-200'
          }`}
        >
          Wszystkie ({issues.length})
        </button>
        <button
          onClick={() => setFilter('open')}
          className={`px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm ${
            filter === 'open'
              ? 'bg-red-600 text-white shadow-md'
              : theme === 'dark'
              ? 'bg-gray-800 text-gray-300 active:bg-gray-700 border-2 border-gray-700'
              : 'bg-white text-gray-600 active:bg-gray-100 border-2 border-gray-200'
          }`}
        >
          Otwarte ({issues.filter(i => i.status === 'open').length})
        </button>
        <button
          onClick={() => setFilter('in_progress')}
          className={`px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm ${
            filter === 'in_progress'
              ? 'bg-yellow-600 text-white shadow-md'
              : theme === 'dark'
              ? 'bg-gray-800 text-gray-300 active:bg-gray-700 border-2 border-gray-700'
              : 'bg-white text-gray-600 active:bg-gray-100 border-2 border-gray-200'
          }`}
        >
          W trakcie ({issues.filter(i => i.status === 'in_progress').length})
        </button>
        <button
          onClick={() => setFilter('resolved')}
          className={`px-3 py-2.5 rounded-lg font-semibold transition-colors text-sm ${
            filter === 'resolved'
              ? 'bg-green-600 text-white shadow-md'
              : theme === 'dark'
              ? 'bg-gray-800 text-gray-300 active:bg-gray-700 border-2 border-gray-700'
              : 'bg-white text-gray-600 active:bg-gray-100 border-2 border-gray-200'
          }`}
        >
          Rozwiązane ({issues.filter(i => i.status === 'resolved').length})
        </button>
      </div>

      {filteredIssues.length === 0 ? (
        <div className={`text-center py-12 rounded-xl border-2 ${
          theme === 'dark'
            ? 'bg-gray-800 border-gray-700'
            : 'bg-white border-gray-200'
        }`}>
          <AlertCircle className={`w-10 h-10 mx-auto mb-3 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
          <p className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Brak zgłoszeń</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredIssues.map((issue) => {
            const statusConfig = getStatusConfig(issue.status);
            const StatusIcon = statusConfig.icon;
            const priorityConfig = getPriorityConfig(issue.priority);
            const PriorityIcon = priorityConfig.icon;

            return (
              <button
                key={issue.id}
                onClick={() => onIssueSelect?.(issue)}
                className={`w-full rounded-xl p-3 shadow-sm active:shadow-md transition-all text-left ${
                  theme === 'dark'
                    ? 'bg-gray-800 border-2 border-gray-700 active:border-blue-400'
                    : 'bg-white border-2 border-gray-200 active:border-blue-500'
                }`}
              >
                <div className="flex items-start gap-3">
                  {(issue as any).first_photo && (
                    <div className={`w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border ${
                      theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}>
                      <img
                        src={(issue as any).first_photo}
                        alt="Issue"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${statusConfig.bgColor} ${statusConfig.color}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusConfig.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-bold ${priorityConfig.bgColor} ${priorityConfig.color}`}
                        >
                          <PriorityIcon className="w-3 h-3" />
                        </span>
                      </div>
                      <ChevronRight className={`w-4 h-4 flex-shrink-0 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                    </div>

                    <div className={`text-xs mb-1.5 font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {issue.facility_name} → {issue.floor_name} → {issue.room_name}
                    </div>

                    <p className={`text-sm line-clamp-2 mb-1.5 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}>{issue.description}</p>

                    <div className={`flex items-center justify-between text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                      <span className="font-medium">{issue.reported_by}</span>
                      <span>{new Date(issue.created_at).toLocaleDateString('pl-PL', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
