-- Aktiviere PostGIS Erweiterung (falls noch nicht geschehen)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Tabelle für Bauprojekte
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    name TEXT NOT NULL,
    map_center_lat DOUBLE PRECISION,
    map_center_lng DOUBLE PRECISION,
    map_zoom INTEGER,
    owner_id UUID REFERENCES auth.users(id)
);

-- RLS für Projekte (Jeder eingeloggte Nutzer darf Projekte sehen, Owner darf anlegen)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jeder eingeloggte Nutzer kann Projekte sehen" ON projects FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Nutzer können Projekte anlegen" ON projects FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- 2. Tabelle für Benutzereinstellungen
CREATE TABLE IF NOT EXISTS user_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id),
    last_project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS für user_settings
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Nutzer können eigene Einstellungen sehen" ON user_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Nutzer können eigene Einstellungen ändern" ON user_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 3. Tabelle für räumliche Zuordnungen (Flächen)
CREATE TABLE IF NOT EXISTS spatial_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    label TEXT,
    type TEXT, -- 'bauwerk', 'flaeche'
    geometry GEOMETRY(Polygon, 4326),
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    status TEXT DEFAULT 'requested',
    user_id UUID REFERENCES auth.users(id)
);

-- Index für räumliche Abfragen beschleunigen
CREATE INDEX IF NOT EXISTS spatial_assignments_geometry_idx ON spatial_assignments USING GIST (geometry);

-- RLS für spatial_assignments
ALTER TABLE spatial_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jeder eingeloggte Nutzer kann Flächen sehen" ON spatial_assignments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Nutzer können Flächen anlegen" ON spatial_assignments FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Entscheider können Status ändern" ON spatial_assignments FOR UPDATE USING (auth.role() = 'authenticated'); -- Später genauer nach Rolle einschränken

-- 4. Supabase Realtime für spatial_assignments aktivieren
alter publication supabase_realtime add table spatial_assignments;

-- 5. RPC Funktion für Kollisionsprüfung
CREATE OR REPLACE FUNCTION check_collision(new_geom geometry, start_t timestamp, end_t timestamp, p_project_id uuid)
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM spatial_assignments
        WHERE project_id = p_project_id
          AND geometry && new_geom -- Räumlicher Index-Check
          AND ST_Intersects(geometry, new_geom)
          AND (start_time, end_time) OVERLAPS (start_t, end_t)
          AND status = 'approved'
    );
END;
$$ LANGUAGE plpgsql;
