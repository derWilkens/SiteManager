import React from 'react';
import { useTimelineStore } from '../store/useTimelineStore';

export default function Timeline() {
  const { currentDate, setCurrentDate } = useTimelineStore();

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-white/90 backdrop-blur shadow-lg rounded-xl p-4 z-[1000] border border-slate-200">
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center px-2">
          <span className="text-sm font-medium text-slate-600">Site Timeline</span>
          <span className="text-lg font-bold text-blue-600">
            {currentDate.toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })}
          </span>
        </div>
        <input
          type="range"
          min={new Date().getTime()}
          max={new Date().getTime() + (1000 * 60 * 60 * 24 * 30)} // 30 days ahead
          value={currentDate.getTime()}
          onChange={(e) => setCurrentDate(new Date(parseInt(e.target.value)))}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>
    </div>
  );
}
