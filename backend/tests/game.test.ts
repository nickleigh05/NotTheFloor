// Starts the real server at high speed and plays whole games through real WebSocket connections.

import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import { categories } from "../questions.ts";
import type { ClientMessage, DailyView, PublicRoom, RoomView, ServerMessage } from "../../shared/protocol.ts";

const port = 20000 + process.pid % 10000;       // a different one every time, so two runs don't get in each other's way
const folder = mkdtempSync(join(tmpdir(), "notthefloor-"));
let server: ChildProcess;

before(async () => {
    server = spawn(process.execPath, [join(import.meta.dirname, "..", "server.ts")], {
        env: { PATH: process.env.PATH, PORT: String(port), GAME_SPEED: "80", DATABASE_FILE: join(folder, "test.db") },
        stdio: ["ignore", "pipe", "inherit"],
    });
    await new Promise((resolve) => server.stdout!.once("data", resolve));
});

after(() => {
    server.kill();
    rmSync(folder, { recursive: true });
});

// The test player cheats: it looks answers up by clue or image
const cheatSheet = new Map<string, string>();
for (const category of categories.values()) {
    for (const question of category.questions) {
        cheatSheet.set(category.id + (question.imageUrl ?? question.clue), question.answers[0]);
    }
}

class TestPlayer {
    socket: WebSocket;
    id = "";
    token = "";
    room: RoomView | null = null;
    daily: DailyView | null = null;
    errors: string[] = [];
    guesses = 0;
    reveals: string[] = [];
    phases = new Set<string>();
    autoplay = true;
    speaks = false;             // answers out loud instead of typing
    lastQuestion = 0;

    constructor(name: string, token?: string) {
        this.socket = new WebSocket("ws://localhost:" + port + "/ws");
        this.socket.on("open", () => this.send({ type: "hello", name: name, token: token }));
        this.socket.on("message", (data) => this.receive(JSON.parse(data.toString())));
    }

    send(message: ClientMessage): void {
        this.socket.send(JSON.stringify(message));
    }

    receive(message: ServerMessage): void {
        if (message.type === "welcome") {
            this.id = message.playerId;
            this.token = message.token;
        }
        if (message.type === "error") this.errors.push(message.message);
        if (message.type === "guessed" && message.playerId === this.id) this.guesses++;
        if (message.type === "answer") this.reveals.push(message.reason);
        if (message.type === "daily") this.daily = message.daily;
        if (message.type === "state") {
            this.room = message.room;
            this.phases.add(message.room.phase);
            if (this.autoplay) this.play(message.room);
        }
    }

    play(room: RoomView): void {
        const myMove = room.challengerId === this.id;
        if (room.phase === "challenge" && myMove) this.send({ type: "challenge", opponentId: room.options[0] });
        if (room.phase === "decision" && myMove) this.send({ type: "decide", choice: "continue" });
        if (room.phase === "prize" && myMove) this.send({ type: "choosePrize", swapWith: this.speaks ? room.options[0] : null });
        if (room.phase === "finalPick" && myMove) this.send({ type: "chooseFinalCategory", categoryId: room.options[0] });
        const me = room.players.find((player) => player.id === this.id)!;
        const inDuel = room.duel?.challenger.playerId === this.id || room.duel?.defender.playerId === this.id;
        const boosted = room.duel?.challenger.boosted || room.duel?.defender.boosted;
        if (room.phase === "intro" && inDuel && me.hasBoost && !room.final && !boosted) this.send({ type: "useBoost" });

        const question = room.duel?.question;
        if (room.phase === "duel" && question && room.duel!.activePlayerId === this.id && question.id !== this.lastQuestion) {
            this.lastQuestion = question.id;
            const answer = cheatSheet.get(room.duel!.categoryId + (question.imageUrl ?? question.clue))!;
            setTimeout(() => {
                if (!this.speaks) return this.send({ type: "guess", guesses: [answer] });
                this.send({ type: "speech", questionId: question.id, heard: ["um is it"], isFinal: false });
                this.send({ type: "speech", questionId: question.id, heard: ["um is it " + answer + " maybe"], isFinal: false });
            }, 30);
        }
    }
}

