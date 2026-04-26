import React, { useState, useMemo } from 'react';
import { Calendar, AlertTriangle, Check, Loader2 } from 'lucide-react';
import { getQuarterStart, getQuarterEnd, getQuarterFromDate } from '../utils/date';

interface Props {
  onSubmit: (data: any) => Promise<{ success: boolean, message?: string }>;
  onCancel: () => void;
  initialGeometry: any;
}

export default function AssignmentForm({ onSubmit, onCancel, initialGeometry }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Initialize with current quarter and next quarter
  const { year: currentYear, quarter: currentQuarter } = getQuarterFromDate(new Date());
  
  const [label, setLabel] = useState('');
  const [startYear, setStartYear] = useState(currentYear);
  const [startQuarter, setStartQuarter] = useState(currentQuarter);
  
  // Default end quarter is the same as start quarter, or you can set to startQuarter + 1
  const [endYear, setEndYear] = useState(currentYear);
  const [endQuarter, setEndQuarter] = useState(currentQuarter);

  // Derive exact dates for validation and saving
  const startTime = useMemo(() => getQuarterStart(startYear, startQuarter), [startYear, startQuarter]);
  const endTime = useMemo(() => getQuarterEnd(endYear, endQuarter), [endYear, endQuarter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation: End quarter must be on or after start quarter
    if (endTime < startTime) {
      setError('Das End-Quartal muss nach dem Start-Quartal liegen.');
      setLoading(false);
      return;
    }

    const result = await onSubmit({
      label,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      geometry: initialGeometry
    });

    if (result.success) {
      // Form closes automatically via parent
    } else {
      setError(result.message || 'Fehler beim Speichern');
      setLoading(false);
    }
  };

  const currentYearOptions = Array.from({ length: 10 }, (_, i) => currentYear - 2 + i);

  return (
    <div className="absolute top-4 right-4 w-96 glass-panel border border-[var(--color-outline-variant)]/30 rounded-lg shadow-xl z-[2000] overflow-hidden flex flex-col max-h-[calc(100%-2rem)]">
      <div className="p-4 border-b border-[var(--color-outline-variant)]/20 bg-[var(--color-surface-container-low)]/50">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--color-primary)]"></div>
          Fläche zuweisen (Quartal)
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
            value={label}
            onChange={e => setLabel(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
            placeholder="z.B. Baugrube West"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
              Start
            </label>
            <div className="flex gap-2">
              <select
                value={startQuarter}
                onChange={e => setStartQuarter(parseInt(e.target.value))}
                className="flex-1 px-2 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              >
                <option value={1}>Q1</option>
                <option value={2}>Q2</option>
                <option value={3}>Q3</option>
                <option value={4}>Q4</option>
              </select>
              <select
                value={startYear}
                onChange={e => setStartYear(parseInt(e.target.value))}
                className="w-20 px-2 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              >
                {currentYearOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)]">
              Ende
            </label>
            <div className="flex gap-2">
              <select
                value={endQuarter}
                onChange={e => setEndQuarter(parseInt(e.target.value))}
                className="flex-1 px-2 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              >
                <option value={1}>Q1</option>
                <option value={2}>Q2</option>
                <option value={3}>Q3</option>
                <option value={4}>Q4</option>
              </select>
              <select
                value={endYear}
                onChange={e => setEndYear(parseInt(e.target.value))}
                className="w-20 px-2 py-2 bg-[var(--color-surface-container-lowest)] border border-[var(--color-outline-variant)]/50 rounded focus:outline-none focus:border-[var(--color-primary)] transition-colors text-sm"
              >
                {currentYearOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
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
