# Design Specification: Map Integration & Timeline

**Date:** 2026-04-24  
**Status:** Draft  
**Topic:** SiteManager Map Integration with Real-time Collision Checking and Visual Timeline

## 1. Overview
The Map Integration is the core of the SiteManager MVP. It allows site managers to draw spatial assignments (polygons) on a map, assign them to a specific time period, and receive real-time feedback on potential collisions with existing assignments.

## 2. Requirements
- **Basemap:** OpenStreetMap (OSM) via Leaflet.js.
- **Drawing Tools:** Leaflet.draw for polygon creation and editing.
- **Time Selection:** A visual horizontal timeline (Gantt-style) at the bottom of the screen.
- **Collision Checking:** Real-time feedback using PostGIS `ST_Intersects` via Supabase RPC.
- **Real-time Sync:** Instant updates across clients via Supabase Realtime with toast notifications.

## 3. Architecture & Layout
### 3.1. Components
- `MapView.tsx`: Main map container. Initializes Leaflet and handles layers.
- `Timeline.tsx`: Floating bottom-fixed component for time range selection.
- `AssignmentForm.tsx`: Sidebar or modal for entering metadata (label, type).
- `ToastContainer.tsx`: Handles notifications for realtime events.

### 3.2. State Management
- Global `activeTimeRange`: `{ start: string, end: string }` used to filter map data and validate new drawings.
- `selectedAssignment`: The assignment currently being edited or viewed.

## 4. Workflows
### 4.1. Drawing & Collision
1. User selects a time range on the **Timeline**.
2. User selects the **Draw Polygon** tool.
3. As the user draws (on `draw:drawvertex`), a debounced (300ms) call is made to the Supabase RPC `check_collision`.
4. **Visual Feedback:**
   - If collision detected: Drawing polygon stroke turns **RED**.
   - If clear: Drawing polygon stroke is **BLUE**.
5. On `draw:created`, the `AssignmentForm` opens to finalize metadata.

### 4.2. Real-time Synchronization
1. Client subscribes to `spatial_assignments` table changes.
2. When a `INSERT` or `UPDATE` event occurs:
   - The map layer is updated.
   - A toast notification (e.g., "Assignment updated") is shown.

## 5. Database & Security
### 5.1. RPC: check_collision
```sql
CREATE OR REPLACE FUNCTION check_collision(new_geom geometry, start_t timestamp, end_t timestamp)
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM spatial_assignments
        WHERE geometry && new_geom
          AND ST_Intersects(geometry, new_geom)
          AND (start_time, end_time) OVERLAPS (start_t, end_t)
          AND status = 'approved'
    );
END;
$$ LANGUAGE plpgsql;
```

### 5.2. RLS Policies
- `SELECT`: All authenticated users can view assignments.
- `INSERT`: All authenticated users can request assignments.
- `UPDATE`: Only `approver` role or the original `user_id` can modify (restricted by business logic).

## 6. Implementation Plan (Summary)
1. Initialize Leaflet in `MapView.tsx`.
2. Implement basic drawing with `Leaflet.draw`.
3. Build the `Timeline` slider.
4. Integrate Supabase RPC for debounced collision checking.
5. Setup Realtime listeners and toast notifications.
