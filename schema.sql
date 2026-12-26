CREATE TABLE IF NOT EXISTS leagues (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  season TEXT
);

CREATE TABLE IF NOT EXISTS teams (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE RESTRICT,
  UNIQUE (league_id, name)
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE RESTRICT,
  round INTEGER NOT NULL,
  date TIMESTAMPTZ,
  time TEXT,
  home_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  away_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  home_score INTEGER,
  away_score INTEGER,
  UNIQUE (league_id, round, home_id, away_id)
);

CREATE INDEX IF NOT EXISTS matches_league_round_idx ON matches (league_id, round);
