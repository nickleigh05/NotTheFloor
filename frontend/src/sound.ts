// Small beeps made in the browser, no sound files needed. The crowd, the music and the announcer are in ShowSounds.tsx.

import { load, save } from "./saved.ts";
import { createStore } from "./store.ts";

const store = createStore({ muted: load("muted") === "yes" });

export const useMuted = () => store.use().muted;

let audio: AudioContext | null = null;

export function isMuted(): boolean {
    return store.get().muted;
}

export function setMuted(muted: boolean): void {
    save("muted", muted ? "yes" : "no");
    store.set({ muted: muted });
}

function beep(speaker: AudioContext, pitch: number, startsIn: number, length: number): void {
    const start = speaker.currentTime + startsIn;
    const tone = speaker.createOscillator();
    const volume = speaker.createGain();
    tone.type = "triangle";
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.2, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + length);
    tone.connect(volume).connect(speaker.destination);
    tone.start(start);
    tone.stop(start + length);
}

// Browsers stay silent until the first tap or click, so this runs on every one of them
export function unlockSound(): AudioContext | null {
    if (isMuted() || !("AudioContext" in window)) return null;
    audio = audio ?? new AudioContext();
    if (audio.state !== "running") audio.resume().catch(() => {});
    return audio;
}

export function playSound(name: "yourTurn" | "correct" | "wrong" | "tick"): void {
    const speaker = unlockSound();
    if (!speaker) return;
    if (name === "yourTurn") {
        beep(speaker, 587, 0, 0.18);
        beep(speaker, 880, 0.14, 0.35);
    }
    if (name === "correct") beep(speaker, 1047, 0, 0.25);
    if (name === "tick") beep(speaker, 1320, 0, 0.06);
    if (name === "wrong") beep(speaker, 165, 0, 0.2);
}