async function until(check: () => unknown, what: string, ms = 50000): Promise<void> {
    const end = Date.now() + ms;
    while (!check()) {
        if (server.exitCode !== null) throw new Error("The server crashed");
        if (Date.now() > end) throw new Error("Timed out waiting for: " + what);
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
}

async function connect(name: string, token?: string): Promise<TestPlayer> {
    const player = new TestPlayer(name, token);
    await until(() => player.id !== "", name + " to connect");
    return player;
}

function checkFinished(room: RoomView): void {
    assert.ok(room.winnerId);
    assert.ok(room.owners.every((owner) => owner === room.winnerId), "winner owns the whole floor");
    assert.equal(room.players.filter((player) => !player.eliminated).length, 1);
    assert.equal(Math.max(0, ...Object.values(room.final!.wins)), 2);
}

test("whole games", { concurrency: true }, async (t) => {

    t.test("a Daily Floor you walked away from doesn't disturb your next game", async () => {
        const eve = await connect("Eve");
        eve.send({ type: "startDaily" });
        await until(() => eve.daily?.phase === "running", "the Daily Floor to start");
        eve.send({ type: "createRoom", size: 4, isPublic: false });
        await until(() => eve.room, "room");
        const lastSeen = eve.daily;
        await new Promise((resolve) => setTimeout(resolve, 1500));      // the daily clock runs out in the meantime
        assert.equal(eve.daily, lastSeen, "no Daily Floor inside a room");
        assert.deepEqual(eve.reveals, []);

        eve.send({ type: "leaveRoom" });
        eve.send({ type: "openDaily" });
        await until(() => eve.daily?.phase === "done", "the saved result");
    });

    for (const size of [4, 9, 16, 25]) {
        t.test("two people and bots, " + size + " squares", async () => {
            const ann = await connect("Ann");
            const bob = await connect("Bob");
            ann.send({ type: "chooseColor", color: 7 });
            ann.send({ type: "createRoom", size: size, isPublic: false });
            await until(() => ann.room, "room");
            bob.send({ type: "joinRoom", code: ann.room!.code.toLowerCase() });
            await until(() => ann.room!.players.length === 2, "Bob to join");

            ann.send({ type: "chooseCategory", categoryId: "movie-quotes" });
            await until(() => ann.room!.players[0].categoryId === "movie-quotes", "category");
            bob.send({ type: "chooseCategory", categoryId: "movie-quotes" });
            await until(() => bob.errors.length === 1, "taken category to be refused");
            bob.send({ type: "chooseColor", color: ann.room!.players[0].color });
            await until(() => bob.errors.length === 2, "taken color to be refused");
            bob.send({ type: "startGame" });
            await until(() => bob.errors.length === 3, "start by a guest to be refused");

            ann.send({ type: "startGame" });
            await until(() => ann.room!.phase === "gameOver", "game over");
            checkFinished(ann.room!);
            assert.equal(ann.room!.players.length, size);
            assert.equal(new Set(ann.room!.players.map((player) => player.color)).size, size, "everyone has their own color");
            assert.equal(ann.room!.players[0].color, 7, "Ann got the color she asked for");
            assert.ok(ann.guesses + bob.guesses > 0);
            assert.ok(ann.phases.has("finalPick"));

            ann.send({ type: "playAgain" });
            await until(() => ann.room!.phase === "lobby", "a new lobby");
            assert.equal(ann.room!.players.length, 2);
            ann.socket.close();
            bob.socket.close();
        });
    }

    t.test("nine people without bots, half of them talking", async () => {
        const host = await connect("Player 1");
        host.send({ type: "createRoom", size: 9, isPublic: false });
        await until(() => host.room, "room");
        const everyone = [host];
        for (let i = 2; i <= 9; i++) {
            const player = await connect("Player " + i);
            player.speaks = i % 2 === 0;
            player.send({ type: "joinRoom", code: host.room!.code });
            everyone.push(player);
        }
        await until(() => host.room!.players.length === 9, "everyone to join");
        const late = await connect("Late");
        late.send({ type: "joinRoom", code: host.room!.code });
        await until(() => late.errors.length === 1, "a tenth player to be refused");
        late.socket.close();

        host.send({ type: "startGame" });
        await until(() => everyone.every((player) => player.room!.phase === "gameOver"), "game over for everyone");
        checkFinished(host.room!);
        assert.ok(host.room!.players.every((player) => !player.isBot));
        assert.equal(new Set(host.room!.players.map((player) => player.place)).size, 9, "everyone has their own place");
        assert.equal(new Set(everyone.map((player) => player.room!.winnerId)).size, 1, "all screens agree on the winner");
        for (const player of everyone) assert.deepEqual(player.errors, []);
        assert.ok(everyone.some((player) => player.speaks && player.guesses > 0), "spoken answers counted");
        for (const player of everyone) player.socket.close();
    });

    t.test("reconnecting mid-game, and walking away never freezes a game", async () => {
        const cat = await connect("Cat");
        cat.autoplay = false;
        cat.send({ type: "createRoom", size: 4, isPublic: false });
        await until(() => cat.room, "room");
        cat.send({ type: "startGame" });
        await until(() => cat.room!.phase !== "lobby", "start");
        cat.socket.close();

        const again = await connect("Cat", cat.token);
        again.autoplay = false;
        assert.equal(again.id, cat.id);
        await until(() => again.room, "the running game");
        assert.equal(again.room!.code, cat.room!.code);
        await until(() => again.room!.phase === "gameOver", "game to finish without any input");
        checkFinished(again.room!);
        again.socket.close();
    });

    t.test("quick play puts strangers together and starts by itself", async () => {
        const dee = await connect("Dee");
        const eli = await connect("Eli");
        dee.send({ type: "quickPlay" });
        await until(() => dee.room, "room");
        eli.send({ type: "quickPlay" });
        await until(() => eli.room, "room");
        assert.equal(dee.room!.code, eli.room!.code);
        await until(() => dee.room!.phase !== "lobby", "automatic start");
        dee.socket.close();
        eli.socket.close();
    });

    t.test("bad input gets an error, not a crash", async () => {
        const fay = await connect("Fay");
        fay.socket.send("not json");
        fay.socket.send("null");
        fay.socket.send('{"type":"guess"}');
        fay.socket.send('{"type":"createRoom","size":7}');
        fay.socket.send('{"type":"joinRoom"}');
        await until(() => fay.errors.length === 4, "four errors");
        const health = await fetch("http://localhost:" + port + "/api/health");
        assert.equal(health.status, 200);
        const sneaky = await fetch("http://localhost:" + port + "/images/..%2f..%2f..%2fpackage.json");
        assert.equal(sneaky.status, 404);
        fay.socket.close();
    });
});

// not together with the others, quick play would send them into this room
test("a public room is in the list, waits for people and can be joined", async () => {
    const listed = async (code: string) => {
        const rooms = await (await fetch("http://localhost:" + port + "/api/rooms")).json() as PublicRoom[];
        return rooms.find((room) => room.code === code);
    };
    const gus = await connect("Gus");
    gus.send({ type: "createRoom", size: 4, isPublic: true });
    await until(() => gus.room, "room");
    const code = gus.room!.code;
    assert.deepEqual(await listed(code), { code: code, hostName: "Gus", players: 1, size: 4, startsInMs: null });

    const hal = await connect("Hal");
    hal.send({ type: "joinRoom", code: code });
    await until(() => gus.room!.phaseMsLeft !== null, "the countdown");
    assert.equal((await listed(code))!.players, 2);
    hal.send({ type: "leaveRoom" });
    await until(() => gus.room!.players.length === 1, "Hal to leave");
    assert.equal(gus.room!.phaseMsLeft, null, "no countdown while the host is alone");

    gus.send({ type: "startGame" });
    await until(() => gus.room!.phase !== "lobby", "start");
    assert.equal(await listed(code), undefined, "a running game is not in the list");

    const ida = await connect("Ida");
    ida.send({ type: "createRoom", size: 4, isPublic: false });
    await until(() => ida.room, "room");
    assert.equal(await listed(ida.room!.code), undefined, "a private room is not in the list");
    for (const player of [gus, hal, ida]) player.socket.close();
});

test("strangers can't break the server or bother other players", async () => {
    const tooLong = await fetch("http://localhost:" + port + "/" + "a".repeat(300));
    assert.equal(tooLong.status, 404);

    const otherWebsite = new WebSocket("ws://localhost:" + port + "/ws", { origin: "https://example.com" });
    let refused = false;
    otherWebsite.on("error", () => { refused = true; });
    await until(() => refused, "another website to be refused");

    const jo = await connect("\u202E  Jo\u200B ");
    const kim = await connect("Kim");
    jo.send({ type: "createRoom", size: 4, isPublic: false });
    await until(() => jo.room, "room");
    assert.equal(jo.room!.players[0].name, "Jo", "invisible characters are gone");
    kim.send({ type: "joinRoom", code: jo.room!.code });
    await until(() => kim.room && jo.room!.players.length === 2, "Kim to join");

    // asking for the room you are in is answered, but not sent to everybody else
    const roomBefore = jo.room;
    kim.room = null;
    kim.send({ type: "joinRoom", code: roomBefore!.code });
    await until(() => kim.room, "the room again");
    assert.equal(jo.room, roomBefore);
    jo.socket.close();
    kim.socket.close();
});

test("results are saved", async () => {
    const board = await (await fetch("http://localhost:" + port + "/api/leaderboard")).json() as { gamesPlayed: number }[];
    assert.ok(board.length >= 9);
});
