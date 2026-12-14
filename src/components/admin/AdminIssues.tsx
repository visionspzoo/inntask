import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { AlertCircle, Clock, CheckCircle2, XCircle, Loader2, Eye, MessageSquare, Send, Edit2, Save, X as XIcon, History, Calendar, Flag } from 'lucide-react';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { useTheme } from '../../contexts/ThemeContext';

interface Issue {
  id: string;
  description: string;
  status: string;
  priority: string;
  reported_by: string;
  created_at: string;
  facility_name: string;
  floor_name: string;
  room_name: string;
  user_full_name: string;
}

interface Comment {
  id: string;
  issue_id: string;
  comment: string;
  photo_url: string | null;
  created_by: string;
  created_by_name: string | null;
  created_at: string;
}

interface IssueLog {
  id: string;
  log_type: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  created_at: string;
}

interface IssuePhoto {
  id: string;
  photo_url: string;
  uploaded_by: string;
  created_at: string;
}

export function AdminIssues() {
  const { adminUser } = useAdminAuth();
  const { theme } = useTheme();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [comments, setComments] = useState<Comment[]>([]);
  const [logs, setLogs] = useState<IssueLog[]>([]);
  const [photos, setPhotos] = useState<IssuePhoto[]>([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedDescription, setEditedDescription] = useState('');
  const [editedPriority, setEditedPriority] = useState('');

  useEffect(() => {
    loadIssues();
  }, []);

  useEffect(() => {
    if (selectedIssue) {
      loadComments(selectedIssue.id);
      loadLogs(selectedIssue.id);
      loadPhotos(selectedIssue.id);
    }
  }, [selectedIssue]);

  const loadIssues = async () => {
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
        )
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      const formattedIssues = data.map((issue: any) => ({
        id: issue.id,
        description: issue.description,
        status: issue.status,
        priority: issue.priority,
        reported_by: issue.reported_by,
        created_at: issue.created_at,
        facility_name: issue.rooms?.floors?.facilities?.name || 'N/A',
        floor_name: issue.rooms?.floors?.name || 'N/A',
        room_name: issue.rooms?.name || 'N/A',
        user_full_name: issue.reported_by || 'Nieznany użytkownik',
      }));
      setIssues(formattedIssues);
    }
    setLoading(false);
  };

  const loadComments = async (issueId: string) => {
    const { data, error } = await supabase
      .from('issue_comments')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setComments(data);
    }
  };

  const loadLogs = async (issueId: string) => {
    const { data, error } = await supabase
      .from('issue_logs')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setLogs(data);
    }
  };

  const loadPhotos = async (issueId: string) => {
    const { data, error } = await supabase
      .from('issue_photos')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setPhotos(data);
    }
  };

  const updateStatus = async (issueId: string, newStatus: string) => {
    const { error } = await supabase
      .from('issues')
      .update({
        status: newStatus,
        updated_by: adminUser?.email || 'Unknown'
      })
      .eq('id', issueId);

    if (!error) {
      loadIssues();
      if (selectedIssue?.id === issueId) {
        setSelectedIssue({ ...selectedIssue, status: newStatus });
      }
    }
  };

  const updatePriority = async (issueId: string, newPriority: string) => {
    const { error } = await supabase
      .from('issues')
      .update({
        priority: newPriority,
        updated_by: adminUser?.email || 'Unknown'
      })
      .eq('id', issueId);

    if (!error) {
      loadIssues();
      if (selectedIssue?.id === issueId) {
        setSelectedIssue({ ...selectedIssue, priority: newPriority });
      }
    }
  };

  const handleEditIssue = () => {
    if (selectedIssue) {
      setEditedDescription(selectedIssue.description);
      setEditedPriority(selectedIssue.priority);
      setIsEditing(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedIssue) return;

    const { error } = await supabase
      .from('issues')
      .update({
        description: editedDescription,
        priority: editedPriority,
        updated_by: adminUser?.email || 'Unknown'
      })
      .eq('id', selectedIssue.id);

    if (!error) {
      setSelectedIssue({
        ...selectedIssue,
        description: editedDescription,
        priority: editedPriority
      });
      loadIssues();
      setIsEditing(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedIssue || !adminUser) return;

    setCommentLoading(true);

    const { error } = await supabase
      .from('issue_comments')
      .insert({
        issue_id: selectedIssue.id,
        comment: newComment,
        created_by: adminUser.email,
        created_by_name: adminUser.full_name || adminUser.email
      });

    if (!error) {
      setNewComment('');
      loadComments(selectedIssue.id);
    }

    setCommentLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock className="w-4 h-4" />;
      case 'in_progress': return <Loader2 className="w-4 h-4" />;
      case 'resolved': return <CheckCircle2 className="w-4 h-4" />;
      case 'closed': return <XCircle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'open': return 'Otwarte';
      case 'in_progress': return 'W trakcie';
      case 'resolved': return 'Rozwiązane';
      case 'closed': return 'Zamknięte';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'resolved': return 'bg-green-100 text-green-800 border-green-200';
      case 'closed': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'low': return 'Niski';
      case 'medium': return 'Średni';
      case 'high': return 'Wysoki';
      case 'critical': return 'Krytyczny';
      default: return priority;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-gray-100 text-gray-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'high': return 'bg-orange-100 text-orange-700';
      case 'critical': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const filteredIssues = statusFilter === 'all'
    ? issues
    : issues.filter(issue => issue.status === statusFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className={`w-8 h-8 animate-spin ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Zgłoszenia</h2>
        <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Zarządzaj zgłoszeniami użytkowników</p>
      </div>

      <div className="mb-6 flex gap-2 flex-wrap">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            statusFilter === 'all'
              ? theme === 'dark'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-500 text-white'
              : theme === 'dark'
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Wszystkie
        </button>
        <button
          onClick={() => setStatusFilter('open')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            statusFilter === 'open'
              ? theme === 'dark'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-500 text-white'
              : theme === 'dark'
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Otwarte
        </button>
        <button
          onClick={() => setStatusFilter('in_progress')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            statusFilter === 'in_progress'
              ? theme === 'dark'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-500 text-white'
              : theme === 'dark'
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          W trakcie
        </button>
        <button
          onClick={() => setStatusFilter('resolved')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            statusFilter === 'resolved'
              ? theme === 'dark'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-500 text-white'
              : theme === 'dark'
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Rozwiązane
        </button>
      </div>

      <div className={`rounded-xl shadow-sm border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={`border-b ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
              <tr>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>ID Zgłoszenia</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Lokalizacja</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Zgłaszający</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Priorytet</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Status</th>
                <th className={`px-6 py-3 text-left text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Data</th>
                <th className={`px-6 py-3 text-right text-xs font-semibold uppercase ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Akcje</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {filteredIssues.map((issue) => (
                <tr key={issue.id} className={theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                  <td className="px-6 py-4">
                    <div className={`font-mono font-medium text-sm ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>
                      #{issue.id.substring(0, 8).toUpperCase()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {issue.facility_name} / {issue.floor_name} / {issue.room_name}
                    </div>
                  </td>
                  <td className={`px-6 py-4 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{issue.user_full_name}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(issue.priority)}`}>
                      {getPriorityLabel(issue.priority)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(issue.status)}`}>
                      {getStatusLabel(issue.status)}
                    </span>
                  </td>
                  <td className={`px-6 py-4 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                    {new Date(issue.created_at).toLocaleDateString('pl-PL')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedIssue(issue)}
                      className={`inline-flex items-center gap-1 font-medium text-sm ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
                    >
                      <Eye className="w-4 h-4" />
                      Szczegóły
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedIssue && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50" onClick={() => { setSelectedIssue(null); setIsEditing(false); }}>
          <div className={`rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
            <div className={`p-6 border-b flex items-start justify-between ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Szczegóły zgłoszenia</h3>
                  <span className={`font-mono font-semibold text-sm px-3 py-1 rounded-lg ${
                    theme === 'dark' ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-700'
                  }`}>
                    #{selectedIssue.id.substring(0, 8).toUpperCase()}
                  </span>
                </div>
                <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {selectedIssue.facility_name} / {selectedIssue.floor_name} / {selectedIssue.room_name}
                </p>
              </div>
              <div className="flex gap-2 ml-4">
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSaveEdit}
                      className="p-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                      title="Zapisz"
                    >
                      <Save className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="p-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                      title="Anuluj"
                    >
                      <XIcon className="w-5 h-5" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleEditIssue}
                    className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    title="Edytuj"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 space-y-6">
              {photos.length > 0 && (
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Zdjęcia ({photos.length})</label>
                  <div className="grid grid-cols-3 gap-2">
                    {photos.map((photo, index) => (
                      <button
                        key={photo.id}
                        onClick={() => setSelectedPhotoIndex(index)}
                        className="relative group"
                      >
                        <img
                          src={photo.photo_url}
                          alt="Issue"
                          className={`w-full h-32 object-cover rounded-lg border ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} transition-opacity group-hover:opacity-75`}
                        />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Eye className="w-8 h-8 text-white drop-shadow-lg" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Opis</label>
                {isEditing ? (
                  <textarea
                    value={editedDescription}
                    onChange={(e) => setEditedDescription(e.target.value)}
                    rows={4}
                    className={`w-full border-2 border-blue-500 rounded-lg px-3 py-2 ${theme === 'dark' ? 'bg-gray-700 text-white' : 'bg-white text-gray-900'}`}
                  />
                ) : (
                  <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>{selectedIssue.description}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Zgłaszający</label>
                  <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>{selectedIssue.user_full_name}</p>
                </div>
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Data zgłoszenia</label>
                  <p className={theme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>{new Date(selectedIssue.created_at).toLocaleString('pl-PL')}</p>
                </div>
              </div>

              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Priorytet</label>
                {isEditing ? (
                  <div className="grid grid-cols-4 gap-2">
                    {['low', 'medium', 'high', 'critical'].map((priority) => (
                      <button
                        key={priority}
                        onClick={() => setEditedPriority(priority)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          editedPriority === priority
                            ? getPriorityColor(priority) + ' ring-2 ring-offset-2 ring-blue-500'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {getPriorityLabel(priority)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(selectedIssue.priority)}`}>
                    {getPriorityLabel(selectedIssue.priority)}
                  </span>
                )}
              </div>

              {!isEditing && (
                <div>
                  <label className={`block text-sm font-semibold mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Zmień status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => updateStatus(selectedIssue.id, 'open')}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        selectedIssue.status === 'open'
                          ? 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Otwarte
                    </button>
                    <button
                      onClick={() => updateStatus(selectedIssue.id, 'in_progress')}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        selectedIssue.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-800 border-2 border-blue-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      W trakcie
                    </button>
                    <button
                      onClick={() => updateStatus(selectedIssue.id, 'resolved')}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        selectedIssue.status === 'resolved'
                          ? 'bg-green-100 text-green-800 border-2 border-green-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Rozwiązane
                    </button>
                    <button
                      onClick={() => updateStatus(selectedIssue.id, 'closed')}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        selectedIssue.status === 'closed'
                          ? 'bg-red-100 text-red-800 border-2 border-red-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Zamknięte
                    </button>
                  </div>
                </div>
              )}

              <div className={`border-t pt-6 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-700'}`} />
                  <h4 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Komentarze ({comments.length})</h4>
                </div>

                <div className="space-y-4 mb-4 max-h-60 overflow-y-auto">
                  {comments.map((comment) => (
                    <div key={comment.id} className={`rounded-lg p-4 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className={`flex items-center gap-2 mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <span className="font-semibold">{comment.created_by_name || comment.created_by}</span>
                        <span className="text-xs">•</span>
                        <span className="text-xs">{new Date(comment.created_at).toLocaleString('pl-PL')}</span>
                      </div>
                      <p className={`${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{comment.comment}</p>
                    </div>
                  ))}
                  {comments.length === 0 && (
                    <p className={`text-center py-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Brak komentarzy</p>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Dodaj komentarz..."
                    className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-500 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                  <button
                    type="submit"
                    disabled={commentLoading || !newComment.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {commentLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>

              <div className={`border-t pt-6 ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-4">
                  <History className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-700'}`} />
                  <h4 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Historia zmian</h4>
                </div>

                <div className="space-y-2">
                  {logs.map((log) => {
                    const getLogLabel = () => {
                      switch (log.log_type) {
                        case 'created':
                          return 'Zgłoszenie utworzone';
                        case 'status_changed':
                          return `Status zmieniony: ${log.old_value} → ${log.new_value}`;
                        case 'priority_changed':
                          return `Priorytet zmieniony: ${log.old_value} → ${log.new_value}`;
                        default:
                          return log.log_type;
                      }
                    };

                    const getLogIcon = () => {
                      switch (log.log_type) {
                        case 'created':
                          return Calendar;
                        case 'status_changed':
                          return Clock;
                        case 'priority_changed':
                          return Flag;
                        default:
                          return History;
                      }
                    };

                    const LogIcon = getLogIcon();

                    return (
                      <div key={log.id} className={`flex items-start gap-3 p-2.5 rounded-lg ${
                        theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                      }`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                        }`}>
                          <LogIcon className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{getLogLabel()}</div>
                          <div className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                            {new Date(log.created_at).toLocaleDateString('pl-PL', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })} • {log.changed_by}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {logs.length === 0 && (
                    <p className={`text-center py-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Brak historii zmian</p>
                  )}
                </div>
              </div>
            </div>

            <div className={`p-6 border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <button
                onClick={() => { setSelectedIssue(null); setIsEditing(false); }}
                className={`w-full py-2.5 font-semibold rounded-lg transition-colors ${theme === 'dark' ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                Zamknij
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedPhotoIndex !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhotoIndex(null)}
        >
          <button
            onClick={() => setSelectedPhotoIndex(null)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <XIcon className="w-6 h-6 text-white" />
          </button>
          <img
            src={photos[selectedPhotoIndex].photo_url}
            alt="Full size"
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
