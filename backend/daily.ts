// The Daily Floor: nine squares, one question each, 90 seconds for all of them. Everybody gets the same ones and has one try a day.
// It has nothing to do with rooms, so it also works when nobody else is online.

import { createHash } from "node:crypto";
import { checkGuesses, checkSpeech, saidPass, type GuessResult } from "./answers.ts";
import { cleanTexts } from "./cleanTexts.ts";
import { later } from "./problems.ts";
import { categories, otherAnswers, type Question } from "./questions.ts";
import { viewQuestion } from "./roomState.ts";
import { pickRandom, shuffle } from "./shuffle.ts";
import type { ClientMessage, DailySquare, DailyView, ServerMessage } from "../shared/protocol.ts";

const firstDay = "2026-12-26";
const timeZone = "America/New_York";    // a new floor at midnight there
const dayMs = 24 * 60 * 60 * 1000;
const squaresPerDay = 9;
const easySquares = 3;                  // the first ones, to warm up
const slowKinds = ["closeup", "scramble"];      // take too long for this clock, and scrambles change when the server restarts
const enoughPlayers = 5;                // "better than 100%" of one other person says nothing

export type DailyTiming = { clock: number; countdown: number };
export const dailyTiming: DailyTiming = { clock: 90000, countdown: 3000 };

export type DailyEvents = {
    send: (playerId: string, message: ServerMessage) => void;
    questionShown: (playerIds: string[], questionKey: string) => void;
    saveDaily: (day: string, playerId: string, squares: string, ms: number) => void;
    getDaily: (day: string, playerId: string) => { squares: string; ms: number } | null;
    getDailyDays: (playerId: string) => string[];
    rankDaily: (day: string, won: number, ms: number) => { players: number; worse: number };
};

type Square = { categoryId: string; question: Question };

// Somebody who is playing right now
type Run = {
    day: string;
    squares: Square[];
    results: ("won" | "missed")[];      // as many as there are squares behind you
    startsAtMs: number;
    timer: NodeJS.Timeout;
};


// ======================================= which day, which questions =======================================

