import React, { useEffect, useState, useCallback } from 'react';
import type { Project } from '../store/useProjectStore';
import { useAssignmentStore, type SpatialAssignment } from '../store/useAssignmentStore';
import { MapContainer, TileLayer, useMap, GeoJSON, Popup, ZoomControl, ScaleControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import AssignmentForm from './AssignmentForm';
import { supabase } from '../lib/supabase';
import Timeline from './Timeline';
import { useTimelineStore } from '../store/useTimelineStore';
import toast, { Toaster } from 'react-hot-toast';
import { formatQuarterFromDate } from '../utils/date';

interface Props {
  project: Project;
}

function debounce(fn: Function, ms: number) {
  let timeoutId: ReturnType<typeof setTimeout>;
  return function (this: any, ...args: any[]) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), ms);
  };
}

const MapUpdater = ({ project }: { project: Project }) => {
  const map = useMap();
  const lastProjectIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (project.id !== lastProjectIdRef.current) {
      map.setView([project.map_center_lat, project.map_center_lng], project.map_zoom);
      lastProjectIdRef.current = project.id;
    }
  }, [project.id, project.map_center_lat, project.map_center_lng, project.map_zoom, map]);
  
  return null;
};

const FitAllControl = ({ assignments }: { assignments: SpatialAssignment[] }) => {
  const map = useMap();

  const fitAll = () => {
    if (assignments.length === 0) return;
    const geoJsonData: any = {
      type: "FeatureCollection",
      features: assignments.filter(a => a.geometry).map(a => ({
        type: "Feature",
        geometry: a.geometry,
        properties: {}
      }))
    };
    const geoJsonLayer = L.geoJSON(geoJsonData);
    const bounds = geoJsonLayer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        paddingTopLeft: [50, 50],
        paddingBottomRight: [50, 150] // Extra padding for timeline
      });
    }
  };

  return (
    <div className="absolute top-[130px] right-[10px] z-[1000] leaflet-bar">
      <a 
        href="#"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); fitAll(); }}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="flex items-center justify-center bg-white hover:bg-gray-100 text-slate-700 w-[34px] h-[34px] border-black/20"
        title="Alle einpassen (Fit All)"
        style={{ display: 'flex', textDecoration: 'none' }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
      </a>
    </div>
  );
};

const GeomanControls = ({ onCreate, project, currentDate }: { onCreate: (e: any) => void, project: Project, currentDate: Date }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.pm.addControls({
      position: 'topleft',
      drawMarker: false,
      drawCircleMarker: false,
      drawPolyline: false,
      drawRectangle: true,
      drawPolygon: true,
      drawCircle: false,
      drawText: false,
      editMode: true,
      dragMode: true,
      removalMode: true,
    });

    map.pm.setGlobalOptions({ 
      pathOptions: { color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.2 }
    });

    const checkCollision = async (layer: any) => {
      try {
        const geometry = layer.toGeoJSON().geometry;
        const { data: collisions } = await supabase.rpc('check_collision', {
          p_project_id: project.id,
          p_geom: geometry,
          p_start: currentDate.toISOString(),
          p_end: new Date(currentDate.getTime() + 1000 * 60 * 60 * 24).toISOString()
        });

        if (collisions && collisions.length > 0) {
          layer.setStyle({ color: '#ef4444', fillColor: '#ef4444' });
        } else {
          layer.setStyle({ color: '#3b82f6', fillColor: '#3b82f6' });
        }
      } catch (err) {
        console.error('Collision check error:', err);
      }
    };

    const debouncedCheck = debounce(checkCollision, 300);

    map.on('pm:drawstart', (e: any) => {
      const { workingLayer } = e;
      workingLayer.on('pm:vertexadded pm:vertexremoved pm:markerdrag', () => {
        debouncedCheck(workingLayer);
      });
    });

    map.on('pm:create', onCreate);
    return () => {
      map.pm.removeControls();
      map.off('pm:drawstart');
      map.off('pm:create', onCreate);
    };
  }, [map, onCreate, project, currentDate]);

  return null;
};

