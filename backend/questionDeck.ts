// Deals the questions of one duel.

import { categories, type Question } from "./questions.ts";
import { shuffle } from "./shuffle.ts";

const enoughForDuel = 20;       // a type with fewer answers than this would start repeating halfway

function countAnswers(questions: Question[]): number {
    return new Set(questions.map((question) => question.answers[0])).size;
}

// One duel is one type of question from start to finish: only photos, or only emojis, or only songs.
// Each type has its own prompt. Picks a random one, if possible one with enough questions these players never saw.
function pickType(categoryId: string, lastSeen: Map<string, number>): Question[] {
    const byType = new Map<string, Question[]>();
    for (const question of categories.get(categoryId)!.questions) {
        const type = question.kind + "|" + question.prompt;
        const group = byType.get(type) ?? [];
        group.push(question);
        byType.set(type, group);
    }

    const types = shuffle(Array.from(byType.values()));
    const bigEnough = types.filter((group) => countAnswers(group) >= enoughForDuel);
    const mostlyNew = bigEnough.filter((group) => countAnswers(group.filter((question) => !lastSeen.has(question.key))) >= enoughForDuel);
    if (mostlyNew.length > 0) return mostlyNew[0];
    if (bigEnough.length > 0) return bigEnough[0];
    return types.sort((a, b) => b.length - a.length)[0];
}

// The pile of questions for one duel. Questions these players never saw come first,
// after that the ones they saw longest ago.
export class QuestionDeck {

    categoryId: string;
    lastSeen: Map<string, number>;      // question key -> when, see getSeen in database.ts
    questions: Question[];              // all of the same type
    pile: Question[] = [];
    usedAnswers: string[] = [];

    constructor(categoryId: string, lastSeen: Map<string, number>) {
        this.categoryId = categoryId;
        this.lastSeen = lastSeen;
        this.questions = pickType(categoryId, lastSeen);
    }

    fillPile(): void {
        const all = shuffle(this.questions);
        const fresh = all.filter((question) => !this.lastSeen.has(question.key));
        const seen = all.filter((question) => this.lastSeen.has(question.key));
        seen.sort((a, b) => this.lastSeen.get(a.key)! - this.lastSeen.get(b.key)!);

        // the older half first, but shuffled, or an old duel would come back in exactly the same order
        const middle = Math.ceil(seen.length / 2);
        this.pile = fresh.concat(shuffle(seen.slice(0, middle)), shuffle(seen.slice(middle)));
        this.usedAnswers = [];
    }

    next(): Question {
        if (this.pile.length === 0) {
            this.fillPile();
        }
        // Cinderella can be the answer to several clues, but only one of those in the same duel
        let index = this.pile.findIndex((question) => !this.usedAnswers.includes(question.answers[0]));
        if (index === -1) index = 0;
        const question = this.pile.splice(index, 1)[0];
        this.usedAnswers.push(question.answers[0]);
        return question;
    }
}
