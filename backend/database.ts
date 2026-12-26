// Saves players and results in a SQLite file. SQLite is built into Node, nothing to install.

import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const folder = join(import.meta.dirname, "..", "database");
const db = new DatabaseSync(process.env.DATABASE_FILE ?? join(folder, "game.db"));
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA max_page_count = 262144");      // 1 GB at most, so nobody can fill the disk
db.exec("CREATE TABLE IF NOT EXISTS traffic (day TEXT PRIMARY KEY, bytes INTEGER NOT NULL)");       // see limits.ts
db.exec(readFileSync(join(folder, "schema.sql"), "utf8"));

export type SavedPlayer = { id: string; token: string; name: string };

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

// How many bytes the server sent on a day like "2026-12-25"
export function loadTraffic(day: string): number {
    const row = db.prepare("SELECT bytes FROM traffic WHERE day = ?").get(day);
    return row ? row.bytes as number : 0;
}

export function saveTraffic(day: string, bytes: number): void {
    db.prepare("INSERT OR REPLACE INTO traffic (day, bytes) VALUES (?, ?)").run(day, bytes);
}

// A known token gives the same player back. Anything else makes a new player, or null when that is not allowed.
export function findOrCreatePlayer(token: string | undefined, name: string, mayCreate: boolean): SavedPlayer | null {

    if (token) {
        const row = db.prepare("SELECT id FROM players WHERE token_hash = ?").get(hashToken(token));
        if (row) {
            const id = row.id as string;
            db.prepare("UPDATE players SET name = ? WHERE id = ?").run(name, id);
            return { id: id, token: token, name: name };
        }
    }

    if (!mayCreate) return null;
    const id = randomUUID();
    const newToken = randomBytes(24).toString("hex");
    db.prepare("INSERT INTO players (id, token_hash, name) VALUES (?, ?, ?)").run(id, hashToken(newToken), name);
    return { id: id, token: newToken, name: name };
}

// Bots are not in the players table, so for them these updates simply match nothing
export function saveDuel(winnerId: string, loserId: string): void {

    db.prepare("UPDATE players SET duels_won = duels_won + 1 WHERE id = ?").run(winnerId);
    db.prepare("UPDATE players SET duels_lost = duels_lost + 1 WHERE id = ?").run(loserId);
}

export function saveGame(size: number, playerIds: string[], winnerId: string, winnerName: string, winnerIsBot: boolean): void {

    db.prepare("INSERT INTO games (size, winner_name, winner_id) VALUES (?, ?, ?)")
        .run(size, winnerName, winnerIsBot ? null : winnerId);
    for (const id of playerIds) {
        db.prepare("UPDATE players SET games_played = games_played + 1 WHERE id = ?").run(id);
    }
    db.prepare("UPDATE players SET games_won = games_won + 1 WHERE id = ?").run(winnerId);
}

export function saveSeen(playerIds: string[], questionKey: string): void {

    for (const id of playerIds) {
        db.prepare("INSERT OR REPLACE INTO seen_questions (player_id, question_key, seen_at) VALUES (?, ?, ?)")
            .run(id, questionKey, Date.now());
    }
}

// Question key -> when one of these players last saw it. Questions nobody saw are not in here.
export function getSeen(playerIds: string[]): Map<string, number> {

    const seen = new Map<string, number>();
    for (const id of playerIds) {
        const rows = db.prepare("SELECT question_key, seen_at FROM seen_questions WHERE player_id = ?").all(id);
        for (const row of rows) {
            const key = row.question_key as string;
            seen.set(key, Math.max(seen.get(key) ?? 0, row.seen_at as number));
        }
    }
    return seen;
}

// The super easy categories have their own level, so they don't change the bots in the other ones
function levelTable(easy: boolean): string {
    return easy ? "easy_bot_levels" : "bot_levels";
}

// 0 for somebody who never played a bot
export function getBotLevel(playerId: string, easy: boolean): number {

    const row = db.prepare("SELECT level FROM " + levelTable(easy) + " WHERE player_id = ?").get(playerId);
    return row ? row.level as number : 0;
}

export function changeBotLevel(playerId: string, easy: boolean, change: number): void {

    const level = Math.max(-5, Math.min(5, getBotLevel(playerId, easy) + change));
    db.prepare("INSERT OR REPLACE INTO " + levelTable(easy) + " (player_id, level) VALUES (?, ?)").run(playerId, level);
}

export function getLeaderboard(): object[] {

    return db.prepare(`
        SELECT name, games_won AS gamesWon, games_played AS gamesPlayed, duels_won AS duelsWon, duels_lost AS duelsLost
        FROM players WHERE games_played > 0
        ORDER BY games_won DESC, duels_won DESC LIMIT 20
    `).all();
}
