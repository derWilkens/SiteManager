import React, { useEffect, useState, useCallback } from 'react';
import type { Project } from '../store/useProjectStore';
import { useAssignmentStore, type SpatialAssignment } from '../store/useAssignmentStore';
import { MapContainer, TileLayer, useMap, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import AssignmentForm from './AssignmentForm';
import { supabase } from '../lib/supabase';
import Timeline from './Timeline';
import { useTimelineStore } from '../store/useTimelineStore';
import toast, { Toaster } from 'react-hot-toast';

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

const MapUpdater = ({ center, zoom }: { center: [number, number], zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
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
  const { currentDate } = useTimelineStore();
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
      p_start: data.start_date,
      p_end: data.end_date
    });

    if (collError) {
      return { success: false, message: 'Kollisionsprüfung fehlgeschlagen: ' + collError.message };
    }

    if (collisions && collisions.length > 0) {
      const names = collisions.map((c: any) => c.name).join(', ');
      return { 
        success: false, 
        message: `Kollision erkannt mit: ${names}. Bitte Zeitraum oder Fläche anpassen.` 
      };
    }

    const { error: saveError } = await addAssignment({
      project_id: project.id,
      name: data.name,
      responsible: data.responsible,
      geometry: geometry,
      start_date: data.start_date,
      end_date: data.end_date,
      notes: data.notes,
      color: '#3b82f6'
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
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Render existing assignments filtered by timeline */}
        {assignments.filter(a => {
          const start = new Date(a.start_date);
          const end = new Date(a.end_date);
          return currentDate >= start && currentDate <= end;
        }).map(a => (
          <GeoJSON 
            key={a.id} 
            data={a.geometry} 
            style={{ color: a.color || '#3b82f6', fillOpacity: 0.3 }}
          >
            <L.Popup>
              <div className="p-2 min-w-[150px]">
                <h4 className="font-bold border-b mb-2 pb-1">{a.name}</h4>
                <div className="text-xs space-y-1">
                  <p><strong>Firma:</strong> {a.responsible}</p>
                  <p><strong>Von:</strong> {new Date(a.start_date).toLocaleDateString()}</p>
                  <p><strong>Bis:</strong> {new Date(a.end_date).toLocaleDateString()}</p>
                  {a.notes && <p className="italic mt-2">"{a.notes}"</p>}
                </div>
              </div>
            </L.Popup>
          </GeoJSON>
        ))}

        <MapUpdater center={[project.map_center_lat, project.map_center_lng]} zoom={project.map_zoom} />
        <GeomanControls onCreate={handleCreate} project={project} currentDate={currentDate} />
      </MapContainer>

      {showForm && pendingLayer && (
        <AssignmentForm 
          onSubmit={handleSubmit} 
          onCancel={handleCancel} 
          initialGeometry={pendingLayer.toGeoJSON().geometry} 
        />
      )}

      <Timeline />
    </div>
  );
}
