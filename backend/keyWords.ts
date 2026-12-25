// Finds the one word that gives an answer away: "proboscis" is enough for "Proboscis monkey".
// Such a word is rare, fits only one answer in the category, and isn't already in the question.

import { bigWords, normalize, toKey } from "./answers.ts";
import type { Category } from "./questions.ts";

// These want every word, or the rest is too easy to guess
const wholeAnswerOnly = ["rhyme-time", "abbreviations"];

// Rare in our answers, but too neutral to prove that you know it
const neutralWords = new Set((
    "above activity advance afternoon against alone america american among angry annual anything attack attendant autumn baking balance beautiful "
    + "becomes before beach blocks bounce border brain breakfast breath burning cabin canada carbon center chemical child children childrens climbing coast "
    + "collector columns contact container control count counting county couch cover covered creation creature cross crossing cutting deadly deaths "
    + "delight delights direction disposable dollar dress dressing effect electrical ending enemy evening event every family factory fashion female fifth field fighters final finding "
    + "first flakes footed force forget frozen fruits funny future generation glass globe grass greatest hands heads hearing horror hunter hunters independence "
    + "inside international italian japanese judgment kingdom languages large later laundry leading leather leaves length lesson letter letters light living "
    + "machine maker master maybe measure media meter meters michael middle might minds mixed mothers mouth moving musical natural needle needles nights noise normal north northern notre "
    + "operating orange order origin original parking party passage phone photo physical picture piece pieces place planet plants plate players pocket pointer possible "
    + "power private project properties purple quiet reader ready really resident rising round rowing running russian saving scary scene scientist seasons sense "
    + "serve service services sheet shell short signs singing sister sitting sixth skating sleep smoke snowy social something sound spanish speech speed "
    + "spirit split square stand starting station steps sticky still stone stones stranger strike string strip sugar summer summers sunday sunset "
    + "talking things three times track traffic trying turning uneven units united upside utility visual voice voices walking washing watching water watering "
    + "weekend winter without woman women worker world wrapping young"
).split(" "));

export function addKeyWords(categories: Map<string, Category>): void {

    // word -> the different answers it is in, over all categories
    const everywhere = new Map<string, Set<string>>();
    for (const category of categories.values()) {
        for (const question of category.questions) collect(everywhere, question.answers[0], question.answers[0]);
    }

    for (const category of categories.values()) {
        if (wholeAnswerOnly.includes(category.id)) continue;

        const here = new Map<string, Set<string>>();
        for (const question of category.questions) {
            for (const answer of question.answers) collect(here, answer, question.answers[0]);
        }

        for (const question of category.questions) {
            const words = bigWords(question.answers[0]);
            if (words.length < 2) continue;
            const given = bigWords((question.clue ?? "") + " " + question.prompt).map(toKey);
            for (const word of words) {
                if (word.length < 5 || neutralWords.has(word) || given.includes(toKey(word))) continue;
                if (everywhere.get(toKey(word))!.size > 2 || here.get(toKey(word))!.size > 1) continue;
                if (!question.answers.some((answer) => normalize(answer) === word)) question.answers.push(word);
            }
        }
    }
}

function collect(answersWith: Map<string, Set<string>>, text: string, answer: string): void {
    for (const word of bigWords(text).map(toKey)) {     // toKey, so "marble" and "marbles" are the same word
        if (!answersWith.has(word)) answersWith.set(word, new Set());
        answersWith.get(word)!.add(normalize(answer));
    }
}
