import React, { useState } from 'react';
import { Calendar, User, FileText, AlertTriangle, Check, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  onSubmit: (data: any) => Promise<{ success: boolean, message?: string }>;
  onCancel: () => void;
  initialGeometry: any;
}

export default function AssignmentForm({ onSubmit, onCancel, initialGeometry }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    responsible: '',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await onSubmit({
      ...formData,
      geometry: initialGeometry
    });

    if (result.success) {
      // Form closes automatically via parent
    } else {
      setError(result.message || 'Fehler beim Speichern');
      setLoading(false);
    }
  };

  return (
    <div className="absolute top-4 right-4 w-96 glass-panel border border-[var(--color-outline-variant)]/30 rounded-lg shadow-xl z-[2000] overflow-hidden flex flex-col max-h-[calc(100%-2rem)]">
      <div className="p-4 border-b border-[var(--color-outline-variant)]/20 bg-[var(--color-surface-container-low)]/50">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]"></div>
          Fläche zuweisen
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        {error && (
          <div className="p-3 bg-[var(--color-error-container)] text-[var(--color-on-error-container)] text-sm rounded flex items-start gap-2 animate-in fade-in slide-in-from-top-1">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
            Bezeichnung der Fläche
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
            placeholder="z.B. Baugrube West"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
            Verantwortlicher / Firma
          </label>
          <div className="relative">
            <User className="absolute left-3 top-2.5 w-4 h-4 text-[var(--color-outline)]" />
            <input
              type="text"
              required
              value={formData.responsible}
              onChange={e => setFormData({ ...formData, responsible: e.target.value })}
              className="w-full pl-10 pr-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              placeholder="Firma / Person"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
              Startdatum
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-[var(--color-outline)]" />
              <input
                type="date"
                required
                value={formData.start_date}
                onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full pl-10 pr-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
              Enddatum
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-[var(--color-outline)]" />
              <input
                type="date"
                required
                value={formData.end_date}
                onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full pl-10 pr-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
            Anmerkungen (optional)
          </label>
          <textarea
            value={formData.notes}
            onChange={e => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm h-20 resize-none"
            placeholder="Zusätzliche Informationen..."
          />
        </div>

        <div className="pt-4 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2 px-4 rounded text-sm font-medium border border-[var(--color-outline-variant)] text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors disabled:opacity-50"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-2 px-4 rounded text-sm font-medium bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-dim)] text-[var(--color-on-primary)] hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Speichern</>}
          </button>
        </div>
      </form>
    </div>
  );
}
