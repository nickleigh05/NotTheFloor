// Loads every category with its questions.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pictureCategories } from "./content/pictureCategories.ts";
import { textCategories } from "./content/textCategories.ts";
import { addKeyWords } from "./keyWords.ts";
import { extraRounds } from "./content/extraRounds.ts";
import { cleanCredit, parsePictureLine, parseTextLine, removeVowels, scramble, splitAnswers } from "./content/parse.ts";
import type { CategoryInfo, QuestionKind } from "../shared/protocol.ts";

export type Question = {
    id: number;
    key: string;                // stays the same after a restart, used to remember who saw it
    kind: QuestionKind;
    prompt: string;
    clue: string | null;
    imageUrl: string | null;
    credit: string | null;
    answers: string[];          // answers[0] is the one shown to players
};

export type Category = {
    id: string;
    name: string;
    kind: QuestionKind | "mixed";
    easy: boolean;              // bots are better at these, see room.ts
    questions: Question[];
};

const imageFolder = join(import.meta.dirname, "content", "images");
const manifestPath = join(import.meta.dirname, "content", "images.json");
const images: Record<string, { file: string; credit: string }> = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, "utf8"))
    : {};

let nextQuestionId = 1;

function makeKey(categoryId: string, kind: QuestionKind, prompt: string, shown: string): string {
    return createHash("sha1").update([categoryId, kind, prompt, shown].join("|")).digest("hex").slice(0, 16);
}

function pictureQuestions(categoryId: string, kind: QuestionKind, prompt: string, items: string[], lastNameCounts: boolean): Question[] {

    const questions: Question[] = [];
    for (const line of items) {
        const parsed = parsePictureLine(line);
        const image = images[parsed.page];
        if (!image || !existsSync(join(imageFolder, image.file))) {
            continue;       // no photo, no question
        }
        const answers = parsed.answers.slice();
        if (lastNameCounts) {
            const words = parsed.answers[0].split(" ");
            answers.push(words[words.length - 1]);
        }
        questions.push({
            id: nextQuestionId++, key: makeKey(categoryId, kind, prompt, parsed.page), kind: kind, prompt: prompt, clue: null,
            imageUrl: "/images/" + image.file, credit: cleanCredit(image.credit), answers: answers,
        });
    }
    return questions;
}

function textQuestions(categoryId: string, kind: QuestionKind, prompt: string, items: string[]): Question[] {

    const questions: Question[] = [];
    for (const line of items) {
        let clue = "";
        let shown = line;
        let answers = splitAnswers(line);
        if (kind === "scramble") {
            clue = scramble(answers[0]);
            shown = answers[0];         // the letters are mixed differently after every restart
        } else if (kind === "vowels") {
            clue = removeVowels(answers[0]);
            shown = answers[0];
        } else {
            const parsed = parseTextLine(line);
            clue = parsed.clue;
            shown = parsed.clue;
            answers = parsed.answers;
        }
        questions.push({
            id: nextQuestionId++, key: makeKey(categoryId, kind, prompt, shown), kind: kind, prompt: prompt, clue: clue,
            imageUrl: null, credit: null, answers: answers,
        });
    }
    return questions;
}

function loadCategories(): Map<string, Category> {

    const categories = new Map<string, Category>();

    for (const source of pictureCategories) {
        const kind = source.kind ?? "picture";
        const questions = pictureQuestions(source.id, kind, source.prompt, source.items, source.lastNameCounts);
        if (questions.length > 0) {
            categories.set(source.id, { id: source.id, name: source.name, kind: kind, easy: false, questions: questions });
        }
    }

    for (const source of textCategories) {
        const questions = textQuestions(source.id, source.kind, source.prompt, source.items);
        categories.set(source.id, { id: source.id, name: source.name, kind: source.kind, easy: source.easy ?? false, questions: questions });
    }

    for (const round of extraRounds) {
        const category = categories.get(round.category);
        if (!category) continue;        // a picture category without its photos
        const isPhoto = round.kind === "picture" || round.kind === "closeup";
        const questions = isPhoto
            ? pictureQuestions(round.category, round.kind, round.prompt, round.items, round.lastNameCounts ?? false)
            : textQuestions(round.category, round.kind, round.prompt, round.items);
        for (const question of questions) {
            if (question.kind !== category.kind) category.kind = "mixed";
            category.questions.push(question);
        }
    }

    addKeyWords(categories);
    return categories;
}

export const categories = loadCategories();

export function listCategories(): CategoryInfo[] {

    const list: CategoryInfo[] = [];
    for (const category of categories.values()) {
        list.push({ id: category.id, name: category.name, kind: category.kind });
    }
    return list;
}

// Answers in the category that do not belong to this question
export function otherAnswers(categoryId: string, question: Question): string[] {

    const others: string[] = [];
    for (const other of categories.get(categoryId)!.questions) {
        if (other.id === question.id) continue;
        for (const answer of other.answers) {
            others.push(answer);
        }
    }
    return others;
}
