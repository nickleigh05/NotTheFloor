// Decides if a guess is right. Forgiving about typos, capitals, accents and punctuation.

export type GuessResult = "correct" | "close" | "wrong";

// Real words that are one or two letters away from an answer but mean something else.
const notTypos = ["austria", "mouse", "cow", "viola"];

// Comparing long texts takes long, and somebody could freeze the server with them
const longestGuess = 80;        // letters. The longest answer has about 40
const mostSpokenWords = 20;     // the last ones count

// "It's a Golden-Retriever!" -> "golden retriever"
export function normalize(text: string): string {

    return dropFiller(text
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")    // é -> e
        .replace(/&/g, " and ")
        .replace(/['’.]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim());
}

// From the front, more than once if needed ("um is it a lion")
function dropFiller(text: string): string {

    let result = text;
    const filler = /^(um|uh|is it|its|it is|i think|thats|that is|a|an|the) /;
    while (filler.test(result)) {
        result = result.replace(filler, "");
    }

    return result;
}

const numberWords: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

// What the microphone often makes of a short number
const soundsLikeNumber: Record<string, string> = { won: "1", to: "2", too: "2", for: "4", ate: "8" };

function isNumber(answer: string): boolean {
    return /^[0-9]+$/.test(answer);
}

// "maybe twenty four" -> "maybe 24". Expects normalized text.
function numbersToDigits(text: string): string {

    if (Object.hasOwn(soundsLikeNumber, text)) return soundsLikeNumber[text];

    const result: string[] = [];
    let total = -1;         // the number being read, -1 = none
    let room = 0;           // what can still be added: after "twenty" less than 10, after "hundred" less than 100

    for (const word of text.split(" ")) {
        const value = Object.hasOwn(numberWords, word) ? numberWords[word] : undefined;     // not "constructor", which every object has
        if (value !== undefined) {
            if (total !== -1 && value > 0 && value < room) {
                total += value;
            } else {
                if (total !== -1) result.push(String(total));
                total = value;
            }
            room = value >= 20 ? 10 : 0;
        } else if (word === "hundred") {
            total = total === -1 ? 100 : total * 100;
            room = 100;
        } else if (word === "and" && room === 100) {
            continue;       // "two hundred and six"
        } else {
            if (total !== -1) result.push(String(total));
            total = -1;
            room = 0;
            result.push(word);
        }
    }
    if (total !== -1) result.push(String(total));
    return result.join(" ");
}

// Form used for comparing: no spaces and no plural s, so "kitkats" equals "Kit Kat"
export function toKey(text: string): string {
    return joinWords(normalize(text));
}

function joinWords(normalized: string): string {

    const joined = normalized.replace(/ /g, "");
    if (joined.length >= 4 && joined.endsWith("s")) {
        return joined.slice(0, -1);
    }
    return joined;
}

// Our own answers are compared thousands of times, so remember their key and words. Never use this for a guess,
// strangers could fill the memory with those
type Prepared = { key: string; wordKeys: string[] };
const prepared = new Map<string, Prepared>();

function prepare(answer: string): Prepared {
    const known = prepared.get(answer);
    if (known) return known;
    const fresh = { key: toKey(answer), wordKeys: bigWords(answer).map(toKey) };
    prepared.set(answer, fresh);
    return fresh;
}

// How many typos separate two words. Adding, removing, changing or swapping letters each count as one.
function countTypos(a: string, b: string): number {

    const table: number[][] = [];

    for (let i = 0; i <= a.length; i++) {
        table.push([i]);
        for (let j = 1; j <= b.length; j++) {
            if (i === 0) {
                table[i][j] = j;
                continue;
            }
            const change = a[i - 1] === b[j - 1] ? 0 : 1;
            let best = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + change);
            const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
            if (swapped) {
                best = Math.min(best, table[i - 2][j - 2] + 1);
            }
            table[i][j] = best;
        }
    }

    return table[a.length][b.length];
}

// Longer answers allow more typos. Numbers must be exact.
function allowedTypos(answer: string): number {

    if (/[0-9]/.test(answer) || answer.length <= 3) return 0;
    if (answer.length <= 7) return 1;
    if (answer.length <= 10) return 2;
    if (answer.length <= 15) return 3;
    return Math.min(6, Math.floor(answer.length / 4));
}

const smallWords = new Set("the a an of and in on to for with at by from is it i you my your as or".split(" "));

// The words that matter: "The Lord of the Rings" -> ["lord", "rings"]
export function bigWords(text: string): string[] {
    return normalize(text).split(" ").filter((word) => word !== "" && !smallWords.has(word));
}

function isSameWord(guessKey: string, wordKey: string): boolean {
    if (guessKey === wordKey) return true;
    if (wordKey.length <= 5 && guessKey[0] !== wordKey[0]) return false;
    const allowed = allowedTypos(wordKey);
    if (Math.abs(guessKey.length - wordKey.length) > allowed) return false;     // every letter too many is a typo already
    return !notTypos.includes(guessKey) && countTypos(guessKey, wordKey) <= allowed;
}

// Two or more words of a longer answer, in any order: "chocolate cookie" for "Chocolate chip cookie".
// Every word has to be in the answer, or "New York Jets" would count for "New York Giants".
function isPartOf(guessKeys: string[], answer: string): boolean {
    const left = prepare(answer).wordKeys.slice();
    if (guessKeys.length < 2 || guessKeys.length > left.length) return false;
    for (const word of guessKeys) {
        const found = left.findIndex((candidate) => isSameWord(word, candidate));
        if (found === -1) return false;
        left.splice(found, 1);
    }
    return true;
}

// otherAnswers = every other answer in the category. If the guess fits one of those better
// (say "Black widow" when the picture is something else) it is a wrong answer, not a typo.
export function checkGuess(guess: string, accepted: string[], otherAnswers: string[]): GuessResult {

    const guessKey = toKey(guess);
    if (guessKey === "" || guessKey.length > longestGuess) {
        return "wrong";
    }

    let bestTypos = Infinity;
    let isTypo = false;
    let isClose = false;

    for (const answer of accepted) {
        const answerKey = prepare(answer).key;
        if (guessKey === answerKey) {
            return "correct";
        }
        if (isNumber(answer) && numbersToDigits(normalize(guess)) === answer) {
            return "correct";
        }
        const typos = countTypos(guessKey, answerKey);
        const sameStart = guessKey[0] === answerKey[0];
        const shortAnswer = answerKey.length <= 5;
        if (typos <= allowedTypos(answerKey) && (sameStart || !shortAnswer)) {
            isTypo = true;
        }
        bestTypos = Math.min(bestTypos, typos);
        if (answerKey.length >= 5 && typos <= 3) {
            isClose = true;         // "so close" makes no sense for very short answers
        }
    }

    if (notTypos.includes(guessKey)) {
        return "wrong";
    }

    // "blood cells" fits both the red and the white ones, so that isn't enough
    const guessWords = bigWords(guess).map(toKey);
    if (accepted.some((answer) => isPartOf(guessWords, answer))) {
        const acceptedKeys = accepted.map((answer) => prepare(answer).key);
        const fitsAnother = otherAnswers.some((other) => !acceptedKeys.includes(prepare(other).key) && isPartOf(guessWords, other));
        return fitsAnother ? "wrong" : "correct";
    }

    if (!isTypo && !isClose) return "wrong";        // far off, so no need to compare it with the whole category

    for (const other of otherAnswers) {
        const otherKey = prepare(other).key;
        // every letter too many is a typo already, so this one can't be better
        if (Math.abs(guessKey.length - otherKey.length) >= bestTypos) continue;
        if (countTypos(guessKey, otherKey) < bestTypos) {
            return "wrong";
        }
    }

    if (isTypo) return "correct";
    return isClose && guessKey.length >= 4 ? "close" : "wrong";
}

// Several guesses for one question. Best result wins.
export function checkGuesses(guesses: string[], accepted: string[], otherAnswers: string[]): GuessResult {

    let best: GuessResult = "wrong";
    for (const guess of guesses) {
        const result = checkGuess(guess, accepted, otherAnswers);
        if (result === "correct") return "correct";
        if (result === "close") best = "close";
    }
    return best;
}

export type SpeechResult = { result: GuessResult; text: string };

// People talk around the answer: "um lion, no wait, tiger". So besides the whole sentence we look at every
// group of words in it. Those must match exactly, or "I've got it" would count as a typo of "goat".
export function checkSpeech(heard: string[], accepted: string[], otherAnswers: string[]): SpeechResult {

    const acceptedKeys = accepted.map((answer) => prepare(answer).key);
    let best: GuessResult = "wrong";
    for (const sentence of heard) {
        const result = checkGuess(sentence, accepted, otherAnswers);
        if (result === "close") best = "close";
        if (result === "correct") {
            return { result: "correct", text: sentence };
        }
        // for a number, "twenty four" has to become 24 first, or it would also count as 4
        const text = isNumber(accepted[0]) ? numbersToDigits(normalize(sentence)) : normalize(sentence);
        const words = text.split(" ").slice(-mostSpokenWords);
        for (let start = 0; start < words.length; start++) {
            for (let end = start + 1; end <= words.length; end++) {
                const part = words.slice(start, end).join(" ");
                if (acceptedKeys.includes(joinWords(dropFiller(part)))) {     // toKey, without cleaning the same words 200 times
                    return { result: "correct", text: part };
                }
            }
        }
    }
    return { result: best, text: heard[0] };
}

export function saidPass(heard: string[]): boolean {
    return / (pass|skip)$/.test(" " + normalize(heard[0]));
}
