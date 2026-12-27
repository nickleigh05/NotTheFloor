// One broken game must not stop the games of everybody else.

import test from "node:test";
import assert from "node:assert/strict";
import { later } from "../problems.ts";
import { Room, type RoomEvents } from "../room.ts";

test("an error in a timer is written down, and the server goes on", async (t) => {
    const written = t.mock.method(console, "error", () => {});
    later(() => { throw new Error("broken"); }, 1);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(written.mock.callCount(), 1);
});

test("a room that breaks only breaks itself", async (t) => {
    const written = t.mock.method(console, "error", () => {});
    const events: RoomEvents = {
        send: () => {}, duelFinished: () => {}, gameFinished: () => {}, questionShown: () => {}, getSeen: () => new Map(), getBotLevel: () => 0, changeBotLevel: () => {},
    };
    const room = new Room("ABCD", 4, false, events);
    room.setPhase("lobby", 1, () => { throw new Error("broken"); });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(written.mock.callCount(), 1);
});
