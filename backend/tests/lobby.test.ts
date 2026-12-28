// Who gets into which room, and what happens to people who lose their connection. The clock is fake, so nothing has to wait.

import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { Lobby } from "../lobby.ts";
import { categories } from "../questions.ts";
import type { Room } from "../room.ts";
import { viewRoom } from "../roomState.ts";
import type { ServerMessage } from "../../shared/protocol.ts";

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

function openRoom(...playerIds: string[]): string {
    lobby.handle(playerIds[0], playerIds[0], { type: "createRoom", size: 9, isPublic: false });
    const code = lobby.roomOfPlayer.get(playerIds[0])!.code;
    for (const id of playerIds.slice(1)) lobby.handle(id, id, { type: "joinRoom", code: code });
    return code;
}

function namesIn(code: string): string[] {
    return lobby.rooms.get(code)!.players.map((player) => player.name);
}

test("you lose your place in a lobby 15 seconds after your connection", () => {
    const code = openRoom("Ann", "Bob");
    lobby.disconnected("Bob");
    mock.timers.tick(14000);
    assert.deepEqual(namesIn(code), ["Ann", "Bob"]);
    mock.timers.tick(1000);
    assert.deepEqual(namesIn(code), ["Ann"]);
});

test("losing your connection twice gives you the full 15 seconds twice", () => {
    const code = openRoom("Ann", "Bob");
    lobby.disconnected("Bob");
    mock.timers.tick(5000);
    lobby.connected("Bob");
    mock.timers.tick(9000);
    lobby.disconnected("Bob");
    mock.timers.tick(2000);
    assert.deepEqual(namesIn(code), ["Ann", "Bob"]);
    mock.timers.tick(13000);
    assert.deepEqual(namesIn(code), ["Ann"]);
});

test("a game nobody is watching is closed a minute after the last one went away", () => {
    const code = openRoom("Ann");
    lobby.handle("Ann", "Ann", { type: "startGame" });
    lobby.disconnected("Ann");
    mock.timers.tick(50000);
    lobby.connected("Ann");
    lobby.disconnected("Ann");
    mock.timers.tick(50000);
    assert.ok(lobby.rooms.has(code), "still open, she came back in between");
    mock.timers.tick(10000);
    assert.ok(!lobby.rooms.has(code));
});

test("a room is also closed when the last one presses leave while somebody else is offline", () => {
    const code = openRoom("Ann", "Bob");
    lobby.handle("Ann", "Ann", { type: "startGame" });
    lobby.disconnected("Bob");
    mock.timers.tick(70000);
    lobby.handle("Ann", "Ann", { type: "leaveRoom" });
    assert.ok(lobby.rooms.has(code), "Bob may still come back");
    mock.timers.tick(60000);
    assert.ok(!lobby.rooms.has(code));
    assert.equal(lobby.roomOfPlayer.size, 0);
});

test("joining the room you are already in shows it again, only to you", () => {
    const code = openRoom("Ann", "Bob");
    sent = [];
    lobby.handle("Bob", "Bob", { type: "joinRoom", code: code });
    assert.deepEqual(sent.map((one) => [one.to, one.message.type]), [["Bob", "state"]]);
});

test("the host leaves while the only other player is reconnecting: that player becomes the host", () => {
    const code = openRoom("Ann", "Bob");
    lobby.disconnected("Bob");
    lobby.handle("Ann", "Ann", { type: "leaveRoom" });
    lobby.connected("Bob");
    assert.equal(lobby.rooms.get(code)!.hostId, "Bob");
});

test("who joins while the host is offline becomes the host, and a bot never does", () => {
    const code = openRoom("Ann");
    const room = lobby.rooms.get(code)!;
    lobby.disconnected("Ann");
    room.addPlayer("bot", "Bot", true);
    assert.equal(room.hostId, "Ann");
    lobby.handle("Bob", "Bob", { type: "joinRoom", code: code });
    assert.equal(room.hostId, "Bob");
});

