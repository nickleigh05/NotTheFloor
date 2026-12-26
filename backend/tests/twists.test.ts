// The hidden Golden Square, and the prize: swapping categories or a time boost.

import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { Room } from "../room.ts";
import { viewRoom } from "../roomState.ts";
import { normalTiming } from "../timing.ts";
import type { ServerMessage } from "../../shared/protocol.ts";

const names = ["Ann", "Bob", "Cat", "Dan", "Eve", "Fay", "Gus", "Hal", "Ida"];
let room: Room;
let errors: string[];

function startRoom(people: string[], size: number): void {
    room = new Room("TEST", size, false, {
        send: (to, message: ServerMessage) => { if (message.type === "error") errors.push(to); }, duelFinished: () => {}, gameFinished: () => {},
        questionShown: () => {}, getSeen: () => new Map(), getBotLevel: () => 0, changeBotLevel: () => {},
    });
    for (const name of people) room.addPlayer(name, name, false);
    room.startGame();
}

// The challenger wins, and everybody has seen the result
function winDuel(challengerId: string, defenderId: string): void {
    room.startIntro(challengerId, defenderId);
    room.finishDuel("A");
    mock.timers.tick(normalTiming.duelOver);
}

const categoryOf = (id: string) => room.getPlayer(id)!.categoryId;

beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    errors = [];
    startRoom(names, 9);
    room.goldenCategoryId = null;       // every test hides it where it needs it
});

afterEach(() => {
    room.clearTimers();
    mock.timers.reset();
});

test("one square is golden from nine players up, and browsers can't see which", () => {
    startRoom(names, 9);
    assert.ok(room.players.some((player) => player.categoryId === room.goldenCategoryId));
    const seen = JSON.stringify(viewRoom(room, 0));
    assert.ok(!seen.toLowerCase().includes("golden"), "nothing about it before a duel");
    room.clearTimers();
    startRoom(["Ann", "Bob"], 4);
    assert.equal(room.goldenCategoryId, null);
});

test("challenging the golden square shows it, and the winner picks a prize", () => {
    room.goldenCategoryId = categoryOf("Bob");
    room.startIntro("Ann", "Cat");
    assert.equal(viewRoom(room, 0).duel!.isGolden, false);
    winDuel("Ann", "Bob");
    assert.equal(viewRoom(room, 0).duel!.isGolden, true);
    assert.equal(room.goldenCategoryId, null, "there is only one");
    assert.equal(room.phase, "prize");
    assert.equal(room.challengerId, "Ann");
});

test("a duel between two bots leaves the golden square hidden, somewhere else", () => {
    room.clearTimers();
    startRoom(["Ann"], 9);
    const [first, second] = room.players.filter((player) => player.isBot);
    room.goldenCategoryId = second.categoryId;
    room.startIntro(first.id, second.id);
    assert.equal(room.duel!.isGolden, false);
    assert.notEqual(room.goldenCategoryId, second.categoryId);
    assert.ok(room.players.some((player) => player.categoryId === room.goldenCategoryId));
});

test("three wins in a row earn a prize, two don't", () => {
    winDuel("Ann", "Bob");
    assert.equal(room.phase, "decision");
    winDuel("Ann", "Cat");
    assert.equal(room.phase, "decision");
    winDuel("Ann", "Dan");
    assert.equal(room.phase, "prize");
    assert.equal(room.getPlayer("Ann")!.streak, 0);
});

test("swapping categories: both can see it, then the winner decides whether to go on", () => {
    room.goldenCategoryId = categoryOf("Bob");
    winDuel("Ann", "Bob");
    const before = [categoryOf("Ann"), categoryOf("Eve")];
    room.choosePrize("Ann", "Eve");
    assert.deepEqual([categoryOf("Eve"), categoryOf("Ann")], before);
    assert.deepEqual(viewRoom(room, 0).swap, { byId: "Ann", withId: "Eve" });
    assert.equal(room.getPlayer("Ann")!.hasBoost, false);
    mock.timers.tick(normalTiming.twist);
    assert.equal(room.phase, "decision");
    assert.equal(room.challengerId, "Ann");
});

test("only the winner picks, once, and only somebody who is still on the floor", () => {
    room.choosePrize("Ann", "Eve");
    room.goldenCategoryId = categoryOf("Bob");
    winDuel("Ann", "Bob");
    const before = room.players.map((player) => player.categoryId);
    room.choosePrize("Eve", "Ann");
    room.choosePrize("Ann", "Bob");
    room.choosePrize("Ann", "Ann");
    room.choosePrize("Ann", "nobody");
    assert.deepEqual(errors, ["Ann", "Eve", "Ann", "Ann", "Ann"]);
    assert.deepEqual(room.players.map((player) => player.categoryId), before);
    room.choosePrize("Ann", null);
    room.choosePrize("Ann", "Eve");
    assert.deepEqual(room.players.map((player) => player.categoryId), before);
    assert.equal(room.phase, "decision");
});

test("somebody who walked away gets the time boost and the game goes on", () => {
    room.goldenCategoryId = categoryOf("Bob");
    winDuel("Ann", "Bob");
    mock.timers.tick(normalTiming.challenge);
    assert.equal(room.phase, "decision");
    assert.equal(room.getPlayer("Ann")!.hasBoost, true);
});

test("no prize when only the two finalists are left", () => {
    for (const name of ["Cat", "Dan", "Eve", "Fay", "Gus", "Hal"]) room.getPlayer(name)!.eliminated = true;
    room.goldenCategoryId = categoryOf("Bob");
    winDuel("Ann", "Bob");
    assert.equal(room.phase, "finalPick");
});
