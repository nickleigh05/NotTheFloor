// Answering out loud. The browser turns speech into text (Chrome, Edge and Safari can, Firefox cannot).
// We listen for the whole duel, because starting the microphone takes a moment you don't have on your turn.

import { useSyncExternalStore } from "react";

// TypeScript does not know this browser feature yet, so this describes the parts we use
type Alternative = { transcript: string };
type Result = { length: number; isFinal: boolean; [index: number]: Alternative };
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: Result } };
type Recognizer = {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    onstart: () => void;
    onresult: (event: SpeechEvent) => void;
    onerror: (event: { error: string }) => void;
    onend: () => void;
    start: () => void;
    stop: () => void;
    abort: () => void;
};
type Browser = { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };

const browser = window as unknown as Browser;
const SpeechRecognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
export const voiceSupported = SpeechRecognizer !== undefined;

export type Voice = {
    on: boolean;                // the player wants to use the microphone
    listening: boolean;         // it is really hearing us right now
    heard: string;              // what you are saying right now
    holding: boolean;           // the talk button is down
    problem: string;
};

let voice: Voice = { on: voiceSupported && localStorage.getItem("voice") === "on", listening: false, heard: "", holding: false, problem: "" };
const listeners = new Set<() => void>();

function update(changes: Partial<Voice>): void {
    voice = Object.assign({}, voice, changes);
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function useVoice(): Voice {
    return useSyncExternalStore(subscribe, () => voice);
}

type OnHeard = (heard: string[], isFinal: boolean) => void;

let recognizer: Recognizer | null = null;
let onHeard: OnHeard | null = null;     // set while a duel wants to listen
let restartTimer = 0;

const quietMs = 700;            // the text didn't change for this long: you stopped talking. Browsers take much longer to decide that

let latest: SpeechEvent["results"] | null = null;
let oldWords: string[] = [];        // said before this question
let judgedWords: string[] = [];     // already sent as a finished guess, so don't send them again
let holding = false;                // the talk button is down
let quietTimer = 0;
let startedAt = 0;

function wordsOf(text: string): string[] {
    return text.trim().split(/\s+/).filter((word) => word !== "");
}

// The browser hands over speech in pieces ("golden", "retriever"), so glue them together
function allWords(): string[] {
    const words: string[] = [];
    for (let i = 0; latest && i < latest.length; i++) {
        for (const word of wordsOf(latest[i][0].transcript)) words.push(word);
    }
    return words;
}

// The browser sometimes changes its mind about earlier words, so only skip words that are still the same
function wordsAfter(words: string[], skip: string[]): string[] {
    const plain = (word: string) => word.toLowerCase().replace(/[.,!?]/g, "");      // "pass" can become "Pass."
    let same = 0;
    while (same < skip.length && same < words.length && plain(words[same]) === plain(skip[same])) same++;
    return words.slice(same);
}

// Other things the last piece may have been: "tie girl" or "tiger"
function otherGuesses(): string[] {
    const guesses: string[] = [];
    if (!latest || latest.length === 0) return guesses;
    const piece = latest[latest.length - 1];
    for (let i = 1; i < piece.length; i++) guesses.push(piece[i].transcript);
    return guesses;
}

// You stopped talking: what you said counts as a guess, or as "pass"
function finishSentence(): void {
    clearTimeout(quietTimer);
    const words = allWords();
    const fresh = wordsAfter(words, judgedWords);
    judgedWords = words;
    if (fresh.length === 0) return;
    update({ heard: "" });
    if (onHeard) onHeard([fresh.join(" ")].concat(otherGuesses()), true);
}

function problemText(error: string): string {
    if (!window.isSecureContext) return "The microphone only works on a secure (https) address. You can still type.";
    if (error === "not-allowed" || error === "service-not-allowed") return "Your browser blocks the microphone for this page. Allow it next to the address, or type.";
    if (error === "audio-capture") return "No microphone found. You can still type.";
    if (error === "network") return "This browser can't reach its speech service. Try Chrome, Edge or Safari, or type.";
    return "";      // silence and the like, we just keep listening
}

function start(): void {
    clearTimeout(restartTimer);
    if (!SpeechRecognizer || recognizer) return;

    const current = new SpeechRecognizer();
    recognizer = current;
    latest = null;
    oldWords = [];
    judgedWords = [];
    startedAt = performance.now();

    current.lang = "en-US";
    current.continuous = true;
    current.interimResults = true;
    current.maxAlternatives = 5;

    current.onstart = () => {
        if (onHeard) update({ listening: true, problem: "" });
        else current.stop();        // it was only started to ask for permission
    };
    current.onresult = (event) => {
        if (recognizer !== current) return;
        latest = event.results;
        const words = allWords();
        const fresh = wordsAfter(words, judgedWords);
        if (fresh.length === 0) return;
        update({ heard: fresh.join(" ") });

        // a right answer counts at once, even in the middle of a sentence
        const sinceQuestion = wordsAfter(words, oldWords).join(" ");
        if (onHeard) onHeard([sinceQuestion].concat(otherGuesses()), false);

        clearTimeout(quietTimer);
        if (holding) return;        // the button decides when you are done
        if (event.results[event.results.length - 1].isFinal) finishSentence();
        else quietTimer = window.setTimeout(finishSentence, quietMs);
    };
    current.onerror = (event) => {
        const problem = problemText(event.error);
        if (problem !== "") update({ on: false, problem: problem });
    };
    // Browsers stop by themselves after a silence. Start again right away, because until then we are deaf
    current.onend = () => {
        finishSentence();
        recognizer = null;
        update({ listening: false });
        if (!voice.on || !onHeard) return;
        const brokeAtOnce = performance.now() - startedAt < 300;
        if (brokeAtOnce) restartTimer = window.setTimeout(start, 500);
        else start();
    };
    current.start();
}

export function turnVoiceOn(): void {
    localStorage.setItem("voice", "on");
    update({ on: true, problem: "" });
    start();        // makes the browser ask for permission now, not in the middle of a duel
}

export function turnVoiceOff(): void {
    localStorage.setItem("voice", "off");
    update({ on: false, heard: "", problem: "" });
    if (recognizer) recognizer.abort();
}

export function startListening(callback: OnHeard): void {
    onHeard = callback;
    if (recognizer) update({ listening: true });
    else start();
}

export function stopListening(): void {
    onHeard = null;
    clearTimeout(restartTimer);
    clearTimeout(quietTimer);
    holding = false;
    update({ listening: false, heard: "", holding: false });
    if (recognizer) recognizer.abort();
}

// A new question: whatever was said before it does not count
export function forgetHeard(): void {
    clearTimeout(quietTimer);
    oldWords = allWords();
    judgedWords = oldWords;
    if (voice.heard !== "") update({ heard: "" });
}

// Your turn is over: throw the old words away and be ready with a clean start for your next one
export function startFresh(): void {
    if (!latest || !recognizer) return forgetHeard();
    clearTimeout(quietTimer);
    latest = null;
    recognizer.abort();
}

// Pressing the talk button starts a clean answer, without what you mumbled before
export function holdToTalk(): void {
    forgetHeard();
    holding = true;
    update({ holding: true });
}

// Letting go means "that was my answer". Stopping makes the browser give its last words now instead of after a silence
export function letGo(): void {
    if (!holding) return;
    holding = false;
    update({ holding: false });
    if (recognizer) recognizer.stop();
}
