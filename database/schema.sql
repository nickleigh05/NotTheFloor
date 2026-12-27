-- Runs every time the server starts, so every statement must be safe to repeat.

CREATE TABLE IF NOT EXISTS players (
    id            TEXT PRIMARY KEY,
    token_hash    TEXT NOT NULL UNIQUE,     -- the browser keeps the real token
    name          TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    duels_won     INTEGER NOT NULL DEFAULT 0,
    duels_lost    INTEGER NOT NULL DEFAULT 0,
    games_played  INTEGER NOT NULL DEFAULT 0,
    games_won     INTEGER NOT NULL DEFAULT 0
);

-- Which questions somebody has already been shown, so the next game can use other ones
CREATE TABLE IF NOT EXISTS seen_questions (
    player_id     TEXT NOT NULL REFERENCES players(id),
    question_key  TEXT NOT NULL,
    seen_at       INTEGER NOT NULL,                 -- milliseconds since 1970
    PRIMARY KEY (player_id, question_key)
) WITHOUT ROWID;

-- How good the bots are against somebody. Up after a win, down after a loss, so it ends up at 50/50
CREATE TABLE IF NOT EXISTS bot_levels (
    player_id     TEXT PRIMARY KEY REFERENCES players(id),
    level         INTEGER NOT NULL                  -- -5 = slow bots, 0 = where everybody starts, 5 = fast bots
);

-- The same, only for the super easy categories
CREATE TABLE IF NOT EXISTS easy_bot_levels (
    player_id     TEXT PRIMARY KEY REFERENCES players(id),
    level         INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS games (
    id            INTEGER PRIMARY KEY,
    size          INTEGER NOT NULL,
    winner_name   TEXT NOT NULL,
    winner_id     TEXT REFERENCES players(id),      -- NULL when a bot won
    finished_at   TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS games_of_winner ON games (winner_id);        -- or forgetting a player reads all games

-- The Daily Floor: one row for everybody who played it that day
CREATE TABLE IF NOT EXISTS daily_results (
    day           TEXT NOT NULL,                    -- 2026-12-26, in New York
    player_id     TEXT NOT NULL REFERENCES players(id),
    squares       TEXT NOT NULL,                    -- 110111011, 1 = won
    won           INTEGER NOT NULL,                 -- how many of those are 1
    ms            INTEGER NOT NULL,                 -- time used
    PRIMARY KEY (day, player_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS daily_results_of_player ON daily_results (player_id, day);

-- Things the server makes up once and has to remember
CREATE TABLE IF NOT EXISTS secrets (
    name          TEXT PRIMARY KEY,
    value         TEXT NOT NULL
) WITHOUT ROWID;
