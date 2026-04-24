import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { useAuthStore } from './store/useAuthStore';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { LogOut } from 'lucide-react';

function App() {
  const { user, session, initialized, setUser, setSession, setInitialized } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setInitialized(true);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        navigate('/dashboard');
      } else {
        navigate('/');
      }
    });

    return () => subscription.unsubscribe();
  }, [setSession, setUser, setInitialized, navigate]);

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
          <div className="flex items-center gap-4">
            <span className="text-sm text-[var(--color-on-surface-variant)] font-medium">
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
