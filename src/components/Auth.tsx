import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { KeyRound, Mail, AlertCircle, Loader2 } from 'lucide-react';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('HANDLE_AUTH_CALLED');
    setLoading(true);
    setError(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        // Optional: Zeige Hinweis an, dass E-Mail bestätigt werden muss, falls aktiviert in Supabase
        setError('Registrierung erfolgreich. Bitte loggen Sie sich ein.');
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      setError(error.message || 'Ein Fehler ist aufgetreten');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-[var(--color-surface-container-lowest)] rounded-lg shadow-sm border border-[var(--color-outline-variant)]/30 max-w-md w-full relative overflow-hidden">
      {/* Decorative top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dim)]" />
      
      <div className="mb-8">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-on-surface)]">
          {isSignUp ? 'Konto erstellen' : 'Anmelden'}
        </h2>
        <p className="text-[var(--color-on-surface-variant)] text-sm mt-1">
          {isSignUp 
            ? 'Registrieren Sie sich für den SiteManager.' 
            : 'Bitte melden Sie sich an, um auf Ihre Projekte zuzugreifen.'}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-3 bg-[var(--color-error-container)] text-[var(--color-on-error-container)] text-sm rounded flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleAuth} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
            E-Mail Adresse
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--color-outline)]">
              <Mail className="h-4 w-4" />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-colors text-sm"
              placeholder="name@firma.de"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
            Passwort
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--color-outline)]">
              <KeyRound className="h-4 w-4" />
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-3 py-2 bg-[var(--color-surface-container-low)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-colors text-sm"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleAuth}
          disabled={loading}
          className="w-full mt-6 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dim)] text-[var(--color-on-primary)] font-medium py-2.5 px-4 rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            isSignUp ? 'Registrieren' : 'Mit Supabase Anmelden'
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setError(null);
          }}
          className="text-sm text-[var(--color-primary)] hover:underline"
        >
          {isSignUp 
            ? 'Bereits ein Konto? Hier anmelden' 
            : 'Noch kein Konto? Hier registrieren'}
        </button>
      </div>
    </div>
  );
}
