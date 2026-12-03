CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sid TEXT NOT NULL,
  video TEXT NOT NULL,
  segundo INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  device TEXT NOT NULL,
  dia TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_eventos_video_segundo ON eventos(video, segundo);
CREATE INDEX IF NOT EXISTS idx_eventos_dia ON eventos(dia);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo ON eventos(tipo);
