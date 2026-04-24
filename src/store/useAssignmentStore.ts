import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export interface SpatialAssignment {
  id: string;
  project_id: string;
  name: string;
  responsible: string;
  geometry: any;
  start_date: string;
  end_date: string;
  notes?: string;
  color?: string;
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
      .from('spatial_assignments')
      .select('*')
      .eq('project_id', projectId);
    
    if (!error) {
      set({ assignments: data || [] });
    }
    set({ loading: false });
  },

  addAssignment: async (assignment) => {
    const { data, error } = await supabase
      .from('spatial_assignments')
      .insert(assignment)
      .select()
      .single();
    
    if (!error && data) {
      set((state) => ({ assignments: [...state.assignments, data] }));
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
