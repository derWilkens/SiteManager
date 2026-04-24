import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAssignmentStore } from './useAssignmentStore';
import { supabase } from '../lib/supabase';

// Mock Supabase
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      single: vi.fn().mockReturnThis(),
    })),
  },
}));

describe('useAssignmentStore', () => {
  beforeEach(() => {
    // Reset store state
    useAssignmentStore.setState({ assignments: [], loading: false });
    vi.clearAllMocks();
  });

  it('should fetch assignments for a project', async () => {
    const mockData = [
      { id: '1', name: 'Area 1', project_id: 'p1' },
      { id: '2', name: 'Area 2', project_id: 'p1' }
    ];

    (supabase.from as any).mockImplementation(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockResolvedValue({ data: mockData, error: null }),
    }));

    await useAssignmentStore.getState().fetchAssignments('p1');

    expect(useAssignmentStore.getState().assignments).toHaveLength(2);
    expect(useAssignmentStore.getState().assignments).toEqual(mockData);
  });

  it('should add a new assignment', async () => {
    const newAssignment = {
      project_id: 'p1',
      name: 'New Area',
      responsible: 'Test Corp',
      geometry: { type: 'Polygon', coordinates: [] },
      start_date: '2026-01-01',
      end_date: '2026-01-07'
    };

    const savedAssignment = { ...newAssignment, id: '3' };

    (supabase.from as any).mockImplementation(() => ({
      insert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: savedAssignment, error: null }),
    }));

    const result = await useAssignmentStore.getState().addAssignment(newAssignment);

    expect(result.data).toEqual(savedAssignment);
    expect(useAssignmentStore.getState().assignments).toContainEqual(savedAssignment);
  });

  it('should delete an assignment', async () => {
    useAssignmentStore.setState({ assignments: [{ id: '1', name: 'Area 1' } as any] });

    (supabase.from as any).mockImplementation(() => ({
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockResolvedValue({ error: null }),
    }));

    await useAssignmentStore.getState().deleteAssignment('1');

    expect(useAssignmentStore.getState().assignments).toHaveLength(0);
  });
});
