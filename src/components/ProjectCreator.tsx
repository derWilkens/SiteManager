import React, { useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type { Project } from '../store/useProjectStore';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, MapPin, X } from 'lucide-react';

interface Props {
  onProjectCreated: (project: Project) => void;
  onCancel?: () => void;
}

// Component to capture map center and zoom
const MapPositionCapture = ({ onPositionChange }: { onPositionChange: (lat: number, lng: number, zoom: number) => void }) => {
  useMapEvents({
    moveend: (e) => {
      const map = e.target;
      const center = map.getCenter();
      onPositionChange(center.lat, center.lng, map.getZoom());
    }
  });
  return null;
};

export default function ProjectCreator({ onProjectCreated, onCancel }: Props) {
  const { user } = useAuthStore();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Default to Germany center
  const [mapState, setMapState] = useState({
    lat: 51.165691,
    lng: 10.451526,
    zoom: 6
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          name: name.trim(),
          map_center_lat: mapState.lat,
          map_center_lng: mapState.lng,
          map_zoom: mapState.zoom,
          owner_id: user.id
        })
        .select()
        .single();

      if (error) throw error;
      if (data) onProjectCreated(data as Project);
      
    } catch (err: any) {
      setError(err.message || 'Fehler beim Erstellen des Projekts');
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-[var(--color-surface-container-low)] flex flex-col z-20">
      {/* Header */}
      <div className="h-16 bg-[var(--color-surface-container-lowest)] border-b border-[var(--color-outline-variant)]/50 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[var(--color-primary-container)] flex items-center justify-center text-[var(--color-primary)]">
            <MapPin className="w-4 h-4" />
          </div>
          <h2 className="text-lg font-semibold">Neues Projekt anlegen</h2>
        </div>
        
        {onCancel && (
          <button onClick={onCancel} className="p-2 text-[var(--color-outline)] hover:text-[var(--color-on-surface)] transition-colors rounded">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Form */}
        <div className="w-80 bg-[var(--color-surface-container-lowest)] border-r border-[var(--color-outline-variant)]/50 p-6 flex flex-col shrink-0 shadow-sm z-10">
          <form onSubmit={handleCreate} className="space-y-6 flex-1 flex flex-col">
            <div>
              <p className="text-sm text-[var(--color-on-surface-variant)] mb-6">
                Definieren Sie den Namen und den initialen Kartenausschnitt für Ihr neues Bauprojekt.
              </p>

              {error && (
                <div className="mb-4 p-3 bg-[var(--color-error-container)] text-[var(--color-on-error-container)] text-sm rounded">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
                  Projektname
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="z.B. Baustelle Nord"
                  className="w-full px-3 py-2 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-colors text-sm"
                  required
                />
              </div>
            </div>

            <div className="mt-auto pt-6 border-t border-[var(--color-outline-variant)]/30">
              <div className="text-xs text-[var(--color-on-surface-variant)] mb-4 bg-[var(--color-surface-container-low)] p-3 rounded">
                <span className="font-semibold block mb-1">Kartenausschnitt</span>
                Navigieren Sie auf der Karte zum gewünschten Bereich. Der aktuelle Ausschnitt wird als Startansicht gespeichert.
              </div>
              
              <div className="flex gap-3">
                {onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="flex-1 py-2 px-4 rounded text-sm font-medium border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors"
                  >
                    Abbrechen
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading || !name.trim()}
                  className="flex-1 py-2 px-4 rounded text-sm font-medium bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dim)] text-[var(--color-on-primary)] hover:opacity-90 disabled:opacity-50 transition-all flex justify-center items-center"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Projekt speichern'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Map Selection Area */}
        <div className="flex-1 relative bg-[var(--color-surface-dim)]">
          <MapContainer 
            center={[mapState.lat, mapState.lng]} 
            zoom={mapState.zoom} 
            className="w-full h-full"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapPositionCapture 
              onPositionChange={(lat, lng, zoom) => setMapState({ lat, lng, zoom })} 
            />
            
            {/* Center Crosshair Overlay */}
            <div className="absolute inset-0 pointer-events-none z-[1000] flex items-center justify-center">
              <div className="relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 opacity-50">
                  <div className="absolute top-1/2 left-0 right-0 h-px bg-black"></div>
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-black"></div>
                </div>
              </div>
            </div>
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
