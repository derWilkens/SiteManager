-- Enable PostGIS if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- Function: check_collision
-- Checks if a given geometry overlaps with any existing spatial assignments
-- in a project within a given time range.
CREATE OR REPLACE FUNCTION public.check_collision(
  p_project_id UUID,
  p_geom       JSONB,
  p_start      TIMESTAMPTZ,
  p_end        TIMESTAMPTZ
)
RETURNS TABLE (
  id         UUID,
  label      TEXT,
  start_time TIMESTAMPTZ,
  end_time   TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sa.id,
    sa.label,
    sa.start_time,
    sa.end_time
  FROM spatial_assignments sa
  WHERE
    sa.project_id = p_project_id
    -- Geometry overlap check
    AND ST_Intersects(
      sa.geometry,
      ST_SetSRID(ST_GeomFromGeoJSON(p_geom::text), 4326)
    )
    -- Time range overlap (not merely touching)
    AND sa.start_time < p_end
    AND sa.end_time   > p_start;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.check_collision(UUID, JSONB, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
