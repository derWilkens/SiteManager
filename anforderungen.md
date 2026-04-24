Anforderungsbeschreibung: SiteManager MVP (Supabase Edition)
Version: 2.0 (Optimiert für Supabase & KI-Agenten)
Status: Draft
Technischer Stack: React (Frontend), Leaflet.js (Karten-Engine), Supabase (Backend, Auth, Realtime, Datenbank), PostGIS (Räumliche Logik)
1. Projektziel
Entwicklung einer webbasierten 2D-Anwendung zur Verwaltung von Flächenverantwortlichkeiten und physischen Objekten auf Baustellen. Durch die Nutzung von Supabase und PostGIS wird eine hocheffiziente, echtzeitfähige Kollisionsprüfung realisiert.
2. Architektur & Infrastruktur (Supabase)
Datenbank: PostgreSQL mit aktivierter postgis Extension.
Authentifizierung: Supabase Auth für Nutzerregistrierung und Login.
Sicherheit: Row Level Security (RLS) zur Trennung von Rollen (Admin, Projektleiter, Entscheider).
Realtime: Aktivierung von Realtime-Listen für die Tabelle spatial_assignments, damit Statusänderungen sofort auf der Karte sichtbar werden.
3. Kern-Funktionen
3.1 Karten-Integration & Geodaten
Basiskarte: OpenStreetMap via Leaflet.js.
Flächen-Editor: Integration von Leaflet.draw zum Zeichnen von Polygonen.
Datenfluss: Geometrien werden als GeoJSON von Leaflet erzeugt und direkt in die PostGIS-Spalte gespeichert.
3.2 Intelligente Kollisionsprüfung
Die Prüfung erfolgt direkt in der Datenbank via SQL-Funktion (RPC), um die Logik vom Frontend zu entkoppeln:
-- Logik-Beispiel für den Agenten
CREATE OR REPLACE FUNCTION check_collision(new_geom geometry, start_t timestamp, end_t timestamp)
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM spatial_assignments
        WHERE geometry && new_geom -- Räumlicher Index-Check
          AND ST_Intersects(geometry, new_geom)
          AND (start_time, end_time) OVERLAPS (start_t, end_t)
          AND status = 'approved'
    );
END;
$$ LANGUAGE plpgsql;


4. User Stories & Workflows
Rolle
Workflow im System
 
Projektleiter
Zeichnet Fläche -> Wählt Zeitraum -> System ruft check_collision auf -> Zeigt Warnung bei Überlappung -> Speichert mit Status 'requested'.
Entscheider
Sieht Liste der 'requested' Einträge -> Öffnet Karte -> Bestätigt (Status 'approved') oder lehnt ab.

5. UI-Komponenten
Timeline-Slider: Filtert die Supabase-Query basierend auf dem gewählten Datum (WHERE start_time <= selected_date AND end_time >= selected_date).
Visualisierung: Dynamische Einfärbung der Leaflet-Polygone basierend auf dem status Feld der Datenbank.
6. Datenbank-Schema
CREATE TABLE spatial_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    label TEXT,
    type TEXT, -- 'bauwerk', 'flaeche'
    geometry GEOMETRY(Polygon, 4326),
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    status TEXT DEFAULT 'requested',
    user_id UUID REFERENCES auth.users(id)
);


