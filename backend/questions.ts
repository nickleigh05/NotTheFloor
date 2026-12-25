// Loads every category and hands out questions in random order.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pictureCategories } from "./content/pictureCategories.ts";
import { textCategories } from "./content/textCategories.ts";
import { cleanCredit, parsePictureLine, parseTextLine, removeVowels, scramble, splitAnswers } from "./content/parse.ts";
import type { CategoryInfo, QuestionKind } from "../shared/protocol.ts";

export type Question = {
    id: number;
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
    kind: QuestionKind;
    questions: Question[];
};

const imageFolder = join(import.meta.dirname, "content", "images");
const manifestPath = join(import.meta.dirname, "content", "images.json");

let nextQuestionId = 1;

function loadCategories(): Map<string, Category> {

    const categories = new Map<string, Category>();
    const images: Record<string, { file: string; credit: string }> = existsSync(manifestPath)
        ? JSON.parse(readFileSync(manifestPath, "utf8"))
        : {};

    for (const source of pictureCategories) {
        const kind = source.kind ?? "picture";
        const questions: Question[] = [];
        for (const line of source.items) {
            const parsed = parsePictureLine(line);
            const image = images[parsed.page];
            if (!image || !existsSync(join(imageFolder, image.file))) {
                continue;       // no photo, no question
            }
            const answers = parsed.answers.slice();
            if (source.lastNameCounts) {
                const words = parsed.answers[0].split(" ");
                answers.push(words[words.length - 1]);
            }
            questions.push({
                id: nextQuestionId++, kind: kind, prompt: source.prompt, clue: null,
                imageUrl: "/images/" + image.file, credit: cleanCredit(image.credit), answers: answers,
            });
        }
        if (questions.length > 0) {
            categories.set(source.id, { id: source.id, name: source.name, kind: kind, questions: questions });
        }
    }

    for (const source of textCategories) {
        const questions: Question[] = [];
        for (const line of source.items) {
            let clue = "";
            let answers = splitAnswers(line);
            if (source.kind === "scramble") {
                clue = scramble(answers[0]);
            } else if (source.kind === "vowels") {
                clue = removeVowels(answers[0]);
            } else {
                const parsed = parseTextLine(line);
                clue = parsed.clue;
                answers = parsed.answers;
            }
            questions.push({
                id: nextQuestionId++, kind: source.kind, prompt: source.prompt, clue: clue,
                imageUrl: null, credit: null, answers: answers,
            });
        }
        categories.set(source.id, { id: source.id, name: source.name, kind: source.kind, questions: questions });
    }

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

export function shuffle<T>(items: T[]): T[] {

    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = result[i];
        result[i] = result[j];
        result[j] = temp;
    }
    return result;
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

// A shuffled pile of questions. Reshuffles if a very long duel uses them all.
export class QuestionDeck {

    categoryId: string;
    pile: Question[] = [];

    constructor(categoryId: string) {
        this.categoryId = categoryId;
    }

    next(): Question {
        if (this.pile.length === 0) {
            this.pile = shuffle(categories.get(this.categoryId)!.questions);
        }
        return this.pile.pop()!;
    }
}
