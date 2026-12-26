// Answering along with a duel you are not in.

import test, { afterEach, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { Room } from "../room.ts";
import type { ServerMessage } from "../../shared/protocol.ts";

let room: Room;
let sent: { to: string; message: ServerMessage }[];

// Ann and Bob are at the podium, Cat and Dan watch. Ann has to answer
beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    sent = [];
    room = new Room("TEST", 4, false, {
        send: (to, message) => sent.push({ to: to, message: message }), duelFinished: () => {}, gameFinished: () => {}, questionShown: () => {},
        getSeen: () => new Map(), getBotLevel: () => 0, changeBotLevel: () => {},
    });
    for (const name of ["Ann", "Bob", "Cat", "Dan"]) room.addPlayer(name, name, false);
    room.startGame();
    room.startIntro("Ann", "Bob");
    room.startDuel();
    sent = [];
});

afterEach(() => {
    room.clearTimers();
    mock.timers.reset();
});

const answer = () => room.duel!.question!.answers[0];
const pointsOf = (id: string) => room.getPlayer(id)!.crowdPoints;

test("a right answer from the audience is a point, and nobody else hears about it", () => {
    const question = room.duel!.question;
    room.guess("Cat", [answer()]);
    assert.equal(pointsOf("Cat"), 1);
    assert.deepEqual(sent.map((entry) => entry.to), ["Cat"]);
    assert.equal(room.duel!.question, question, "the duel goes on as if nothing happened");
    assert.ok(room.isActive("Ann"));
});

test("one point per question, and a new chance with the next one", () => {
    room.guess("Cat", [answer()]);
    room.guess("Cat", [answer()]);
    assert.equal(pointsOf("Cat"), 1);
    room.guess("Ann", [answer()]);
    room.guess("Cat", [answer()]);
    assert.equal(pointsOf("Cat"), 2);
});

test("a wrong answer costs nothing, you can try again", () => {
    room.guess("Dan", ["certainly not this"]);
    assert.equal(pointsOf("Dan"), 0);
    room.guess("Dan", [answer()]);
    assert.equal(pointsOf("Dan"), 1);
});

test("the audience can talk too, but can't pass for the players", () => {
    const question = room.duel!.question!;
    room.speak("Cat", question.id, ["pass"], true);
    assert.equal(room.duel!.question, question);
    room.speak("Cat", question.id, [answer()], true);
    assert.equal(pointsOf("Cat"), 1);
});

test("whoever waits for their turn at the podium is not in the audience", () => {
    room.guess("Bob", [answer()]);
    assert.equal(pointsOf("Bob"), 0);
    assert.deepEqual(sent, []);
});

test("a rude wrong guess is hidden from the others", () => {
    const shown = () => sent.flatMap((entry) => entry.message.type === "guessed" ? [entry.message.text] : []);
    room.guess("Ann", ["what the sh1t"]);
    assert.ok(shown().length > 0 && shown().every((text) => text === "****"));
    sent = [];
    room.guess("Ann", ["certainly not this"]);
    assert.ok(shown().every((text) => text === "certainly not this"));
});
