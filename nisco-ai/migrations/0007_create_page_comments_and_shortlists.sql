-- Comments and shortlists for standalone shortlist pages (for example the
-- Claude version at /endeavour-tamil-nadu). Items are keyed by a stable
-- listing id, so cars can be added, removed or reordered without moving
-- comments. The vehicle_comments table is unchanged.
CREATE TABLE IF NOT EXISTS page_comments (
  id TEXT PRIMARY KEY,
  page TEXT NOT NULL CHECK (length(page) BETWEEN 1 AND 40),
  item TEXT NOT NULL CHECK (length(item) BETWEEN 2 AND 40),
  author TEXT NOT NULL DEFAULT 'Guest',
  comment TEXT NOT NULL CHECK (length(comment) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_page_comments_page_created
ON page_comments(page, created_at);

CREATE TABLE IF NOT EXISTS page_shortlists (
  page TEXT NOT NULL CHECK (length(page) BETWEEN 1 AND 40),
  item TEXT NOT NULL CHECK (length(item) BETWEEN 2 AND 40),
  device TEXT NOT NULL CHECK (length(device) = 36),
  name TEXT NOT NULL DEFAULT 'Guest',
  created_at TEXT NOT NULL,
  PRIMARY KEY (page, item, device)
);
