// 1 against 1: finding a rival, one duel, leaving and the rematch. The clock is fake, so nothing has to wait.

import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { Lobby } from "../lobby.ts";
import type { Room } from "../room.ts";

let lobby: Lobby;
let gamesSaved = 0;

beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    gamesSaved = 0;
    lobby = new Lobby({
        send: () => {}, duelFinished: () => {}, gameFinished: () => { gamesSaved++; }, questionShown: () => {},
        getSeen: () => new Map(), getBotLevel: () => 0, changeBotLevel: () => {},
    });
});

afterEach(() => {
    for (const room of lobby.rooms.values()) room.clearTimers();
    mock.timers.reset();
});

const play = (id: string) => lobby.handle(id, id, { type: "quickDuel" });
const roomOf = (id: string): Room => lobby.roomOfPlayer.get(id)!;

// Two people who are answering questions
function startDuel(): Room {
    play("Ann");
    play("Bob");
    mock.timers.tick(6500);
    return roomOf("Ann");
}

test("two people who want a duel get each other, and it starts at once", () => {
    play("Ann");
    assert.equal(roomOf("Ann").phase, "lobby");
    play("Bob");
    assert.equal(roomOf("Ann"), roomOf("Bob"));
    assert.equal(roomOf("Ann").phase, "intro");
    assert.deepEqual(roomOf("Ann").floor!.owners.toSorted(), ["Ann", "Ann", "Bob", "Bob"]);
    play("Cat");
    assert.notEqual(roomOf("Cat"), roomOf("Ann"));
});

test("a bot steps in when nobody comes", () => {
    play("Ann");
    mock.timers.tick(15000);
    const room = roomOf("Ann");
    assert.equal(room.phase, "intro");
    assert.equal(room.players.filter((player) => player.isBot).length, 1);
});

test("people who want the whole floor never end up in a duel room, or the other way around", () => {
    play("Ann");
    lobby.handle("Bob", "Bob", { type: "quickPlay" });
    assert.equal(roomOf("Bob").size, 9);
    play("Cat");
    assert.equal(roomOf("Cat"), roomOf("Ann"));
    assert.deepEqual(lobby.publicRooms().map((room) => room.size), [9]);
});

test("one duel decides, and it doesn't count as a whole game won", () => {
    const room = startDuel();
    assert.equal(room.phase, "duel");
    room.finishDuel("A");
    assert.equal(room.phase, "gameOver");
    assert.equal(room.winnerId, room.duel!.ids.A);
    assert.equal(new Set(room.floor!.owners).size, 1);
    assert.equal(gamesSaved, 0);
});

test("leaving in the middle gives the other one the duel right away", () => {
    const room = startDuel();
    lobby.handle("Ann", "Ann", { type: "leaveRoom" });
    assert.equal(room.phase, "gameOver");
    assert.equal(room.winnerId, "Bob");
    lobby.handle("Bob", "Bob", { type: "playAgain" });
    assert.equal(room.phase, "gameOver", "there is nobody left for a rematch");
    lobby.handle("Bob", "Bob", { type: "leaveRoom" });
    assert.equal(lobby.rooms.size, 0);
});

test("a rematch starts when both want it, and keeps the score", () => {
    const room = startDuel();
    const winnerId = room.duel!.ids.A;
    room.finishDuel("A");
    lobby.handle("Bob", "Bob", { type: "playAgain" });
    assert.equal(room.phase, "gameOver");
    lobby.handle("Ann", "Ann", { type: "playAgain" });
    assert.equal(room.phase, "intro");
    assert.equal(room.winnerId, null);
    assert.equal(room.getPlayer(winnerId)!.duelsWon, 1);
    assert.ok(room.alive().length === 2 && room.players.every((player) => !player.wantsRematch));
});

test("friends can make a room for two, strangers can't walk into it", () => {
    lobby.handle("Ann", "Ann", { type: "createRoom", size: 2, isPublic: false });
    play("Bob");
    assert.notEqual(roomOf("Bob"), roomOf("Ann"));
    lobby.handle("Cat", "Cat", { type: "joinRoom", code: roomOf("Ann").code });
    assert.equal(roomOf("Ann").phase, "lobby", "the host starts, so there is time to pick categories");
    lobby.handle("Ann", "Ann", { type: "startGame" });
    assert.equal(roomOf("Cat").phase, "intro");
});
