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
    heard: string;              // what was said since the question appeared
    problem: string;
};

let voice: Voice = { on: voiceSupported && localStorage.getItem("voice") === "on", listening: false, heard: "", problem: "" };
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

// Everything before this point was said during an earlier question
let firstResult = 0;
let wordsToSkip = 0;
let results: SpeechEvent["results"] | null = null;

function wordsOf(text: string): string[] {
    return text.trim().split(/\s+/).filter((word) => word !== "");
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
    firstResult = 0;
    wordsToSkip = 0;
    results = null;

    current.lang = "en-US";
    current.continuous = true;
    current.interimResults = true;
    current.maxAlternatives = 5;

    current.onstart = () => {
        if (onHeard) update({ listening: true, problem: "" });
        else current.stop();        // it was only started to ask for permission
    };
    current.onresult = (event) => {
        results = event.results;
        for (let i = Math.max(event.resultIndex, firstResult); i < event.results.length; i++) {
            const result = event.results[i];
            const heard: string[] = [];
            for (let j = 0; j < result.length; j++) {
                const words = wordsOf(result[j].transcript);
                const fresh = i === firstResult ? words.slice(wordsToSkip) : words;
                if (fresh.length > 0) heard.push(fresh.join(" "));
            }
            if (heard.length === 0) continue;
            update({ heard: heard[0] });
            if (onHeard) onHeard(heard, result.isFinal);
        }
    };
    current.onerror = (event) => {
        const problem = problemText(event.error);
        if (problem !== "") update({ on: false, problem: problem });
    };
    // browsers stop by themselves after a silence, so start again as long as the duel goes on
    current.onend = () => {
        recognizer = null;
        update({ listening: false });
        if (voice.on && onHeard) restartTimer = window.setTimeout(start, 200);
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
    update({ listening: false, heard: "" });
    if (recognizer) recognizer.abort();
}

// A new question: whatever was said before it does not count
export function forgetHeard(): void {
    if (results && results.length > 0) {
        const last = results[results.length - 1];
        firstResult = last.isFinal ? results.length : results.length - 1;
        wordsToSkip = last.isFinal ? 0 : wordsOf(last[0].transcript).length;
    }
    if (voice.heard !== "") update({ heard: "" });
}
