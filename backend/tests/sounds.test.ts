// What the announcer says and when, and if the calculated sounds are real sounds. Nobody can hear a test, so it measures them.

import test from "node:test";
import assert from "node:assert/strict";
import { cueFor, nothingYet, spokenName, type Moment } from "../../frontend/src/showLines.ts";
import { cheerWave, hurryWave, landedWave, oohWave, pulseWave } from "../../frontend/src/waves.ts";
import type { DailyView, Phase, PlayerView, RoomView } from "../../shared/protocol.ts";

const categories = [{ id: "dogs", name: "Dogs", kind: "picture" as const }];

function playerCalled(name: string, isBot: boolean): PlayerView {
    return {
        id: name, name: name, color: 0, isBot: isBot, connected: true, categoryId: "dogs", eliminated: false, squares: 1, streak: 0, hasBoost: false,
        duelsWon: 0, place: null, crowdPoints: 0, wantsRematch: false,
    };
}

// Ann plays against Bob, "Max" and "Mia" are bots
function moment(phase: Phase, changes: Partial<RoomView> = {}, rest: Partial<Moment> = {}): Moment {
    const room: RoomView = {
        code: "TEST", isPublic: false, size: 4, hostId: "Ann", hasTv: false, phase: phase, phaseMsLeft: null, canAddTime: false, owners: [], challengerId: "Ann", options: [], swap: null, final: null,
        players: [playerCalled("Ann", false), playerCalled("Bob", false), playerCalled("Max", true), playerCalled("Mia", true)],
        duel: duelOf("Ann", "Bob"), winnerId: null,
    };
    return Object.assign({}, nothingYet, { room: Object.assign(room, changes) }, rest);
}

function duelOf(challenger: string, defender: string): RoomView["duel"] {
    return {
        categoryId: "dogs", challenger: { playerId: challenger, remainingMs: 45000, boosted: false }, defender: { playerId: defender, remainingMs: 45000, boosted: false },
        activePlayerId: challenger, question: null, lockedMs: 0, winnerId: challenger, isGolden: false,
    };
}

const said = (before: Moment, now: Moment) => cueFor(before, now, categories).say;

test("a sentence for every big moment", () => {
    assert.equal(said(moment("randomizer"), moment("randomizer", {}, { landed: true })), "Ann, you're up!");
    assert.equal(said(moment("challenge"), moment("intro")), "Ann challenges Bob, in Dogs.");
    assert.equal(said(moment("duel"), moment("duelOver")), "Ann beats Bob.");
    assert.equal(said(moment("finalPick"), moment("intro", { final: { round: 1, wins: {} } })), "The final! Ann against Bob, in Dogs.");
    assert.equal(said(moment("duel"), moment("duelOver", { final: { round: 2, wins: {} } })), "Ann takes round two.");
    assert.equal(said(moment("duelOver"), moment("gameOver", { winnerId: "Bob" })), "Bob takes the whole floor!");
});

test("the twists and 1 on 1 have their own lines", () => {
    const golden = Object.assign({}, duelOf("Ann", "Bob"), { isGolden: true });
    assert.equal(said(moment("challenge"), moment("intro", { duel: golden })), "The Golden Square! Ann against Bob, in Dogs.");
    assert.equal(said(moment("prize"), moment("swapped", { swap: { byId: "Ann", withId: "Max" } })), "Ann swaps with Max.");
    assert.equal(said(moment("lobby", { size: 2 }), moment("intro", { size: 2 })), "Ann against Bob, in Dogs.");
    assert.equal(said(moment("duel", { size: 2 }), moment("gameOver", { size: 2, winnerId: "Ann" })), "Ann beats Bob.");
});

test("silent when it is somebody's turn, and when nothing changed", () => {
    for (const phase of ["challenge", "duel", "prize", "decision", "finalPick", "lobby"] as Phase[]) assert.equal(said(moment("randomizer"), moment(phase)), "");
    assert.equal(said(moment("duelOver"), moment("duelOver")), "");
});

test("walking in, or coming back after a lost connection, is not news", () => {
    assert.deepEqual(cueFor(nothingYet, moment("gameOver", { winnerId: "Bob" }), categories), { say: "", crowd: null, landed: false });
    assert.equal(said(moment("duel", { code: "OTHER" }), moment("duelOver")), "");
});

test("two bots get no introduction and no applause", () => {
    const bots = { duel: duelOf("Max", "Mia") };
    assert.equal(said(moment("challenge"), moment("intro", bots)), "");
    assert.deepEqual(cueFor(moment("intro", bots), moment("duelOver", bots), categories), { say: "Max beats Mia.", crowd: null, landed: false });
});

test("the crowd cheers for a won duel, more for the winner, and says ooh when it was close", () => {
    const crowd = (before: Moment, now: Moment) => cueFor(before, now, categories).crowd;
    assert.equal(crowd(moment("duel"), moment("duelOver")), "cheer");
    assert.equal(crowd(moment("duelOver"), moment("gameOver")), "party");
    const close = moment("duel", {}, { guess: { result: "close" } });
    assert.equal(crowd(moment("duel"), close), "ooh");
    assert.equal(crowd(close, close), null);
    assert.equal(crowd(moment("duel"), moment("duel", {}, { guess: { result: "wrong" } })), null);
});

test("the Daily Floor gets applause from five squares on", () => {
    const daily = (phase: DailyView["phase"], won: number) => {
        const squares = Array.from({ length: 9 }, (_, i) => ({ categoryId: "dogs", result: i < won ? "won" : "missed", answer: null }));
        return Object.assign({}, nothingYet, { daily: { phase: phase, squares: squares } as DailyView });
    };
    const crowds = [4, 5, 9].map((won) => cueFor(daily("running", 0), daily("done", won), categories).crowd);
    assert.deepEqual(crowds, [null, "cheer", "party"]);
});

test("names are short and readable for a computer voice", () => {
    assert.equal(spokenName("★ Ann ★_x.X"), "Ann x X");
    assert.equal(spokenName("A".repeat(500)).length, 20);
    assert.equal(spokenName("🔥🔥"), "Somebody");
});

test("every sound can be heard and none is too loud", () => {
    const rate = 24000;
    const waves = { cheer: cheerWave(3, rate), ooh: oohWave(rate), pulse: pulseWave(rate), hurry: hurryWave(rate), landed: landedWave(rate) };
    for (const [name, wave] of Object.entries(waves)) {
        const peak = wave.reduce((highest, value) => Math.max(highest, Math.abs(value)), 0);
        const average = Math.sqrt(wave.reduce((sum, value) => sum + value * value, 0) / wave.length);
        assert.ok(peak > 0.85 && peak < 0.95, name + " peak " + peak);
        assert.ok(average > 0.03 && average < 0.5, name + " average " + average);
    }
    // these stop by themselves, so they have to end in silence. The loops have to fit on their own beginning
    for (const wave of [waves.cheer, waves.ooh, waves.landed]) assert.ok(Math.abs(wave[wave.length - 1]) < 0.02);
    for (const wave of [waves.pulse, waves.hurry]) assert.ok(Math.abs(wave[0] - wave[wave.length - 1]) < 0.1);
});
