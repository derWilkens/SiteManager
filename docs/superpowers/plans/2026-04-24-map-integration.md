# Map Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a real-time spatial assignment management tool with a visual timeline and collision detection.

**Architecture:** A centralized Zustand store manages the timeline state. The `MapView` component uses Leaflet and Geoman for drawing, with debounced RPC calls to Supabase for real-time collision detection. Supabase Realtime provides cross-client synchronization.

**Tech Stack:** React, Leaflet, Geoman, Zustand, Supabase, PostGIS, react-hot-toast.

---

### Task 1: Setup Timeline State & Store

**Files:**
- Create: `src/store/useTimelineStore.ts`

- [ ] **Step 1: Create the store**
```typescript
import { create } from 'zustand';

interface TimelineState {
  currentDate: Date;
  setCurrentDate: (date: Date) => void;
}

export const useTimelineStore = create<TimelineState>((set) => ({
  currentDate: new Date(),
  setCurrentDate: (date) => set({ currentDate: date }),
}));
```

- [ ] **Step 2: Commit**
```bash
git add src/store/useTimelineStore.ts
git commit -m "feat: add timeline store"
```

### Task 2: Implement Timeline UI Component

**Files:**
- Create: `src/components/Timeline.tsx`

- [ ] **Step 1: Create the component**
```tsx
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
```

- [ ] **Step 2: Commit**
```bash
git add src/components/Timeline.tsx
git commit -m "feat: add timeline ui component"
```

### Task 3: Integrate Timeline & Filtering into MapView

**Files:**
- Modify: `src/components/MapView.tsx`

- [ ] **Step 1: Filter assignments by current date**
```tsx
// Inside MapView component
const { currentDate } = useTimelineStore();

const visibleAssignments = assignments.filter(a => {
  const start = new Date(a.start_date);
  const end = new Date(a.end_date);
  return currentDate >= start && currentDate <= end;
});

// Use visibleAssignments instead of assignments for rendering
```

- [ ] **Step 2: Add Timeline to return statement**
```tsx
return (
  <div className="relative w-full h-full">
    {/* MapContainer code... */}
    <Timeline />
  </div>
);
```

- [ ] **Step 3: Commit**
```bash
git add src/components/MapView.tsx
git commit -m "feat: integrate timeline filtering into MapView"
```

### Task 4: Real-time Collision Detection during Drawing

**Files:**
- Modify: `src/components/MapView.tsx`

- [ ] **Step 1: Implement debounced collision check**
```tsx
const checkCollisionRealtime = useCallback(async (layer: any) => {
  const geom = layer.toGeoJSON().geometry;
  const { data: hasCollision } = await supabase.rpc('check_collision', {
    new_geom: geom,
    start_t: currentDate.toISOString(),
    end_t: currentDate.toISOString(), // For realtime we check the current instant
    p_project_id: project.id
  });

  if (hasCollision) {
    layer.setStyle({ color: '#ef4444', fillColor: '#ef4444' });
  } else {
    layer.setStyle({ color: '#3b82f6', fillColor: '#3b82f6' });
  }
}, [currentDate, project.id]);
```

- [ ] **Step 2: Listen for Geoman events**
```tsx
// Inside GeomanControls
map.on('pm:create', (e) => {
  checkCollisionRealtime(e.layer);
});
map.on('pm:vertexadded', (e) => {
  checkCollisionRealtime(e.layer);
});
```

- [ ] **Step 3: Commit**
```bash
git add src/components/MapView.tsx
git commit -m "feat: implement real-time collision detection"
```

### Task 5: Real-time Sync & Notifications

**Files:**
- Modify: `src/App.tsx` or `src/components/MapView.tsx`
- Install: `npm install react-hot-toast`

- [ ] **Step 1: Setup Realtime subscription**
```tsx
useEffect(() => {
  const channel = supabase
    .channel('spatial_assignments_changes')
    .on('postgres_changes', { event: '*', table: 'spatial_assignments' }, (payload) => {
      fetchAssignments(project.id);
      toast.success('Assignment updated on site');
    })
    .subscribe();

  return () => { channel.unsubscribe(); };
}, [project.id]);
```

- [ ] **Step 2: Commit**
```bash
git add src/components/MapView.tsx
git commit -m "feat: add realtime sync and toast notifications"
```
