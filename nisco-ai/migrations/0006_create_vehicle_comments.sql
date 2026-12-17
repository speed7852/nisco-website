CREATE TABLE IF NOT EXISTS vehicle_comments (
  id TEXT PRIMARY KEY,
  vehicle_id INTEGER NOT NULL CHECK (vehicle_id BETWEEN 1 AND 14),
  author TEXT NOT NULL DEFAULT 'Guest',
  comment TEXT NOT NULL CHECK (length(comment) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vehicle_comments_vehicle_created
ON vehicle_comments(vehicle_id, created_at);
