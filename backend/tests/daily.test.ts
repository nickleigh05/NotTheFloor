// The Daily Floor: the same questions for everybody, one try, and a streak.

import test, { beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { countStreak, DailyFloor, dayOf, floorOf, msUntilNextDay } from "../daily.ts";
import type { DailyView, ServerMessage } from "../../shared/protocol.ts";

let daily: DailyFloor;
let saved: Map<string, { squares: string; ms: number }>;
let last: DailyView;
let clock = 0;

function wait(ms: number): void {
    clock += ms;
    mock.timers.tick(ms);
}

beforeEach(() => {
    mock.timers.reset();
    mock.timers.enable({ apis: ["setTimeout"] });
    mock.method(performance, "now", () => clock);
    saved = new Map();
    daily = new DailyFloor({
        send: (_, message: ServerMessage) => { if (message.type === "daily") last = message.daily; },
        questionShown: () => {},
        saveDaily: (day, player, squares, ms) => { saved.set(day + player, { squares: squares, ms: ms }); },
        getDaily: (day, player) => saved.get(day + player) ?? null,
        getDailyDays: () => Array.from(saved.keys()).map((key) => key.slice(0, 10)),
        rankDaily: () => ({ players: saved.size, worse: 0 }),
    }, "secret");
});

const answer = () => daily.currentQuestion("Ann")!.answers[0];

test("everybody gets the same nine categories, and tomorrow other ones", () => {
    const names = (day: string, secret: string) => floorOf(day, secret).map((square) => square.categoryId + square.question.key);
    assert.deepEqual(names("2027-01-01", "a"), names("2027-01-01", "a"));
    assert.notDeepEqual(names("2027-01-01", "a"), names("2027-01-02", "a"));
    assert.notDeepEqual(names("2027-01-01", "a"), names("2027-01-01", "b"), "you can't work it out without the secret");
    assert.equal(new Set(floorOf("2027-01-01", "a").map((square) => square.categoryId)).size, 9);
});

test("a whole floor: answers are hidden until a square is over", () => {
    daily.handle("Ann", { type: "openDaily" });
    assert.equal(last.phase, "ready");
    assert.equal(last.squares.length, 0);
    daily.handle("Ann", { type: "startDaily" });
    assert.equal(last.phase, "countdown");
    assert.equal(last.question, null);
    wait(3000);
    assert.equal(last.phase, "running");
    assert.ok(last.squares.every((square) => square.answer === null));

    wait(5000);
    daily.handle("Ann", { type: "guess", guesses: ["certainly not this"] });
    assert.equal(last.squares[0].result, "open");
    daily.handle("Ann", { type: "guess", guesses: [answer()] });
    assert.deepEqual(last.squares.slice(0, 2).map((square) => square.result), ["won", "open"]);
    daily.handle("Ann", { type: "pass" });
    for (let i = 0; i < 7; i++) daily.handle("Ann", { type: "guess", guesses: [answer()] });

    assert.equal(last.phase, "done");
    assert.equal(last.streak, 1);
    assert.deepEqual(Array.from(saved.values()), [{ squares: "101111111", ms: 5000 }]);
});

test("one try a day, also when you open it again", () => {
    daily.handle("Ann", { type: "startDaily" });
    wait(3000);
    wait(90000);
    assert.equal(last.phase, "done");
    assert.deepEqual(Array.from(saved.values()), [{ squares: "000000000", ms: 90000 }]);
    daily.handle("Ann", { type: "startDaily" });
    assert.equal(last.phase, "done");
    assert.equal(daily.runs.size, 0);
});

test("the clock does not wait when you lose your connection", () => {
    daily.handle("Ann", { type: "startDaily" });
    wait(3000);
    wait(20000);
    daily.connected("Ann");
    assert.equal(last.msLeft, 70000);
});

test("answers from before the start and from people who don't play are not ours", () => {
    assert.equal(daily.handle("Bob", { type: "guess", guesses: ["lion"] }), false);
    daily.handle("Ann", { type: "startDaily" });
    assert.equal(daily.handle("Ann", { type: "pass" }), false);
});

test("a new day starts at midnight in New York", () => {
    assert.equal(dayOf(new Date("2027-01-02T04:59:59Z")), "2027-01-01");
    assert.equal(dayOf(new Date("2027-01-02T05:00:00Z")), "2027-01-02");
    assert.equal(msUntilNextDay(new Date("2027-01-02T04:59:00Z")), 60000);
});

test("a streak survives until you miss a whole day", () => {
    assert.equal(countStreak(["2027-01-03", "2027-01-02", "2027-01-01"], "2027-01-03"), 3);
    assert.equal(countStreak(["2027-01-02", "2027-01-01"], "2027-01-03"), 2);
    assert.equal(countStreak(["2027-01-01"], "2027-01-03"), 0);
});
