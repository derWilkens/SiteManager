import { create } from 'zustand';

interface TimelineState {
  currentDate: Date;
  showAll: boolean;
  setCurrentDate: (date: Date) => void;
  setShowAll: (showAll: boolean) => void;
}

export const useTimelineStore = create<TimelineState>((set) => ({
  currentDate: new Date(),
  showAll: false,
  setCurrentDate: (date) => set({ currentDate: date }),
  setShowAll: (showAll) => set({ showAll }),
}));
