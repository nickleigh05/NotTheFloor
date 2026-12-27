// How bots play: their names, how fast they are and how often they don't know the answer.

import { pickRandom, shuffle } from "./shuffle.ts";
import type { Question } from "./questions.ts";

const missChance = 0.4;         // how often a bot doesn't know the answer. Then it passes or says something wrong
const easyMissChance = 0.1;     // the same for the super easy categories, where everybody knows nearly everything
const easySpeed = 0.65;         // bots need less time there too. Together this is about 50/50 against an average player
const levelStep = 1.25;         // one level up = bots think 1.25 times faster

const names = shuffle([
    "Robo Lowe", "Trivia Tina", "Buzzer Bob", "Quick Quinn", "Fact Fiona", "Clock Carl", "Know-It-Noel", "Guess Gus",
    "Brainy Bea", "Tile Tyler", "Passing Pat", "Speedy Sam", "Last Second Lou", "Clever Cleo", "Doubtful Dan", "Hint Hannah",
    "Wild Guess Wes", "Smart Marge", "Floor Flo", "Puzzle Pete", "Category Cat", "Random Randy", "Encyclo Pia", "Countdown Cora",
]);

let nextNumber = 1;

export function nextBot(): { id: string; name: string } {
    const number = nextNumber++;
    return { id: "bot-" + number, name: names[number % names.length] };
}

// The slowest answer in this duel. level = how good the bots are against this player, see bot_levels in schema.sql
export function slowestAnswerMs(botThinkMs: number, level: number, easy: boolean): number {
    return (easy ? botThinkMs * easySpeed : botThinkMs) / Math.pow(levelStep, level);
}

// How long this answer takes. skill: 0 = slow, 1 = fast
export function thinkingMs(slowestMs: number, skill: number): number {
    const fastest = slowestMs / 4;
    const slowest = slowestMs * (1 - skill / 2);
    return fastest + Math.random() * (slowest - fastest);
}

// What a bot says to a question, null = it passes
export function botAnswer(question: Question, allQuestions: Question[], easy: boolean): string | null {
    if (Math.random() >= (easy ? easyMissChance : missChance)) return question.answers[0];
    if (Math.random() < 0.5) return null;
    const wrong = allQuestions.map((other) => other.answers[0]).filter((answer) => answer !== question.answers[0]);
    if (wrong.length === 0) return null;        // a category with only one photo
    return pickRandom(wrong);
}
