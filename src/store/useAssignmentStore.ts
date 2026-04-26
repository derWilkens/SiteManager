import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export interface SpatialAssignment {
  id: string;
  project_id: string;
  label: string;
  type?: string;
  geometry: any;
  start_time: string;
  end_time: string;
  status?: string;
  user_id?: string;
}

interface AssignmentState {
  assignments: SpatialAssignment[];
  loading: boolean;
  fetchAssignments: (projectId: string) => Promise<void>;
  addAssignment: (assignment: Omit<SpatialAssignment, 'id'>) => Promise<{ data: any, error: any }>;
  deleteAssignment: (id: string) => Promise<void>;
}

export const useAssignmentStore = create<AssignmentState>((set) => ({
  assignments: [],
  loading: false,
  
  fetchAssignments: async (projectId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .rpc('get_project_assignments', { p_project_id: projectId });
    
    if (!error) {
      set({ assignments: data || [] });
    } else {
      // Fallback: fetch without geometry conversion if RPC not available
      const { data: fallback } = await supabase
        .from('spatial_assignments')
        .select('id, project_id, label, type, start_time, end_time, status, user_id')
        .eq('project_id', projectId);
      if (fallback) set({ assignments: fallback });
    }
    set({ loading: false });
  },

  addAssignment: async (assignment) => {
    const originalGeometry = assignment.geometry; // preserve GeoJSON before insert
    const { data, error } = await supabase
      .from('spatial_assignments')
      .insert(assignment)
      .select('id, project_id, label, type, start_time, end_time, status, user_id')
      .single();
    
    if (!error && data) {
      // Use original GeoJSON geometry - DB returns WKB hex which Leaflet can't render
      set((state) => ({ assignments: [...state.assignments, { ...data, geometry: originalGeometry }] }));
    }
    return { data, error };
  },

  deleteAssignment: async (id) => {
    const { error } = await supabase
      .from('spatial_assignments')
      .delete()
      .eq('id', id);
    
    if (!error) {
      set((state) => ({ assignments: state.assignments.filter(a => a.id !== id) }));
    }
  }
}));
