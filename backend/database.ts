// Saves players and results in a SQLite file. SQLite is built into Node, nothing to install.

import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { LeaderboardRow } from "../shared/protocol.ts";

const highestBotLevel = 5;      // and -5 is the lowest

const folder = join(import.meta.dirname, "..", "database");
const db = new DatabaseSync(process.env.DATABASE_FILE ?? join(folder, "game.db"));
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA max_page_count = 262144");      // 1 GB at most, so nobody can fill the disk
db.exec("CREATE TABLE IF NOT EXISTS traffic (day TEXT PRIMARY KEY, bytes INTEGER NOT NULL)");       // see limits.ts
// Don't wait for the disk after every save, with full rooms that froze the whole server for seconds.
// Only a power cut can lose the last few saves, the file itself stays fine.
db.exec("PRAGMA synchronous = NORMAL");
db.exec(readFileSync(join(folder, "schema.sql"), "utf8"));

// Prepared once, used for as long as the server runs
const findPlayer = db.prepare("SELECT id FROM players WHERE token_hash = ?");
const renamePlayer = db.prepare("UPDATE players SET name = ? WHERE id = ?");
const addPlayer = db.prepare("INSERT INTO players (id, token_hash, name) VALUES (?, ?, ?)");
const addDuelWon = db.prepare("UPDATE players SET duels_won = duels_won + 1 WHERE id = ?");
const addDuelLost = db.prepare("UPDATE players SET duels_lost = duels_lost + 1 WHERE id = ?");
const addGame = db.prepare("INSERT INTO games (size, winner_name, winner_id) VALUES (?, ?, ?)");
const addGamePlayed = db.prepare("UPDATE players SET games_played = games_played + 1 WHERE id = ?");
const addGameWon = db.prepare("UPDATE players SET games_won = games_won + 1 WHERE id = ?");
const markSeen = db.prepare("INSERT OR REPLACE INTO seen_questions (player_id, question_key, seen_at) VALUES (?, ?, ?)");
const listSeen = db.prepare("SELECT question_key, seen_at FROM seen_questions WHERE player_id = ?");
const readTraffic = db.prepare("SELECT bytes FROM traffic WHERE day = ?");
const writeTraffic = db.prepare("INSERT OR REPLACE INTO traffic (day, bytes) VALUES (?, ?)");
const bestPlayers = db.prepare(`
    SELECT name, games_won AS gamesWon, games_played AS gamesPlayed, duels_won AS duelsWon, duels_lost AS duelsLost
    FROM players WHERE games_played > 0
    ORDER BY games_won DESC, duels_won DESC LIMIT 20
`);

// The super easy categories have their own level, so they don't change the bots in the other ones
const normalLevel = prepareLevel("bot_levels");
const easyLevel = prepareLevel("easy_bot_levels");

function prepareLevel(table: "bot_levels" | "easy_bot_levels") {
    return {
        read: db.prepare("SELECT level FROM " + table + " WHERE player_id = ?"),
        write: db.prepare("INSERT OR REPLACE INTO " + table + " (player_id, level) VALUES (?, ?)"),
    };
}

