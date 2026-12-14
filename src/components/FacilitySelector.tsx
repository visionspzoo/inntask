import { useEffect, useState } from 'react';
import { supabase, Facility, Floor, Room } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import { Building2, ChevronRight, Search, Phone, Mail, User } from 'lucide-react';

interface FacilitySelectorProps {
  onRoomSelect: (roomId: string, roomPath: string) => void;
}

export function FacilitySelector({ onRoomSelect }: FacilitySelectorProps) {
  const { theme } = useTheme();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<Floor | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomSearch, setRoomSearch] = useState('');

  useEffect(() => {
    loadFacilities();
  }, []);

  useEffect(() => {
    if (selectedFacility) {
      loadFloors(selectedFacility.id);
      setSelectedFloor(null);
      setRooms([]);
    }
  }, [selectedFacility]);

  useEffect(() => {
    if (selectedFloor) {
      loadRooms(selectedFloor.id);
    }
  }, [selectedFloor]);

  const loadFacilities = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('facilities')
        .select('*')
        .order('name');

      if (error) throw error;
      setFacilities(data || []);
    } catch (error) {
      console.error('Error loading facilities:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFloors = async (facilityId: string) => {
    try {
      const { data, error } = await supabase
        .from('floors')
        .select('*')
        .eq('facility_id', facilityId)
        .order('floor_number');

      if (error) throw error;
      setFloors(data || []);
    } catch (error) {
      console.error('Error loading floors:', error);
    }
  };

  const loadRooms = async (floorId: string) => {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('floor_id', floorId)
        .order('name');

      if (error) throw error;
      setRooms(data || []);
    } catch (error) {
      console.error('Error loading rooms:', error);
    }
  };

  const handleRoomClick = (room: Room) => {
    const path = `${selectedFacility?.name} > ${selectedFloor?.name} > ${room.name}`;
    onRoomSelect(room.id, path);
  };

  const handleBack = () => {
    if (selectedFloor) {
      setSelectedFloor(null);
      setRooms([]);
    } else if (selectedFacility) {
      setSelectedFacility(null);
      setFloors([]);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {selectedFacility && (
        <div className={`rounded-lg px-3 py-2.5 flex items-center justify-between ${
          theme === 'dark'
            ? 'bg-blue-900/20 border border-blue-800'
            : 'bg-blue-50 border border-blue-200'
        }`}>
          <button
            onClick={handleBack}
            className={`font-semibold text-sm ${
              theme === 'dark'
                ? 'text-blue-400 active:text-blue-300'
                : 'text-blue-600 active:text-blue-700'
            }`}
          >
            ← Powrót
          </button>
          <div className={`flex items-center gap-1 text-xs ${
            theme === 'dark' ? 'text-blue-300' : 'text-blue-900'
          }`}>
            <span className="font-medium">{selectedFacility.name}</span>
            {selectedFloor && (
              <>
                <ChevronRight className="w-3 h-3" />
                <span className="font-medium">{selectedFloor.name}</span>
              </>
            )}
          </div>
        </div>
      )}

      {!selectedFacility && (
        <div>
          <h3 className={`text-base font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Wybierz obiekt</h3>
          <div className="grid grid-cols-1 gap-3">
            {facilities.map((facility) => (
              <button
                key={facility.id}
                onClick={() => setSelectedFacility(facility)}
                className={`group relative overflow-hidden rounded-xl border-2 shadow-sm transition-all ${
                  theme === 'dark'
                    ? 'border-gray-700 bg-gray-800 active:border-blue-400'
                    : 'border-gray-200 bg-white active:border-blue-500'
                }`}
              >
                {facility.photo_url ? (
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={facility.photo_url}
                      alt={facility.name}
                      className="w-full h-full object-cover group-active:scale-105 transition-transform duration-200"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 text-left">
                      <div className="font-bold text-lg text-white drop-shadow-lg">{facility.name}</div>
                      {facility.address && (
                        <div className="text-xs text-white/90 mt-1 drop-shadow">{facility.address}</div>
                      )}
                    </div>
                    <div className="absolute top-3 right-3 p-2 bg-white/90 rounded-lg backdrop-blur-sm">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4">
                    <div className={`p-3 rounded-lg ${
                      theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
                    }`}>
                      <Building2 className={`w-6 h-6 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className={`font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{facility.name}</div>
                      {facility.address && (
                        <div className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{facility.address}</div>
                      )}
                    </div>
                    <ChevronRight className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedFacility && !selectedFloor && (
        <div className="space-y-4">
          <div>
            <h3 className={`text-base font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Wybierz piętro</h3>
            <div className="space-y-2.5">
              {floors.map((floor) => (
                <button
                  key={floor.id}
                  onClick={() => setSelectedFloor(floor)}
                  className={`w-full flex items-center justify-between p-4 border-2 rounded-xl transition-all text-left shadow-sm ${
                    theme === 'dark'
                      ? 'bg-gray-800 border-gray-700 active:border-blue-400 active:bg-gray-700'
                      : 'bg-white border-gray-200 active:border-blue-500 active:bg-blue-50'
                  }`}
                >
                  <span className={`font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{floor.name}</span>
                  <ChevronRight className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                </button>
              ))}
            </div>
          </div>

          {(selectedFacility.manager_name || selectedFacility.manager_phone || selectedFacility.manager_email || selectedFacility.manager_notes) && (
            <div className={`rounded-xl shadow-sm border-2 overflow-hidden ${
              theme === 'dark'
                ? 'bg-gray-800 border-blue-800'
                : 'bg-white border-blue-200'
            }`}>
              <div className={`px-4 py-3 ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-gray-700 to-gray-800'
                  : 'bg-gradient-to-r from-blue-600 to-blue-700'
              }`}>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Opiekun obiektu
                </h4>
              </div>
              <div className="p-4 space-y-3">
                {selectedFacility.manager_name && (
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      theme === 'dark' ? 'bg-blue-900/30' : 'bg-blue-100'
                    }`}>
                      <User className={`w-4 h-4 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1">
                      <div className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Imię i nazwisko</div>
                      <div className={`text-sm font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{selectedFacility.manager_name}</div>
                    </div>
                  </div>
                )}
                {selectedFacility.manager_phone && (
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      theme === 'dark' ? 'bg-green-900/30' : 'bg-green-100'
                    }`}>
                      <Phone className={`w-4 h-4 ${theme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                    </div>
                    <div className="flex-1">
                      <div className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Telefon</div>
                      <a href={`tel:${selectedFacility.manager_phone}`} className={`text-sm font-semibold ${
                        theme === 'dark' ? 'text-blue-400 active:text-blue-300' : 'text-blue-600 active:text-blue-700'
                      }`}>{selectedFacility.manager_phone}</a>
                    </div>
                  </div>
                )}
                {selectedFacility.manager_email && (
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      theme === 'dark' ? 'bg-purple-900/30' : 'bg-purple-100'
                    }`}>
                      <Mail className={`w-4 h-4 ${theme === 'dark' ? 'text-purple-400' : 'text-purple-600'}`} />
                    </div>
                    <div className="flex-1">
                      <div className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Email</div>
                      <a href={`mailto:${selectedFacility.manager_email}`} className={`text-sm font-semibold break-all ${
                        theme === 'dark' ? 'text-blue-400 active:text-blue-300' : 'text-blue-600 active:text-blue-700'
                      }`}>{selectedFacility.manager_email}</a>
                    </div>
                  </div>
                )}
                {selectedFacility.manager_notes && (
                  <div className={`pt-2 border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                    <div className={`text-xs font-medium mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Dodatkowe informacje</div>
                    <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{selectedFacility.manager_notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedFloor && (
        <div>
          <h3 className={`text-base font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Wybierz pomieszczenie</h3>
          <div className="relative mb-3">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Szukaj pomieszczenia..."
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:border-blue-500 text-sm font-medium ${
                theme === 'dark'
                  ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder:text-gray-500'
                  : 'bg-white border-gray-200 text-gray-900 placeholder:text-gray-400'
              }`}
            />
          </div>
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {rooms
              .filter((room) => room.name.toLowerCase().includes(roomSearch.toLowerCase()))
              .map((room) => (
                <button
                  key={room.id}
                  onClick={() => handleRoomClick(room)}
                  className={`w-full flex items-center justify-between p-4 border-2 rounded-xl transition-all text-left shadow-sm ${
                    theme === 'dark'
                      ? 'bg-gray-800 border-gray-700 active:border-blue-400 active:bg-gray-700'
                      : 'bg-white border-gray-200 active:border-blue-500 active:bg-blue-50'
                  }`}
                >
                  <span className={`font-semibold ${theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{room.name}</span>
                  <ChevronRight className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
                </button>
              ))}
          </div>
          {rooms.filter((room) => room.name.toLowerCase().includes(roomSearch.toLowerCase())).length === 0 && (
            <div className={`text-center py-8 text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
              Nie znaleziono pomieszczeń
            </div>
          )}
        </div>
      )}
    </div>
  );
}