export default function MapView({ project }: Props) {
  const { assignments, fetchAssignments, addAssignment } = useAssignmentStore();
  const { currentDate, showAll } = useTimelineStore();
  const [pendingLayer, setPendingLayer] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);

  // Stable reference to fetchAssignments - avoids re-render loop
  const fetchAssignmentsRef = React.useRef(fetchAssignments);
  fetchAssignmentsRef.current = fetchAssignments;

  useEffect(() => {
    const projectId = project.id;
    fetchAssignmentsRef.current(projectId);

    // Setup Realtime subscription - only depends on project.id
    const channel = supabase
      .channel(`spatial_assignments_${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'spatial_assignments',
          filter: `project_id=eq.${projectId}`
        },
        (payload) => {
          fetchAssignmentsRef.current(projectId);
          if (payload.eventType === 'INSERT') {
            toast.success(`Neue Zuweisung: ${payload.new.name}`);
          } else if (payload.eventType === 'UPDATE') {
            toast.success(`Zuweisung aktualisiert: ${payload.new.name}`);
          } else if (payload.eventType === 'DELETE') {
            toast.info('Zuweisung entfernt');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [project.id]); // Only re-run when project changes

  const handleCreate = useCallback((e: any) => {
    setPendingLayer(e.layer);
    setShowForm(true);
  }, []);

  const handleCancel = () => {
    if (pendingLayer) {
      pendingLayer.remove();
    }
    setPendingLayer(null);
    setShowForm(false);
  };

  const handleSubmit = async (data: any) => {
    const geometry = pendingLayer.toGeoJSON().geometry;

    const { data: collisions, error: collError } = await supabase.rpc('check_collision', {
      p_project_id: project.id,
      p_geom: geometry,
      p_start: data.start_time,
      p_end: data.end_time
    });

    if (collError) {
      return { success: false, message: 'Kollisionsprüfung fehlgeschlagen: ' + collError.message };
    }

    if (collisions && collisions.length > 0) {
      const labels = collisions.map((c: any) => c.label).join(', ');
      return { 
        success: false, 
        message: `Kollision erkannt mit: ${labels}. Bitte Zeitraum oder Fläche anpassen.` 
      };
    }

    const { error: saveError } = await addAssignment({
      project_id: project.id,
      label: data.label,
      type: data.type || 'zone',
      geometry: geometry,
      start_time: data.start_time,
      end_time: data.end_time,
      status: 'active',
      user_id: data.user_id || null
    });

    if (saveError) {
      return { success: false, message: 'Fehler beim Speichern: ' + saveError.message };
    }

    pendingLayer.remove();
    setPendingLayer(null);
    setShowForm(false);
    return { success: true };
  };

  return (
    <div className="absolute inset-0 bg-[var(--color-surface-dim)] z-0">
      <Toaster position="top-right" />
      <MapContainer 
        center={[project.map_center_lat, project.map_center_lng]} 
        zoom={project.map_zoom} 
        maxZoom={24}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxNativeZoom={19}
          maxZoom={24}
        />
        
        <ScaleControl position="topright" imperial={false} />
        <ZoomControl position="topright" />
        <FitAllControl assignments={assignments} />
        
        {/* Render assignments, filtered by timeline unless showAll is active */}
        {assignments.filter(a => {
          if (!a.geometry) return false;
          if (showAll) return true;
          const start = new Date(a.start_time); start.setHours(0, 0, 0, 0);
          const end = new Date(a.end_time); end.setHours(23, 59, 59, 999);
          const cur = new Date(currentDate); cur.setHours(0, 0, 0, 0);
          return cur >= start && cur <= end;
        }).map(a => (
          <GeoJSON 
            key={a.id} 
            data={a.geometry} 
            style={{ color: '#3b82f6', fillOpacity: 0.3 }}
          >
            <Popup>
              <div className="p-2 min-w-[150px]">
                <h4 className="font-bold border-b mb-2 pb-1">{a.label}</h4>
                <div className="text-xs space-y-1">
                  <p><strong>Status:</strong> {a.status}</p>
                  <p><strong>Von:</strong> {formatQuarterFromDate(a.start_time)}</p>
                  <p><strong>Bis:</strong> {formatQuarterFromDate(a.end_time)}</p>
                </div>
              </div>
            </Popup>
          </GeoJSON>
        ))}

        <MapUpdater project={project} />
        <GeomanControls onCreate={handleCreate} project={project} currentDate={currentDate} />
      </MapContainer>

      {showForm && pendingLayer && (
        <AssignmentForm 
          onSubmit={handleSubmit} 
          onCancel={handleCancel} 
          initialGeometry={pendingLayer.toGeoJSON().geometry} 
        />
      )}

      <Timeline assignments={assignments} />
    </div>
  );
}