// Either everything in `work` is saved, or nothing
function inTransaction(work: () => void): void {
    db.exec("BEGIN");
    try {
        work();
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

type SavedPlayer = { id: string; token: string; name: string };

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

// How many bytes the server sent on a day like "2026-12-25"
export function loadTraffic(day: string): number {
    const row = readTraffic.get(day);
    return row ? row.bytes as number : 0;
}

export function saveTraffic(day: string, bytes: number): void {
    writeTraffic.run(day, bytes);
}

// A known token gives the same player back. Anything else makes a new player, or null when that is not allowed.
export function findOrCreatePlayer(token: string | undefined, name: string, mayCreate: boolean): SavedPlayer | null {
    if (token) {
        const row = findPlayer.get(hashToken(token));
        if (row) {
            const id = row.id as string;
            renamePlayer.run(name, id);
            return { id: id, token: token, name: name };
        }
    }

    if (!mayCreate) return null;
    const id = randomUUID();
    const newToken = randomBytes(24).toString("hex");
    addPlayer.run(id, hashToken(newToken), name);
    return { id: id, token: newToken, name: name };
}

// Bots are not in the players table, so for them these updates simply match nothing
export function saveDuel(winnerId: string, loserId: string): void {
    inTransaction(() => {
        addDuelWon.run(winnerId);
        addDuelLost.run(loserId);
    });
}

export function saveGame(size: number, playerIds: string[], winnerId: string, winnerName: string, winnerIsBot: boolean): void {
    inTransaction(() => {
        addGame.run(size, winnerName, winnerIsBot ? null : winnerId);
        for (const id of playerIds) addGamePlayed.run(id);
        addGameWon.run(winnerId);
    });
}

export function saveSeen(playerIds: string[], questionKey: string): void {
    inTransaction(() => {
        for (const id of playerIds) markSeen.run(id, questionKey, Date.now());
    });
}

// Question key -> when one of these players last saw it. Questions nobody saw are not in here.
export function getSeen(playerIds: string[]): Map<string, number> {
    const seen = new Map<string, number>();
    for (const id of playerIds) {
        for (const row of listSeen.all(id)) {
            const key = row.question_key as string;
            seen.set(key, Math.max(seen.get(key) ?? 0, row.seen_at as number));
        }
    }
    return seen;
}

// 0 for somebody who never played a bot
export function getBotLevel(playerId: string, easy: boolean): number {
    const row = (easy ? easyLevel : normalLevel).read.get(playerId);
    return row ? row.level as number : 0;
}

export function changeBotLevel(playerId: string, easy: boolean, change: number): void {
    const level = Math.max(-highestBotLevel, Math.min(highestBotLevel, getBotLevel(playerId, easy) + change));
    (easy ? easyLevel : normalLevel).write.run(playerId, level);
}

// Looking through all players takes a while when there are many, and every game has to wait for it
const leaderboardMs = 10000;
let leaderboard: LeaderboardRow[] = [];
let leaderboardUntil = 0;

export function getLeaderboard(): LeaderboardRow[] {
    if (performance.now() >= leaderboardUntil) {
        leaderboard = bestPlayers.all() as LeaderboardRow[];
        leaderboardUntil = performance.now() + leaderboardMs;
    }
    return leaderboard;
}

// People who typed a name a week ago and never did anything. If one comes back they are simply new again.
// Not all at once, everybody's game waits for this
const deleteUnused = db.prepare(`
    DELETE FROM players WHERE id IN (
        SELECT id FROM players
        WHERE created_at < datetime('now', '-7 days') AND duels_won = 0 AND duels_lost = 0 AND games_played = 0
            AND NOT EXISTS (SELECT 1 FROM seen_questions WHERE player_id = players.id)
            AND NOT EXISTS (SELECT 1 FROM daily_results WHERE player_id = players.id)
        LIMIT 2000
    )
`);

export function forgetUnusedPlayers(): void {
    deleteUnused.run();
}


// ======================================= the Daily Floor =======================================

const addDaily = db.prepare("INSERT OR IGNORE INTO daily_results (day, player_id, squares, won, ms) VALUES (?, ?, ?, ?, ?)");
const findDaily = db.prepare("SELECT squares, ms FROM daily_results WHERE day = ? AND player_id = ?");
const listDailyDays = db.prepare("SELECT day FROM daily_results WHERE player_id = ? ORDER BY day DESC LIMIT 1000");
const compareDaily = db.prepare(`
    SELECT count(*) AS players, total(won < ?1 OR (won = ?1 AND ms > ?2)) AS worse FROM daily_results WHERE day = ?3
`);

export function saveDaily(day: string, playerId: string, squares: string, ms: number): void {
    addDaily.run(day, playerId, squares, squares.split("1").length - 1, ms);
}

export function getDaily(day: string, playerId: string): { squares: string; ms: number } | null {
    const row = findDaily.get(day, playerId);
    return row ? { squares: row.squares as string, ms: row.ms as number } : null;
}

// The days somebody played, the newest first
export function getDailyDays(playerId: string): string[] {
    return listDailyDays.all(playerId).map((row) => row.day as string);
}

// How many people played that day, and how many of them did worse than this
export function rankDaily(day: string, won: number, ms: number): { players: number; worse: number } {
    const row = compareDaily.get(won, ms, day)!;
    return { players: row.players as number, worse: row.worse as number };
}

// Decides which questions the Daily Floor gets. Anybody can read our code, so without this they could work out tomorrow's.
// Made the first time the server starts, never send it to a browser
export function getDailySecret(): string {
    db.prepare("INSERT OR IGNORE INTO secrets (name, value) VALUES ('daily', ?)").run(randomBytes(32).toString("hex"));
    return db.prepare("SELECT value FROM secrets WHERE name = 'daily'").get()!.value as string;
}
