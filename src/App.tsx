import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { useAuthStore } from './store/useAuthStore';
import { useProjectStore } from './store/useProjectStore';
import { useUIStore } from './store/useUIStore';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { LogOut, FolderOpen } from 'lucide-react';

function App() {
  const { user, initialized } = useAuthStore();
  const { currentProject } = useProjectStore();
  const { toggleSidebar } = useUIStore();
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Only update state when something meaningful changes
      const currentState = useAuthStore.getState();
      const incomingUserId = session?.user?.id ?? null;
      const currentUserId = currentState.user?.id ?? null;

      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        // Explicit sign-out: clear user and navigate
        useAuthStore.setState({ user: null, session: null, initialized: true });
        navigate('/');
        return;
      }

      if (event === 'TOKEN_REFRESHED') {
        // Only update session token, do NOT change user or trigger navigation
        useAuthStore.setState({ session, initialized: true });
        return;
      }

      // INITIAL_SESSION, SIGNED_IN, PASSWORD_RECOVERY, etc.
      if (incomingUserId !== currentUserId || !currentState.initialized) {
        useAuthStore.setState({
          user: session?.user ?? null,
          session,
          initialized: true,
        });
      } else if (!currentState.initialized) {
        useAuthStore.setState({ initialized: true });
      }

      // Navigate only on actual sign-in, not on token refreshes
      if (session?.user && window.location.pathname === '/') {
        navigate('/dashboard');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  if (!initialized) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center">
        <div className="text-[var(--color-on-surface-variant)]">Lade...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-on-surface)] flex flex-col font-sans">
      <header className="h-16 glass-panel border-b border-[var(--color-outline-variant)] flex items-center justify-between px-6 shadow-sm z-10 relative">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-[var(--color-primary)] flex items-center justify-center text-[var(--color-on-primary)] font-bold">
            SM
          </div>
          <h1 className="text-xl font-semibold tracking-tight">SiteManager</h1>
        </div>
        
        {user && (
          <div className="flex items-center gap-3">
            {/* Project toggle in header */}
            <button
              onClick={toggleSidebar}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border border-[var(--color-outline-variant)]/60 text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container)] transition-colors"
              title="Projektauswahl"
            >
              <FolderOpen className="w-4 h-4" />
              <span className="max-w-[160px] truncate">
                {currentProject?.name ?? 'Projekt wählen'}
              </span>
            </button>

            <span className="text-sm text-[var(--color-on-surface-variant)] font-medium hidden sm:block">
              {user.email}
            </span>
            <button 
              onClick={() => supabase.auth.signOut()}
              className="p-2 text-[var(--color-on-surface-variant)] hover:text-[var(--color-error)] hover:bg-[var(--color-surface-container)] rounded transition-colors"
              title="Abmelden"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </header>
      
      <main className="flex-1 flex flex-col relative z-0">
        <Routes>
          <Route 
            path="/" 
            element={user ? <Navigate to="/dashboard" /> : <div className="p-8 flex-1 flex items-center justify-center"><Auth /></div>} 
          />
          
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard /> : <Navigate to="/" />} 
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
