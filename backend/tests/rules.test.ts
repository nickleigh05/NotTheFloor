// The rules that are easy to break by accident. Only uses text categories by name, so it also works without the photos.

import test from "node:test";
import assert from "node:assert/strict";
import { checkGuess, checkSpeech, saidPass } from "../answers.ts";
import { botAnswer } from "../bots.ts";
import { createDuel, getWinner, tickDown } from "../gameLogic.ts";
import { createFloor, getNeighbors, takeTerritory } from "../floor.ts";
import { categories, otherAnswers } from "../questions.ts";
import { QuestionDeck } from "../questionDeck.ts";
import { cleanCredit, removeVowels, scramble } from "../content/parse.ts";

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
        ["tubba", ["Tuba"], ["Trumpet", "Oboe"], "correct"],
        ["mlk", ["milk"], ["bullet", "tree"], "correct"],
        ["schwarznegar", ["Schwarzenegger"], [], "correct"],
    ];
    for (const [guess, accepted, others, expected] of cases) {
        assert.equal(checkGuess(guess, accepted, others), expected, guess + " for " + accepted[0]);
    }
});

test("part of a long answer is enough", () => {
    const cells = ["Red blood cells", "White blood cells"];
    const cases: [string, string[], string[], string][] = [
        ["chocolate cookie", ["Chocolate chip cookie"], ["Oatmeal raisin cookie"], "correct"],
        ["pestle and mortar", ["Mortar and pestle"], [], "correct"],
        ["reincarnated slime", ["That Time I Got Reincarnated as a Slime"], [], "correct"],
        ["charlie choclate factry", ["Charlie and the Chocolate Factory"], [], "correct"],
        ["red cells", [cells[0]], [cells[1]], "correct"],
        ["blood cells", [cells[0]], [cells[1]], "wrong"],
        ["New York Jets", ["New York Giants"], [], "wrong"],
        ["of the", ["Lord of the Rings"], [], "wrong"],
        ["antitokumpo", ["Antetokounmpo"], [], "correct"],
    ];
    for (const [guess, accepted, others, expected] of cases) {
        assert.equal(checkGuess(guess, accepted, others), expected, guess + " for " + accepted[0]);
    }

    // one word is enough when it is rare and fits nothing else
    const answersOf = (categoryId: string, shown: string) => categories.get(categoryId)!.questions.find((question) => question.answers[0] === shown)!.answers;
    assert.ok(answersOf("mythology", "Paul Bunyan").includes("bunyan"));
    assert.ok(!answersOf("whats-the-link", "South Park").includes("south"));
    assert.ok(!answersOf("emoji-words", "White House").includes("white"));
});

test("spoken answers are found inside a sentence", () => {
    const say = (text: string, accepted: string[]) => checkSpeech([text], accepted, ["Lion", "Zebra"]).result;
    assert.equal(say("um is it a tiger", ["Tiger"]), "correct");
    assert.equal(say("lion no wait tiger", ["Tiger"]), "correct");
    assert.equal(say("I think that's a golden retriever maybe", ["Golden Retriever"]), "correct");
    assert.equal(say("I've got it", ["Goat"]), "wrong");
    assert.equal(say("golden", ["Golden Retriever"]), "wrong");
    assert.equal(checkSpeech(["tie girl", "tiger"], ["Tiger"], []).text, "tiger");
    assert.ok(saidPass(["um pass"]));
    assert.ok(saidPass(["skip"]));
    assert.ok(!saidPass(["passport"]));
});

test("numbers can be typed or said in words", () => {
    const say = (text: string, answer: string) => checkSpeech([text], [answer], []).result;
    assert.equal(checkGuess("fifty-six", ["56"], []), "correct");
    assert.equal(checkGuess("55", ["56"], []), "wrong");
    assert.equal(checkGuess("two hundred and six", ["206"], []), "correct");
    assert.equal(say("um twenty four", "24"), "correct");
    assert.equal(say("is it 24", "24"), "correct");
    assert.equal(say("twenty four", "4"), "wrong");
    assert.equal(say("a hundred", "100"), "correct");
    assert.equal(say("three hundred and sixty six", "366"), "correct");
    assert.equal(say("seven no eight", "8"), "correct");
    assert.equal(say("for", "4"), "correct");
});

