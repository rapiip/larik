CREATE TABLE batches(id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, created TEXT NOT NULL, mapping TEXT NOT NULL, undone INTEGER DEFAULT 0);
CREATE TABLE positions(id TEXT PRIMARY KEY, kind TEXT CHECK(kind IN ('A','K')), start TEXT NOT NULL, end TEXT, rank INTEGER NOT NULL, batch REFERENCES batches, CHECK(end IS NULL OR start<=end));
CREATE TABLE labels(pid REFERENCES positions ON DELETE CASCADE, since TEXT, alias TEXT NOT NULL, PRIMARY KEY(pid,since));
CREATE TABLE months(m TEXT PRIMARY KEY);
CREATE TABLE notes(m PRIMARY KEY REFERENCES months, body TEXT NOT NULL, saved TEXT, batch REFERENCES batches);
CREATE TABLE versions(id TEXT PRIMARY KEY,m REFERENCES months, n INTEGER NOT NULL, reason TEXT, confirmed INTEGER, saved TEXT, batch REFERENCES batches, UNIQUE(m,n));
-- n=0 adalah draf. Nomor positif terbesar adalah final aktif.
CREATE TABLE entries(vid REFERENCES versions ON DELETE CASCADE,pid REFERENCES positions,alias TEXT,amount INTEGER CHECK(amount>=0),skip TEXT,method TEXT, PRIMARY KEY(vid,pid),CHECK(amount IS NULL OR skip=''));
CREATE INDEX by_position ON entries(pid);
CREATE TABLE config(id INTEGER PRIMARY KEY CHECK(id=1), timeout INTEGER, theme TEXT);
INSERT INTO config VALUES (1,10,'light');
PRAGMA user_version=1;
