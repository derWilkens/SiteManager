import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './useAuthStore';
import type { User, Session } from '@supabase/supabase-js';

describe('useAuthStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    const { setUser, setSession, setInitialized } = useAuthStore.getState();
    setUser(null);
    setSession(null);
    setInitialized(false);
  });

  it('should initialize with null user and session', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.session).toBeNull();
    expect(state.initialized).toBe(false);
  });

  it('should update user and session', () => {
    const mockUser = { id: '123', email: 'test@example.com' } as User;
    const mockSession = { user: mockUser, access_token: 'abc' } as Session;
    
    const { setUser, setSession, setInitialized } = useAuthStore.getState();
    
    setUser(mockUser);
    setSession(mockSession);
    setInitialized(true);
    
    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.session).toEqual(mockSession);
    expect(state.initialized).toBe(true);
  });
});
