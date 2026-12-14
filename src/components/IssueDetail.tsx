import { useEffect, useState, useRef, ChangeEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import { ArrowLeft, AlertCircle, Clock, CheckCircle2, XCircle, MapPin, User as UserIcon, Calendar, MessageSquare, Camera, X, Send, AlertTriangle, Flag, History } from 'lucide-react';

interface IssueWithDetails {
  id: string;
  room_id: string;
  description: string;
  photo_url: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  reported_by: string;
  created_at: string;
  updated_at: string;
  room_name?: string;
  floor_name?: string;
  facility_name?: string;
}

interface IssuePhoto {
  id: string;
  photo_url: string;
  uploaded_by: string;
  created_at: string;
}

interface IssueComment {
  id: string;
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

interface IssueDetailProps {
  issue: IssueWithDetails;
  onBack: () => void;
  userEmail: string;
  userName: string;
}

export function IssueDetail({ issue, onBack, userEmail, userName }: IssueDetailProps) {
  const { theme } = useTheme();
  const [photos, setPhotos] = useState<IssuePhoto[]>([]);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [logs, setLogs] = useState<IssueLog[]>([]);
  const [newComment, setNewComment] = useState('');
  const [commentPhoto, setCommentPhoto] = useState<File | null>(null);
  const [commentPhotoPreview, setCommentPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPhotos();
    loadComments();
    loadLogs();

    const photosSubscription = supabase
      .channel('issue-photos-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issue_photos', filter: `issue_id=eq.${issue.id}` }, () => {
        loadPhotos();
      })
      .subscribe();

    const commentsSubscription = supabase
      .channel('issue-comments-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issue_comments', filter: `issue_id=eq.${issue.id}` }, () => {
        loadComments();
      })
      .subscribe();

    const logsSubscription = supabase
      .channel('issue-logs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issue_logs', filter: `issue_id=eq.${issue.id}` }, () => {
        loadLogs();
      })
      .subscribe();

    return () => {
      photosSubscription.unsubscribe();
      commentsSubscription.unsubscribe();
      logsSubscription.unsubscribe();
    };
  }, [issue.id]);

  const loadPhotos = async () => {
    const { data, error } = await supabase
      .from('issue_photos')
      .select('*')
      .eq('issue_id', issue.id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setPhotos(data);
    } else if (error) {
      console.error('Error loading photos:', error);
    }

    if (issue.photo_url && (!data || data.length === 0)) {
      setPhotos([{
        id: 'legacy',
        photo_url: issue.photo_url,
        uploaded_by: issue.reported_by,
        created_at: issue.created_at
      }]);
    }
  };

  const loadComments = async () => {
    const { data, error } = await supabase
      .from('issue_comments')
      .select('*')
      .eq('issue_id', issue.id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setComments(data);
    }
  };

  const loadLogs = async () => {
    const { data, error } = await supabase
      .from('issue_logs')
      .select('*')
      .eq('issue_id', issue.id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setLogs(data);
    }
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5242880) {
        alert('Zdjęcie jest za duże. Maksymalny rozmiar to 5MB.');
        return;
      }

      setCommentPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCommentPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeCommentPhoto = () => {
    setCommentPhoto(null);
    setCommentPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newComment.trim() && !commentPhoto) {
      return;
    }

    setSubmitting(true);

    try {
      let photoUrl: string | null = null;

      if (commentPhoto) {
        photoUrl = await uploadPhoto(commentPhoto);
      }

      const { error } = await supabase
        .from('issue_comments')
        .insert({
          issue_id: issue.id,
          comment: newComment.trim(),
          photo_url: photoUrl,
          created_by: userEmail,
          created_by_name: userName
        });

      if (error) throw error;

      setNewComment('');
      setCommentPhoto(null);
      setCommentPhotoPreview(null);
      loadComments();
    } catch (error) {
      console.error('Error submitting comment:', error);
      alert('Błąd podczas dodawania komentarza.');
    } finally {
      setSubmitting(false);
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
          bgColor: theme === 'dark' ? 'bg-red-900/30' : 'bg-red-100',
          borderColor: theme === 'dark' ? 'border-red-800' : 'border-red-200'
        };
      case 'high':
        return {
          label: 'Wysoki',
          icon: Flag,
          color: theme === 'dark' ? 'text-orange-400' : 'text-orange-600',
          bgColor: theme === 'dark' ? 'bg-orange-900/30' : 'bg-orange-100',
          borderColor: theme === 'dark' ? 'border-orange-800' : 'border-orange-200'
        };
      case 'medium':
        return {
          label: 'Średni',
          icon: Flag,
          color: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
          bgColor: theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100',
          borderColor: theme === 'dark' ? 'border-blue-800' : 'border-blue-200'
        };
      case 'low':
        return {
          label: 'Niski',
          icon: Flag,
          color: theme === 'dark' ? 'text-gray-400' : 'text-gray-600',
          bgColor: theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100',
          borderColor: theme === 'dark' ? 'border-gray-600' : 'border-gray-200'
        };
      default:
        return {
          label: 'Średni',
          icon: Flag,
          color: theme === 'dark' ? 'text-blue-400' : 'text-blue-600',
          bgColor: theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100',
          borderColor: theme === 'dark' ? 'border-blue-800' : 'border-blue-200'
        };
    }
  };

  const statusConfig = getStatusConfig(issue.status);
  const StatusIcon = statusConfig.icon;
  const priorityConfig = getPriorityConfig(issue.priority);
  const PriorityIcon = priorityConfig.icon;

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
          <div>
            <h1 className="text-xl font-bold">Szczegóły zgłoszenia</h1>
            <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-blue-100'}`}>ID: {issue.id.slice(0, 8)}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="p-4 pb-32 space-y-4">
          <div className={`rounded-xl shadow-sm border overflow-hidden ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}>
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${statusConfig.bgColor} ${statusConfig.color}`}
                >
                  <StatusIcon className="w-4 h-4" />
                  {statusConfig.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${priorityConfig.bgColor} ${priorityConfig.color}`}
                >
                  <PriorityIcon className="w-4 h-4" />
                  {priorityConfig.label}
                </span>
              </div>
            </div>

            {photos.length > 0 && (
              <div className="relative">
                <div className="overflow-x-auto">
                  <div className="flex gap-2 p-4">
                    {photos.map((photo, index) => (
                      <button
                        key={photo.id}
                        onClick={() => setSelectedPhotoIndex(index)}
                        className={`flex-shrink-0 w-32 h-32 rounded-lg overflow-hidden border-2 transition-colors ${
                          theme === 'dark'
                            ? 'border-gray-700 active:border-blue-400'
                            : 'border-gray-200 active:border-blue-500'
                        }`}
                      >
                        <img
                          src={photo.photo_url}
                          alt={`Photo ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 space-y-4">
              <div>
                <h2 className={`text-sm font-bold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  Lokalizacja
                </h2>
                <div className={`flex items-start gap-3 p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-blue-900/20' : 'bg-blue-50'
                }`}>
                  <MapPin className={`w-5 h-5 flex-shrink-0 mt-0.5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                  <div className={`text-sm ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
                    <div className="font-bold">{issue.facility_name}</div>
                    <div className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      {issue.floor_name} → {issue.room_name}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h2 className={`text-sm font-bold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  Opis problemu
                </h2>
                <p className={`text-base leading-relaxed p-3 rounded-lg ${
                  theme === 'dark' ? 'bg-gray-700 text-gray-200' : 'bg-gray-50 text-gray-800'
                }`}>
                  {issue.description}
                </p>
              </div>

              <div>
                <h2 className={`text-sm font-bold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  Informacje
                </h2>
                <div className="space-y-2">
                  <div className={`flex items-center gap-3 p-3 rounded-lg ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <UserIcon className={`w-5 h-5 flex-shrink-0 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
                    <div className="flex-1">
                      <div className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>Zgłaszający</div>
                      <div className={`text-sm font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{issue.reported_by}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={`rounded-xl shadow-sm border overflow-hidden ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}>
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-base font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
                <MessageSquare className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                Konwersacja ({comments.length})
              </h2>
            </div>

            <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
              {comments.length === 0 ? (
                <p className={`text-sm text-center py-4 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                  Brak komentarzy. Dodaj pierwszy komentarz.
                </p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className={`rounded-lg p-3 ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
                        }`}>
                          <UserIcon className={`w-4 h-4 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                        </div>
                        <div>
                          <div className={`text-sm font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{comment.created_by_name || comment.created_by}</div>
                          <div className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                            {new Date(comment.created_at).toLocaleDateString('pl-PL', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                    {comment.comment && (
                      <p className={`text-sm mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-800'}`}>{comment.comment}</p>
                    )}
                    {comment.photo_url && (
                      <img
                        src={comment.photo_url}
                        alt="Comment"
                        className={`w-full max-h-48 object-cover rounded-lg border ${
                          theme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                        }`}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`rounded-xl shadow-sm border overflow-hidden ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}>
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-base font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
                <History className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
                Historia zmian
              </h2>
            </div>

            <div className="p-4 space-y-2">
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
            </div>
          </div>
        </div>
      </main>

      <div className={`fixed bottom-0 left-0 right-0 border-t p-4 shadow-lg ${
        theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <form onSubmit={handleSubmitComment}>
          {commentPhotoPreview && (
            <div className="mb-2 relative inline-block">
              <img
                src={commentPhotoPreview}
                alt="Preview"
                className={`h-20 rounded-lg border-2 ${theme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}
              />
              <button
                type="button"
                onClick={removeCommentPhoto}
                className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full active:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="hidden"
              id="comment-photo"
            />
            <label
              htmlFor="comment-photo"
              className={`p-3 rounded-lg transition-colors cursor-pointer ${
                theme === 'dark' ? 'bg-gray-700 active:bg-gray-600' : 'bg-gray-100 active:bg-gray-200'
              }`}
            >
              <Camera className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`} />
            </label>
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Dodaj komentarz..."
              className={`flex-1 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-200 placeholder-gray-500'
                  : 'bg-gray-100 text-gray-900'
              }`}
            />
            <button
              type="submit"
              disabled={submitting || (!newComment.trim() && !commentPhoto)}
              className="p-3 bg-blue-600 text-white rounded-lg active:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>

      {selectedPhotoIndex !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhotoIndex(null)}
        >
          <button
            onClick={() => setSelectedPhotoIndex(null)}
            className="absolute top-4 right-4 p-2 bg-white/20 rounded-lg text-white"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={photos[selectedPhotoIndex].photo_url}
            alt="Full size"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