export function dayOf(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function msUntilNextDay(date: Date): number {
    const clock = new Intl.DateTimeFormat("en-GB", { timeZone: timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(date);
    const [hours, minutes, seconds] = clock.split(":").map(Number);
    return dayMs - ((hours * 60 + minutes) * 60 + seconds) * 1000;
}

function dayBefore(day: string): string {
    return new Date(Date.parse(day) - dayMs).toISOString().slice(0, 10);
}

// Today counts once you played, but not having played yet doesn't break your streak
export function countStreak(days: string[], today: string): number {
    let streak = 0;
    let day = days.includes(today) ? today : dayBefore(today);
    while (days.includes(day)) {
        streak++;
        day = dayBefore(day);
    }
    return streak;
}

// Gives the same row of "random" numbers for the same text, on every computer
function randomFrom(text: string): () => number {
    let count = 0;
    return () => createHash("sha256").update(text + "|" + count++).digest().readUInt32BE(0) / 2 ** 32;
}

// The secret keeps people who read this code from working out tomorrow's floor
export function floorOf(day: string, secret: string): Square[] {
    const random = randomFrom(secret + "|" + day);
    const fits = (question: Question) => !slowKinds.includes(question.kind);
    const usable = shuffle(Array.from(categories.values()).filter((category) => category.questions.some(fits)), random);
    const easy = usable.filter((category) => category.easy).slice(0, easySquares);
    const others = usable.filter((category) => !easy.includes(category) && !category.easy).slice(0, squaresPerDay - easy.length);
    return easy.concat(others).map((category) => ({ categoryId: category.id, question: pickRandom(category.questions.filter(fits), random) }));
}


// ======================================= playing it =======================================

export class DailyFloor {

    runs = new Map<string, Run>();
    events: DailyEvents;
    secret: string;
    timing: DailyTiming;

    constructor(events: DailyEvents, secret: string, timing: DailyTiming = dailyTiming) {
        this.events = events;
        this.secret = secret;
        this.timing = timing;
    }

    // Returns false when the message has nothing to do with the Daily Floor
    handle(playerId: string, message: ClientMessage): boolean {
        if (message.type === "openDaily") {
            this.sendView(playerId);
            return true;
        }
        if (message.type === "startDaily") {
            this.start(playerId);
            return true;
        }
        const question = this.currentQuestion(playerId);
        if (!question) return false;
        if (message.type === "pass") this.finishSquare(playerId, "missed", "pass");
        if (message.type === "guess") this.guess(playerId, cleanTexts(message.guesses, "start"));
        if (message.type === "speech" && message.questionId === question.id) this.speak(playerId, cleanTexts(message.heard, "end"), message.isFinal === true);
        return ["pass", "guess", "speech"].includes(message.type);
    }

    // Back after losing the connection. The clock did not wait
    connected(playerId: string): void {
        if (this.runs.has(playerId)) this.sendView(playerId);
    }

    start(playerId: string): void {
        const day = dayOf(new Date());
        if (this.runs.has(playerId) || this.events.getDaily(day, playerId)) return this.sendView(playerId);
        this.runs.set(playerId, {
            day: day, squares: floorOf(day, this.secret), results: [], startsAtMs: performance.now() + this.timing.countdown,
            timer: later(() => this.begin(playerId), this.timing.countdown),
        });
        this.sendView(playerId);
    }

    begin(playerId: string): void {
        const run = this.runs.get(playerId)!;
        run.startsAtMs = performance.now();
        run.timer = later(() => this.timeIsUp(playerId), this.timing.clock);
        this.showQuestion(playerId);
    }

    showQuestion(playerId: string): void {
        this.events.questionShown([playerId], this.currentQuestion(playerId)!.key);
        this.sendView(playerId);
    }

    msLeft(run: Run): number {
        return Math.max(0, Math.round(run.startsAtMs + this.timing.clock - performance.now()));
    }

    // null = not playing, or still counting down
    currentQuestion(playerId: string): Question | null {
        const run = this.runs.get(playerId);
        if (!run || performance.now() < run.startsAtMs) return null;
        return run.squares[run.results.length].question;
    }

    guess(playerId: string, guesses: string[]): void {
        if (guesses.length === 0) return;
        const square = this.currentSquare(playerId);
        this.judge(playerId, guesses[0], checkGuesses(guesses, square.question.answers, otherAnswers(square.categoryId, square.question)));
    }

    // Like in a duel: a right answer counts at once, a wrong one only when you pause
    speak(playerId: string, heard: string[], isFinal: boolean): void {
        if (heard.length === 0) return;
        const square = this.currentSquare(playerId);
        const speech = checkSpeech(heard, square.question.answers, otherAnswers(square.categoryId, square.question));
        if (speech.result !== "correct" && !isFinal) return;
        if (speech.result !== "correct" && saidPass(heard)) return this.finishSquare(playerId, "missed", "pass");
        this.judge(playerId, speech.text, speech.result);
    }

    currentSquare(playerId: string): Square {
        const run = this.runs.get(playerId)!;
        return run.squares[run.results.length];
    }

    judge(playerId: string, text: string, result: GuessResult): void {
        this.events.send(playerId, { type: "guessed", playerId: playerId, text: text, result: result });
        if (result === "correct") this.finishSquare(playerId, "won", "correct");
    }

    finishSquare(playerId: string, result: "won" | "missed", reason: "correct" | "pass" | "timeout"): void {
        const run = this.runs.get(playerId)!;
        const question = this.currentSquare(playerId).question;
        this.events.send(playerId, { type: "answer", answer: question.answers[0], reason: reason, credit: question.credit });
        run.results.push(result);
        if (reason === "timeout") {
            while (run.results.length < run.squares.length) run.results.push("missed");
        }
        if (run.results.length < run.squares.length) this.showQuestion(playerId);
        else this.finish(playerId, run);
    }

    timeIsUp(playerId: string): void {
        this.finishSquare(playerId, "missed", "timeout");
    }

    finish(playerId: string, run: Run): void {
        clearTimeout(run.timer);
        this.runs.delete(playerId);
        const squares = run.results.map((result) => result === "won" ? "1" : "0").join("");
        this.events.saveDaily(run.day, playerId, squares, this.timing.clock - this.msLeft(run));
        this.sendView(playerId, run.day);
    }


    // ======================================= what the browser sees =======================================

    sendView(playerId: string, day: string = this.runs.get(playerId)?.day ?? dayOf(new Date())): void {
        this.events.send(playerId, { type: "daily", daily: this.view(playerId, day) });
    }

    view(playerId: string, day: string): DailyView {
        const run = this.runs.get(playerId);
        const saved = run ? null : this.events.getDaily(day, playerId);
        const won = saved ? saved.squares.split("1").length - 1 : 0;
        const rank = run ? { players: 0, worse: 0 } : this.events.rankDaily(day, won, saved ? saved.ms : 0);     // nobody sees it while playing
        const view: DailyView = {
            phase: "ready", number: Math.round((Date.parse(day) - Date.parse(firstDay)) / dayMs) + 1, clockMs: this.timing.clock, msLeft: this.timing.clock,
            squares: [], question: null, streak: countStreak(this.events.getDailyDays(playerId), day), players: rank.players, betterThan: null,
            nextInMs: msUntilNextDay(new Date()),
        };
        if (saved) {
            view.phase = "done";
            view.msLeft = this.timing.clock - saved.ms;
            view.squares = viewSquares(floorOf(day, this.secret), saved.squares.split("").map((square) => square === "1" ? "won" : "missed"));
            if (rank.players >= enoughPlayers) view.betterThan = Math.round(rank.worse / (rank.players - 1) * 100);
        }
        if (run) {
            const question = this.currentQuestion(playerId);
            view.phase = question ? "running" : "countdown";
            view.msLeft = question ? this.msLeft(run) : Math.max(0, Math.round(run.startsAtMs - performance.now()));
            view.squares = viewSquares(run.squares, run.results);
            view.question = question ? viewQuestion(question) : null;
        }
        return view;
    }
}

// The answer of a square is only in here once that square is over
function viewSquares(squares: Square[], results: ("won" | "missed")[]): DailySquare[] {
    return squares.map((square, i) => ({
        categoryId: square.categoryId, result: results[i] ?? "open", answer: results[i] ? square.question.answers[0] : null,
    }));
}
