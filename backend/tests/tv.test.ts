// A room on a TV: the TV sees everything and can do nothing. The clock is fake, so nothing has to wait.

import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { Lobby } from "../lobby.ts";
import type { Room } from "../room.ts";
import type { RoomView, ServerMessage } from "../../shared/protocol.ts";

let lobby: Lobby;
let sent: { to: string; message: ServerMessage }[];

beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    sent = [];
    lobby = new Lobby({
        send: (to, message) => { sent.push({ to: to, message: message }); },
        duelFinished: () => {}, gameFinished: () => {}, questionShown: () => {},
        getSeen: () => new Map(), getBotLevel: () => 0, changeBotLevel: () => {},
    });
});

afterEach(() => mock.timers.reset());

function openTv(...phones: string[]): Room {
    lobby.handle("TV", "TV", { type: "openTv", size: 4 });
    const room = lobby.tvs.roomOfTv.get("TV")!;
    for (const id of phones) lobby.handle(id, id, { type: "joinRoom", code: room.code });
    return room;
}

function lastView(to: string): RoomView {
    const views = sent.flatMap((one) => one.to === to && one.message.type === "state" ? [one.message.room] : []);
    return views[views.length - 1];
}

const receivers = () => sent.map((one) => one.to);
const errorsTo = (id: string) => sent.flatMap((one) => one.to === id && one.message.type === "error" ? [one.message.message] : []);

test("the TV is not a player, and the first phone is the host", () => {
    const room = openTv("Ann", "Bob");
    assert.deepEqual(room.players.map((player) => player.name), ["Ann", "Bob"]);
    assert.equal(lastView("TV").hostId, "Ann");
    assert.ok(lastView("Ann").hasTv);
    lobby.handle("TV", "TV", { type: "startGame" });
    assert.equal(room.phase, "lobby");
    lobby.handle("Ann", "Ann", { type: "startGame" });
    assert.equal(lastView("TV").phase, "randomizer");
    assert.equal(lastView("TV").players.length, 4);
});

test("a phone that joins after everybody left is the new host", () => {
    const room = openTv("Ann");
    lobby.handle("Ann", "Ann", { type: "leaveRoom" });
    lobby.handle("Bob", "Bob", { type: "joinRoom", code: room.code });
    assert.equal(room.hostId, "Bob");
});

test("the TV hears a guess, but can't answer, and an answer from the audience stays private", () => {
    const room = openTv("Ann", "Bob", "Cat");
    room.startGame();
    room.startIntro("Ann", "Bob");
    room.startDuel();
    const answer = room.duel!.question!.answers[0];
    assert.deepEqual(lastView("TV"), lastView("Ann"), "it knows exactly what the players know");
    assert.deepEqual(Object.keys(lastView("TV").duel!.question!), ["id", "kind", "prompt", "clue", "imageUrl"]);
    sent = [];
    lobby.handle("TV", "TV", { type: "guess", guesses: [answer] });
    assert.deepEqual(receivers(), ["TV"], "only told that it is not in the game");
    sent = [];
    lobby.handle("Cat", "Cat", { type: "guess", guesses: [answer] });
    assert.deepEqual(receivers(), ["Cat"]);
    sent = [];
    lobby.handle("Ann", "Ann", { type: "guess", guesses: ["certainly not this"] });
    assert.ok(receivers().includes("TV"));
});

test("a TV that comes back in time changes nothing for the others", () => {
    const room = openTv("Ann");
    sent = [];
    lobby.disconnected("TV");
    mock.timers.tick(14000);
    lobby.connected("TV");
    mock.timers.tick(60000);
    assert.deepEqual(receivers(), ["TV"]);
    assert.ok(room.tvs.includes("TV"));
});

test("without the TV the phones show everything themselves, until it is back", () => {
    openTv("Ann").startGame();
    lobby.disconnected("TV");
    mock.timers.tick(15000);
    assert.equal(lastView("Ann").hasTv, false);
    mock.timers.tick(120000);
    lobby.connected("TV");
    assert.equal(lastView("Ann").hasTv, true);
    assert.equal(lastView("TV").hasTv, true);
});

test("a TV without phones waits ten minutes, then the room closes", () => {
    const room = openTv();
    mock.timers.tick(9 * 60000);
    assert.ok(lobby.rooms.has(room.code));
    mock.timers.tick(60000);
    assert.equal(lobby.rooms.size, 0);
    assert.equal(lobby.tvs.roomOfTv.size, 0);
    assert.ok(sent.some((one) => one.to === "TV" && one.message.type === "leftRoom"));
});

test("a game with only the TV left closes after a minute", () => {
    const room = openTv("Ann");
    lobby.handle("Ann", "Ann", { type: "startGame" });
    lobby.disconnected("Ann");
    mock.timers.tick(59000);
    assert.ok(lobby.rooms.has(room.code));
    mock.timers.tick(1000);
    assert.equal(lobby.rooms.size, 0);
});

test("a TV that is switched off before anybody joined doesn't keep the room", () => {
    openTv();
    lobby.handle("TV", "TV", { type: "leaveRoom" });
    assert.equal(lobby.rooms.size, 0);
    openTv();
    lobby.disconnected("TV");
    mock.timers.tick(15000);
    mock.timers.tick(60000);
    assert.equal(lobby.rooms.size, 0);
});

test("two TVs at most, only for friends, and the second one bothers nobody", () => {
    const room = openTv("Ann");
    sent = [];
    lobby.handle("TV2", "TV2", { type: "watchRoom", code: room.code });
    lobby.handle("TV2", "TV2", { type: "watchRoom", code: room.code });
    assert.deepEqual(receivers(), ["TV2", "TV2"]);
    lobby.handle("TV3", "TV3", { type: "watchRoom", code: room.code });
    assert.equal(room.tvs.length, 2);
    assert.equal(errorsTo("TV3").length, 1);

    lobby.handle("Bob", "Bob", { type: "createRoom", size: 4, isPublic: true });
    const open = lobby.roomOfPlayer.get("Bob")!;
    lobby.handle("TV4", "TV4", { type: "watchRoom", code: open.code });
    assert.equal(open.tvs.length, 0);
});

test("a TV that joins the game becomes a player, and the other way around", () => {
    const room = openTv("Ann");
    lobby.handle("TV", "TV", { type: "joinRoom", code: room.code });
    assert.deepEqual(room.tvs, []);
    assert.equal(room.players.length, 2);
    lobby.handle("TV", "TV", { type: "watchRoom", code: room.code });
    assert.deepEqual(room.tvs, ["TV"]);
    assert.deepEqual(room.players.map((player) => player.name), ["Ann"]);
});

test("a TV alone in its room can't join it, because leaving closed it", () => {
    const room = openTv();
    lobby.handle("TV", "TV", { type: "joinRoom", code: room.code });
    assert.equal(lobby.rooms.size, 0);
    assert.equal(lobby.roomOfPlayer.size, 0);
    assert.deepEqual(errorsTo("TV"), ["That room is closed"]);
});

test("rooms opened by a TV count for the limit per visitor", () => {
    for (let i = 0; i < 25; i++) lobby.handle("TV" + i, "TV", { type: "openTv", size: 4 }, "one address");
    assert.equal(lobby.rooms.size, 20);
});