test("when joining fails after you left your old room, the page hears that you left", () => {
    lobby.handle("tv", "TV", { type: "openTv", size: 4 });
    const code = Array.from(lobby.rooms.keys())[0];
    lobby.handle("tv", "TV", { type: "joinRoom", code: code });
    assert.equal(lobby.rooms.size, 0);
    assert.ok(sent.some((entry) => entry.to === "tv" && entry.message.type === "leftRoom"));
});

function openPublicRoom(...playerIds: string[]): Room {
    lobby.handle(playerIds[0], playerIds[0], { type: "createRoom", size: 4, isPublic: true });
    const room = lobby.roomOfPlayer.get(playerIds[0])!;
    for (const id of playerIds.slice(1)) lobby.handle(id, id, { type: "joinRoom", code: room.code });
    return room;
}

// how many seconds until the room starts by itself
function secondsLeft(room: Room): number {
    return Math.round(room.msLeft()! / 1000);
}

test("when a public room is full, everybody still gets 45 seconds to pick a category", () => {
    const room = openPublicRoom("Ann", "Bob", "Cat", "Dan");
    assert.equal(secondsLeft(room), 45);
});

test("a full public room starts soon after the last one picked", () => {
    const room = openPublicRoom("Ann", "Bob", "Cat", "Dan");
    const picks = ["dogs", "flags", "space", "riddles"].map((id, i) => categories.has(id) ? id : Array.from(categories.keys())[i]);
    room.players.forEach((player, i) => {
        assert.equal(secondsLeft(room), 45);
        lobby.handle(player.id, player.name, { type: "chooseCategory", categoryId: picks[i] });
    });
    assert.equal(secondsLeft(room), 5);
    mock.timers.tick(5100);
    assert.notEqual(room.phase, "lobby");
    room.clearTimers();
});

test("whoever joins a public room late still has 30 seconds to pick", () => {
    const room = openPublicRoom("Ann", "Bob");
    room.setCountdown(3000);
    lobby.handle("Cat", "Cat", { type: "joinRoom", code: room.code });
    assert.equal(secondsLeft(room), 30);
});

test("only the host can add time, and not forever", () => {
    const room = openPublicRoom("Ann", "Bob");
    lobby.handle("Bob", "Bob", { type: "addTime" });
    assert.equal(secondsLeft(room), 45);
    lobby.handle("Ann", "Ann", { type: "addTime" });
    assert.equal(secondsLeft(room), 75);
    for (let i = 0; i < 20; i++) lobby.handle("Ann", "Ann", { type: "addTime" });
    assert.equal(secondsLeft(room), 240);
    assert.equal(viewRoom(room, performance.now()).canAddTime, false);
});

test("people who join and leave again and again can't keep a public room waiting forever", () => {
    const room = openPublicRoom("Ann", "Bob", "Cat");
    room.countdownFromMs! -= 230000;       // as if it is nearly 4 minutes later
    lobby.handle("Dan", "Dan", { type: "joinRoom", code: room.code });
    assert.equal(secondsLeft(room), 10);
});

test("somebody who leaves in the middle of a duel loses it right away", () => {
    const code = openRoom("Ann", "Bob");
    const room = lobby.rooms.get(code)!;
    room.startGame();
    room.startIntro("Ann", "Bob");
    room.startDuel();
    lobby.handle("Ann", "Ann", { type: "leaveRoom" });
    assert.equal(room.phase, "duelOver");
    assert.equal(room.duel!.winnerId, "Bob");
    room.clearTimers();
});

test("a duel against somebody who left is over before it starts, but one who lost the connection may come back", () => {
    const code = openRoom("Ann", "Bob", "Cat");
    const room = lobby.rooms.get(code)!;
    room.startGame();
    lobby.handle("Bob", "Bob", { type: "leaveRoom" });
    lobby.disconnected("Cat");
    room.startIntro("Ann", "Cat");
    room.startDuel();
    assert.equal(room.phase, "duel");
    room.startIntro("Ann", "Bob");
    room.startDuel();
    assert.equal(room.duel!.winnerId, "Ann");
    room.clearTimers();
});
