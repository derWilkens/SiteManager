import React, { useMemo, useEffect } from 'react';
import { useTimelineStore } from '../store/useTimelineStore';
import type { SpatialAssignment } from '../store/useAssignmentStore';
import { Eye, EyeOff, Calendar } from 'lucide-react';
import { getAllQuartersBetween, getQuarterStart, formatQuarter, getQuarterFromDate } from '../utils/date';

interface Props {
  assignments: SpatialAssignment[];
}

export default function Timeline({ assignments }: Props) {
  const { currentDate, showAll, setCurrentDate, setShowAll } = useTimelineStore();

  // Derive min/max from assignments, fallback to current quarter to +4 quarters if no data
  const { minDate, maxDate } = useMemo(() => {
    if (assignments.length === 0) {
      const now = new Date();
      return {
        minDate: now,
        maxDate: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()),
      };
    }
    const starts = assignments.map(a => new Date(a.start_time).getTime());
    const ends = assignments.map(a => new Date(a.end_time).getTime());
    return {
      minDate: new Date(Math.min(...starts)),
      maxDate: new Date(Math.max(...ends)),
    };
  }, [assignments]);

  // Compute all available quarters in the range
  const quarters = useMemo(() => {
    return getAllQuartersBetween(minDate, maxDate);
  }, [minDate, maxDate]);

  // Find the index of the quarter that matches currentDate
  const currentIndex = useMemo(() => {
    const curQ = getQuarterFromDate(currentDate);
    const idx = quarters.findIndex(q => q.year === curQ.year && q.quarter === curQ.quarter);
    // If exact quarter not in range, clamp to closest
    if (idx === -1) {
      if (currentDate < minDate) return 0;
      if (currentDate > maxDate) return quarters.length - 1;
      return 0; // fallback
    }
    return idx;
  }, [currentDate, quarters, minDate, maxDate]);

  // Ensure currentDate is snapped to a valid quarter if it's out of sync
  // (e.g., when assignments load and the range shrinks)
  useEffect(() => {
    const curQ = getQuarterFromDate(currentDate);
    const idx = quarters.findIndex(q => q.year === curQ.year && q.quarter === curQ.quarter);
    if (idx === -1 && quarters.length > 0) {
      let snapIdx = 0;
      if (currentDate > maxDate) snapIdx = quarters.length - 1;
      setCurrentDate(getQuarterStart(quarters[snapIdx].year, quarters[snapIdx].quarter));
    }
  }, [quarters, currentDate, maxDate, setCurrentDate]);

  const progress = quarters.length > 1
    ? Math.round((currentIndex / (quarters.length - 1)) * 100)
    : 0;

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value);
    const q = quarters[idx];
    if (q) {
      setCurrentDate(getQuarterStart(q.year, q.quarter));
    }
  };

  const minQuarterStr = quarters.length > 0 ? formatQuarter(quarters[0].year, quarters[0].quarter) : '';
  const maxQuarterStr = quarters.length > 0 ? formatQuarter(quarters[quarters.length - 1].year, quarters[quarters.length - 1].quarter) : '';
  const currentQuarterStr = quarters[currentIndex] ? formatQuarter(quarters[currentIndex].year, quarters[currentIndex].quarter) : '';

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[1000]">
      <div className="bg-white/95 backdrop-blur-md shadow-xl rounded-2xl border border-slate-200/80 p-4">
        <div className="flex items-center gap-4">
          {/* Toggle: Alle anzeigen */}
          <button
            onClick={() => setShowAll(!showAll)}
            title={showAll ? 'Nur aktive anzeigen' : 'Alle Flächen anzeigen'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 border ${
              showAll
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-500 border-slate-300 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {showAll ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            Alle
          </button>

          {/* Slider */}
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-medium">
                {minQuarterStr}
              </span>
              <div className="flex items-center gap-1.5 text-blue-600">
                <Calendar className="w-3.5 h-3.5" />
                <span className="text-sm font-bold">
                  {currentQuarterStr}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                {maxQuarterStr}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={quarters.length > 0 ? quarters.length - 1 : 0}
              value={currentIndex}
              disabled={showAll || quarters.length <= 1}
              onChange={handleSliderChange}
              className={`w-full h-2 rounded-lg appearance-none cursor-pointer transition-opacity ${
                showAll || quarters.length <= 1
                  ? 'opacity-30 cursor-not-allowed'
                  : 'accent-blue-600'
              }`}
              style={{
                background: showAll || quarters.length <= 1
                  ? '#cbd5e1'
                  : `linear-gradient(to right, #2563eb ${progress}%, #e2e8f0 ${progress}%)`
              }}
            />
          </div>
        </div>

        {/* Active count indicator */}
        {!showAll && assignments.length > 0 && (
          <div className="mt-2 flex justify-center">
            <span className="text-xs text-slate-400">
              {assignments.filter(a => {
                const s = new Date(a.start_time); s.setHours(0,0,0,0);
                const e = new Date(a.end_time); e.setHours(23,59,59,999);
                const c = new Date(currentDate); c.setHours(0,0,0,0);
                return c >= s && c <= e;
              }).length} von {assignments.length} Flächen im {currentQuarterStr} aktiv
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
