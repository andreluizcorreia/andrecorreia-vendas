-- openbot-020: colunas de visita (cidade/país aproximados da Cloudflare, origem, página) + fila anti-spam + meta.
ALTER TABLE eventos ADD COLUMN cidade TEXT;
ALTER TABLE eventos ADD COLUMN pais TEXT;
ALTER TABLE eventos ADD COLUMN origem TEXT;
ALTER TABLE eventos ADD COLUMN pagina TEXT;
CREATE TABLE IF NOT EXISTS fila (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, texto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