test("scrambled words and missing vowels", () => {
    assert.notEqual(scramble("Robot"), "ROBOT");
    assert.equal(scramble("Robot").split("").sort().join(""), "BOORT");
    assert.equal(removeVowels("Green Day"), "GRN DY");
    for (const category of categories.values()) {
        for (const question of category.questions) {
            if (question.kind !== "scramble" && question.kind !== "vowels") continue;
            assert.ok(question.clue !== "" && question.clue !== question.answers[0].toUpperCase(), question.answers[0]);
        }
    }
});

test("photo credits are short and readable", () => {
    assert.equal(cleanCredit("Jane Doe (CC BY 4.0)"), "Jane Doe (CC BY 4.0)");
    assert.equal(cleanCredit("Bob &lt;bob@example.com&gt; (CC0)"), "Bob (CC0)");
    assert.equal(cleanCredit("See File history below for details. (Public domain)"), "Wikimedia Commons (Public domain)");
    assert.ok(cleanCredit("word ".repeat(40) + "(CC0)").length < 75);
});

test("the player who runs out of time loses", () => {
    assert.equal(getWinner(tickDown(createDuel(45000, 45000), 45000)), "B");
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

test("a duel is one type of question, and never repeats an answer", () => {
    for (const category of categories.values()) {
        // there are only so many colors, so "What color" has to use an answer again
        const mayRepeat = new Set(category.questions.map((question) => question.answers[0])).size < 20;
        for (let round = 0; round < 10; round++) {
            const deck = new QuestionDeck(category.id, new Map());
            const first = deck.next();
            const answers = [first.answers[0]];
            for (let i = 1; i < 20; i++) {
                const question = deck.next();
                assert.equal(question.kind, first.kind, category.name);
                assert.equal(question.prompt, first.prompt, category.name);
                assert.ok(mayRepeat || !answers.includes(question.answers[0]), question.answers[0] + " came twice in one duel");
                answers.push(question.answers[0]);
            }
        }
    }
});

test("Video Games is not the same type of question every time", () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 300; i++) kinds.add(new QuestionDeck("video-games", new Map()).next().kind);
    assert.ok(kinds.size > 2, Array.from(kinds).join(", "));
});

test("questions a player has already seen come last", () => {
    const quotes = categories.get("movie-quotes")!.questions;
    const seen = new Map<string, number>();
    for (const question of quotes.slice(0, 13)) {
        seen.set(question.key, 1);
    }

    const deck = new QuestionDeck("movie-quotes", seen);
    for (let i = 0; i < 25; i++) {
        const question = deck.next();
        assert.ok(!seen.has(question.key), question.answers[0] + " was already seen");
    }
});

test("a bot passes when there is no wrong answer to pick, because the category has one question", () => {
    const only = [categories.get("movie-quotes")!.questions[0]];
    for (let i = 0; i < 200; i++) {
        const answer = botAnswer(only[0], only, false);
        assert.ok(answer === null || answer === only[0].answers[0]);
    }
});

test("a microphone may write a number as a digit", () => {
    const wanted = ["On cloud ____", "Brooklyn Nine-____", "One potato, two potato, three potato, ____", "WINE: more than eight"];
    const digits = ["9", "9", "4", "9"];
    const all = Array.from(categories.values()).flatMap((category) => category.questions);
    for (let i = 0; i < wanted.length; i++) {
        const question = all.find((one) => (one.clue ?? "").includes(wanted[i]) || one.prompt.includes(wanted[i]));
        assert.ok(question, wanted[i]);
        assert.equal(checkSpeech([digits[i]], question.answers, []).result, "correct", wanted[i]);
    }
});
