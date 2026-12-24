// The rules that are easy to break by accident.

import test from "node:test";
import assert from "node:assert/strict";
import { checkGuess } from "../answers.ts";
import { createDuel, getWinner, tickDown } from "../gameLogic.ts";
import { createFloor, getNeighbors, takeTerritory } from "../floor.ts";
import { categories, otherAnswers } from "../questions.ts";

test("guesses are forgiving but not careless", () => {
    const cases: [string, string[], string[], string][] = [
        ["its a golden retreiver", ["Golden Retriever"], [], "correct"],
        ["BEYONCE", ["Beyoncé"], [], "correct"],
        ["kitkat", ["Kit Kat"], [], "correct"],
        ["mcdonalds", ["McDonald's"], [], "correct"],
        ["Austria", ["Australia"], [], "wrong"],
        ["mouse", ["Moose"], [], "wrong"],
        ["boat", ["Goat"], [], "wrong"],
        ["Nigeria", ["Niger"], ["Nigeria"], "wrong"],
        ["1988", ["1989"], [], "wrong"],
        ["!!!", ["Lion"], [], "wrong"],
        ["schwarznegar", ["Schwarzenegger"], [], "correct"],
    ];
    for (const [guess, accepted, others, expected] of cases) {
        assert.equal(checkGuess(guess, accepted, others), expected, guess + " for " + accepted[0]);
    }
});

test("the player who runs out of time loses", () => {
    assert.equal(getWinner(tickDown(createDuel("Ann", "Bob"), 45000)), "B");
});

test("territory and neighbors", () => {
    let floor = createFloor(["a", "b", "c", "d", "e", "f", "g", "h", "i"]);
    assert.deepEqual(getNeighbors(floor, "a").sort(), ["b", "d"]);
    assert.deepEqual(getNeighbors(floor, "c").sort(), ["b", "f"]);
    floor = takeTerritory(floor, "a", "b");
    assert.deepEqual(getNeighbors(floor, "a").sort(), ["c", "d", "e"]);
});

test("every question accepts each of its own answers", () => {
    for (const category of categories.values()) {
        assert.ok(category.questions.length >= 25, category.name + " only has " + category.questions.length);
        for (const question of category.questions) {
            for (const answer of question.answers) {
                assert.equal(checkGuess(answer, question.answers, otherAnswers(category.id, question)), "correct", answer);
            }
        }
    }
});
