import { create } from 'zustand';

interface TimelineState {
  currentDate: Date;
  setCurrentDate: (date: Date) => void;
}

export const useTimelineStore = create<TimelineState>((set) => ({
  currentDate: new Date(),
  setCurrentDate: (date) => set({ currentDate: date }),
}));
