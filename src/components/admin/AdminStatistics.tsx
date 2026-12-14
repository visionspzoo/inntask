import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { BarChart3, Clock, CheckCircle, TrendingUp, Users, MessageSquare, Loader2, Calendar, Building2, Layers, DoorOpen, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface Statistics {
  totalIssues: number;
  avgResponseTime: string;
  avgCompletionTime: string;
  topAdmins: Array<{
    name: string;
    commentCount: number;
    completedIssues: number;
  }>;
  topLocations: {
    facilities: Array<{ name: string; count: number }>;
    floors: Array<{ name: string; facilityName: string; count: number }>;
    rooms: Array<{ name: string; floorName: string; facilityName: string; count: number }>;
  };
}

type ModalType = 'admins' | 'facilities' | 'floors' | 'rooms' | null;

export function AdminStatistics() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState<ModalType>(null);
  const [statistics, setStatistics] = useState<Statistics>({
    totalIssues: 0,
    avgResponseTime: 'N/A',
    avgCompletionTime: 'N/A',
    topAdmins: [],
    topLocations: {
      facilities: [],
      floors: [],
      rooms: []
    }
  });

  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [startDate, setStartDate] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);

  useEffect(() => {
    loadStatistics();
  }, [startDate, endDate]);

  const loadStatistics = async () => {
    setLoading(true);

    const endDateTime = new Date(endDate);
    endDateTime.setHours(23, 59, 59, 999);

    const { data: issues, error: issuesError } = await supabase
      .from('issues')
      .select('*')
      .gte('created_at', startDate)
      .lte('created_at', endDateTime.toISOString());

    if (issuesError || !issues) {
      setLoading(false);
      return;
    }

    const totalIssues = issues.length;

    let totalResponseTimeMs = 0;
    let responseCount = 0;
    let totalCompletionTimeMs = 0;
    let completionCount = 0;

    for (const issue of issues) {
      const { data: logs } = await supabase
        .from('issue_logs')
        .select('*')
        .eq('issue_id', issue.id)
        .order('created_at', { ascending: true });

      if (logs && logs.length > 0) {
        const createdLog = logs.find(log => log.log_type === 'created');
        const firstResponseLog = logs.find(log =>
          log.log_type === 'status_changed' && log.new_value === 'in_progress'
        );

        if (createdLog && firstResponseLog) {
          const responseTime = new Date(firstResponseLog.created_at).getTime() - new Date(createdLog.created_at).getTime();
          totalResponseTimeMs += responseTime;
          responseCount++;
        }

        const resolvedLog = logs.find(log =>
          log.log_type === 'status_changed' && (log.new_value === 'resolved' || log.new_value === 'closed')
        );

        if (createdLog && resolvedLog) {
          const completionTime = new Date(resolvedLog.created_at).getTime() - new Date(createdLog.created_at).getTime();
          totalCompletionTimeMs += completionTime;
          completionCount++;
        }
      }
    }

    const avgResponseTime = responseCount > 0
      ? formatDuration(totalResponseTimeMs / responseCount)
      : 'N/A';

    const avgCompletionTime = completionCount > 0
      ? formatDuration(totalCompletionTimeMs / completionCount)
      : 'N/A';

    const { data: comments } = await supabase
      .from('issue_comments')
      .select('created_by_name, issue_id')
      .gte('created_at', startDate)
      .lte('created_at', endDateTime.toISOString());

    const commentsByAdmin: { [key: string]: number } = {};
    if (comments) {
      comments.forEach(comment => {
        const adminName = comment.created_by_name || 'Unknown';
        commentsByAdmin[adminName] = (commentsByAdmin[adminName] || 0) + 1;
      });
    }

    const { data: resolvedIssues } = await supabase
      .from('issue_logs')
      .select('changed_by, issue_id')
      .eq('log_type', 'status_changed')
      .in('new_value', ['resolved', 'closed'])
      .gte('created_at', startDate)
      .lte('created_at', endDateTime.toISOString());

    const completedByAdmin: { [key: string]: Set<string> } = {};
    if (resolvedIssues) {
      resolvedIssues.forEach(log => {
        const adminName = log.changed_by || 'Unknown';
        if (!completedByAdmin[adminName]) {
          completedByAdmin[adminName] = new Set();
        }
        completedByAdmin[adminName].add(log.issue_id);
      });
    }

    const adminNames = new Set([
      ...Object.keys(commentsByAdmin),
      ...Object.keys(completedByAdmin)
    ]);

    const topAdmins = Array.from(adminNames)
      .map(name => ({
        name,
        commentCount: commentsByAdmin[name] || 0,
        completedIssues: completedByAdmin[name]?.size || 0
      }))
      .sort((a, b) => {
        const scoreA = a.commentCount + a.completedIssues * 2;
        const scoreB = b.commentCount + b.completedIssues * 2;
        return scoreB - scoreA;
      });

    const { data: issuesWithLocation } = await supabase
      .from('issues')
      .select(`
        id,
        room_id,
        rooms (
          id,
          name,
          floor_id,
          floors (
            id,
            name,
            facility_id,
            facilities (
              id,
              name
            )
          )
        )
      `)
      .gte('created_at', startDate)
      .lte('created_at', endDateTime.toISOString());

    const facilityCounts: { [key: string]: { name: string; count: number } } = {};
    const floorCounts: { [key: string]: { name: string; facilityName: string; count: number } } = {};
    const roomCounts: { [key: string]: { name: string; floorName: string; facilityName: string; count: number } } = {};

    if (issuesWithLocation) {
      issuesWithLocation.forEach((issue: any) => {
        if (issue.rooms?.floors?.facilities) {
          const facilityId = issue.rooms.floors.facilities.id;
          const facilityName = issue.rooms.floors.facilities.name;
          if (!facilityCounts[facilityId]) {
            facilityCounts[facilityId] = { name: facilityName, count: 0 };
          }
          facilityCounts[facilityId].count++;

          const floorId = issue.rooms.floors.id;
          const floorName = issue.rooms.floors.name;
          if (!floorCounts[floorId]) {
            floorCounts[floorId] = { name: floorName, facilityName, count: 0 };
          }
          floorCounts[floorId].count++;

          const roomId = issue.rooms.id;
          const roomName = issue.rooms.name;
          if (!roomCounts[roomId]) {
            roomCounts[roomId] = { name: roomName, floorName, facilityName, count: 0 };
          }
          roomCounts[roomId].count++;
        }
      });
    }

    const topFacilities = Object.values(facilityCounts)
      .sort((a, b) => b.count - a.count);

    const topFloors = Object.values(floorCounts)
      .sort((a, b) => b.count - a.count);

    const topRooms = Object.values(roomCounts)
      .sort((a, b) => b.count - a.count);

    setStatistics({
      totalIssues,
      avgResponseTime,
      avgCompletionTime,
      topAdmins,
      topLocations: {
        facilities: topFacilities,
        floors: topFloors,
        rooms: topRooms
      }
    });

    setLoading(false);
  };

  const formatDuration = (ms: number): string => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    if (days > 0) {
      return `${days}d ${remainingHours}h`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      const minutes = Math.floor(ms / (1000 * 60));
      return `${minutes}min`;
    }
  };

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
        <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Statystyki</h2>
        <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Przegląd statystyk i raportów zgłoszeń</p>
      </div>

      <div className={`rounded-xl shadow-sm border p-6 mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex items-center gap-3 mb-4">
          <Calendar className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
          <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Zakres dat</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Data początkowa</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              max={endDate}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
          </div>
          <div>
            <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Data końcowa</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate}
              max={today.toISOString().split('T')[0]}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
              <BarChart3 className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
            </div>
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Ilość zgłoszeń</h3>
          </div>
          <p className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{statistics.totalIssues}</p>
          <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>W wybranym okresie</p>
        </div>

        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-green-500/20' : 'bg-green-100'}`}>
              <Clock className={`w-6 h-6 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
            </div>
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Średni czas reakcji</h3>
          </div>
          <p className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{statistics.avgResponseTime}</p>
          <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>Otwarte → W trakcie</p>
        </div>

        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
              <CheckCircle className={`w-6 h-6 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
            </div>
            <h3 className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Średni czas realizacji</h3>
          </div>
          <p className={`text-3xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{statistics.avgCompletionTime}</p>
          <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>Otwarte → Zamknięte</p>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm border p-6 mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <TrendingUp className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
            <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Największa aktywność administratorów</h3>
          </div>
          {statistics.topAdmins.length > 5 && (
            <button
              onClick={() => setShowModal('admins')}
              className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
            >
              Zobacz wszystkie
            </button>
          )}
        </div>

        {statistics.topAdmins.length > 0 ? (
          <div className="space-y-4">
            {statistics.topAdmins.slice(0, 5).map((admin, index) => (
              <div key={admin.name} className={`flex items-center gap-4 p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                  index === 0
                    ? theme === 'dark' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700'
                    : index === 1
                    ? theme === 'dark' ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-200 text-gray-700'
                    : index === 2
                    ? theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                    : theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                }`}>
                  {index + 1}
                </div>
                <div className="flex-1">
                  <h4 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{admin.name}</h4>
                  <div className="flex items-center gap-4 mt-1">
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                      <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {admin.commentCount} {admin.commentCount === 1 ? 'komentarz' : 'komentarzy'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                      <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {admin.completedIssues} {admin.completedIssues === 1 ? 'zrealizowane' : 'zrealizowanych'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Users className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>Brak danych o aktywności administratorów w wybranym okresie</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Building2 className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Top obiekty</h3>
            </div>
            {statistics.topLocations.facilities.length > 5 && (
              <button
                onClick={() => setShowModal('facilities')}
                className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
              >
                Wszystkie
              </button>
            )}
          </div>
          {statistics.topLocations.facilities.length > 0 ? (
            <div className="space-y-3">
              {statistics.topLocations.facilities.slice(0, 5).map((facility, index) => (
                <div key={index} className={`flex items-center justify-between p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {index + 1}
                    </div>
                    <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{facility.name}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {facility.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Building2 className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Brak danych</p>
            </div>
          )}
        </div>

        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Layers className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Top piętra</h3>
            </div>
            {statistics.topLocations.floors.length > 5 && (
              <button
                onClick={() => setShowModal('floors')}
                className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
              >
                Wszystkie
              </button>
            )}
          </div>
          {statistics.topLocations.floors.length > 0 ? (
            <div className="space-y-3">
              {statistics.topLocations.floors.slice(0, 5).map((floor, index) => (
                <div key={index} className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                      }`}>
                        {index + 1}
                      </div>
                      <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{floor.name}</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                    }`}>
                      {floor.count}
                    </span>
                  </div>
                  <p className={`text-xs ml-11 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>{floor.facilityName}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Layers className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Brak danych</p>
            </div>
          )}
        </div>

        <div className={`rounded-xl shadow-sm border p-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <DoorOpen className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
              <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Top pomieszczenia</h3>
            </div>
            {statistics.topLocations.rooms.length > 5 && (
              <button
                onClick={() => setShowModal('rooms')}
                className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
              >
                Wszystkie
              </button>
            )}
          </div>
          {statistics.topLocations.rooms.length > 0 ? (
            <div className="space-y-3">
              {statistics.topLocations.rooms.slice(0, 5).map((room, index) => (
                <div key={index} className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {index + 1}
                      </div>
                      <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{room.name}</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {room.count}
                    </span>
                  </div>
                  <p className={`text-xs ml-11 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                    {room.floorName} / {room.facilityName}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <DoorOpen className={`w-12 h-12 mx-auto mb-3 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Brak danych</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50" onClick={() => setShowModal(null)}>
          <div className={`rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
            <div className={`p-6 border-b flex items-center justify-between sticky top-0 ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
              <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {showModal === 'admins' && 'Pełna lista aktywności administratorów'}
                {showModal === 'facilities' && 'Pełna lista obiektów'}
                {showModal === 'floors' && 'Pełna lista pięter'}
                {showModal === 'rooms' && 'Pełna lista pomieszczeń'}
              </h3>
              <button
                onClick={() => setShowModal(null)}
                className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
              >
                <X className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
              </button>
            </div>

            <div className="p-6">
              {showModal === 'admins' && (
                <div className="space-y-3">
                  {statistics.topAdmins.map((admin, index) => (
                    <div key={admin.name} className={`flex items-center gap-4 p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                        index === 0
                          ? theme === 'dark' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700'
                          : index === 1
                          ? theme === 'dark' ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-200 text-gray-700'
                          : index === 2
                          ? theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                          : theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <h4 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{admin.name}</h4>
                        <div className="flex items-center gap-4 mt-1">
                          <div className="flex items-center gap-1.5">
                            <MessageSquare className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              {admin.commentCount} {admin.commentCount === 1 ? 'komentarz' : 'komentarzy'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle className={`w-4 h-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                            <span className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              {admin.completedIssues} {admin.completedIssues === 1 ? 'zrealizowane' : 'zrealizowanych'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {showModal === 'facilities' && (
                <div className="space-y-3">
                  {statistics.topLocations.facilities.map((facility, index) => (
                    <div key={index} className={`flex items-center justify-between p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                          theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {index + 1}
                        </div>
                        <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{facility.name}</span>
                      </div>
                      <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                        theme === 'dark' ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {facility.count} {facility.count === 1 ? 'zgłoszenie' : 'zgłoszeń'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {showModal === 'floors' && (
                <div className="space-y-3">
                  {statistics.topLocations.floors.map((floor, index) => (
                    <div key={index} className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                            theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                          }`}>
                            {index + 1}
                          </div>
                          <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{floor.name}</span>
                        </div>
                        <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                          theme === 'dark' ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                        }`}>
                          {floor.count} {floor.count === 1 ? 'zgłoszenie' : 'zgłoszeń'}
                        </span>
                      </div>
                      <p className={`text-sm ml-13 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{floor.facilityName}</p>
                    </div>
                  ))}
                </div>
              )}

              {showModal === 'rooms' && (
                <div className="space-y-3">
                  {statistics.topLocations.rooms.map((room, index) => (
                    <div key={index} className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                            theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                          }`}>
                            {index + 1}
                          </div>
                          <span className={`font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{room.name}</span>
                        </div>
                        <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                          theme === 'dark' ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {room.count} {room.count === 1 ? 'zgłoszenie' : 'zgłoszeń'}
                        </span>
                      </div>
                      <p className={`text-sm ml-13 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                        {room.floorName} / {room.facilityName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
