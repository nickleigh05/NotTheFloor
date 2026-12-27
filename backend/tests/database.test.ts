// What stays in the database, and what is thrown away.

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const folder = mkdtempSync(join(tmpdir(), "notthefloor-"));
process.env.DATABASE_FILE = join(folder, "test.db");        // before the next line, that one opens it
const { findOrCreatePlayer, forgetUnusedPlayers, getLeaderboard, saveDaily, saveDuel, saveGame, saveSeen } = await import("../database.ts");
const db = new DatabaseSync(process.env.DATABASE_FILE);     // the same file, to look inside

after(() => {
    db.close();
    rmSync(folder, { recursive: true });
});

function addPlayer(name: string, daysAgo: number): string {
    const id = findOrCreatePlayer(undefined, name, true)!.id;
    db.prepare("UPDATE players SET created_at = datetime('now', ?) WHERE id = ?").run("-" + daysAgo + " days", id);
    return id;
}

test("only people who never did anything are forgotten, and only after a week", () => {
    addPlayer("Never played", 8);
    addPlayer("New", 6);
    const winner = addPlayer("Won a duel", 400);
    const loser = addPlayer("Lost a duel", 400);
    saveDuel(winner, loser);
    saveSeen([addPlayer("Watched", 400)], "some question");
    saveDaily("2026-12-26", addPlayer("Did the Daily Floor", 400), "110000000", 1000);
    saveGame(9, [addPlayer("Finished a game", 400)], "bot-1", "Bot", true);

    forgetUnusedPlayers();
    const left = db.prepare("SELECT name FROM players ORDER BY name").all().map((row) => row.name);
    assert.deepEqual(left, ["Did the Daily Floor", "Finished a game", "Lost a duel", "New", "Watched", "Won a duel"]);
});

test("the leaderboard is only worked out once in a while, however often somebody asks", () => {
    const before = getLeaderboard();
    saveGame(9, [addPlayer("Just finished", 0)], "bot-1", "Bot", true);
    assert.equal(getLeaderboard(), before);
});
