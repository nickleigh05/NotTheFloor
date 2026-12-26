// Small beeps made in the browser, no sound files needed.

let audio: AudioContext | null = null;

export function isMuted(): boolean {
    return localStorage.getItem("muted") === "yes";
}

export function setMuted(muted: boolean): void {
    localStorage.setItem("muted", muted ? "yes" : "no");
}

function beep(pitch: number, startsIn: number, length: number): void {
    const start = audio!.currentTime + startsIn;
    const tone = audio!.createOscillator();
    const volume = audio!.createGain();
    tone.type = "triangle";
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.2, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + length);
    tone.connect(volume).connect(audio!.destination);
    tone.start(start);
    tone.stop(start + length);
}

export function unlockSound(): void {
    if (isMuted()) return;
    audio = audio ?? new AudioContext();
    if (audio.state !== "running") audio.resume().catch(() => {});
}

export function playSound(name: "yourTurn" | "correct" | "wrong" | "tick"): void {
    if (isMuted()) return;
    audio = audio ?? new AudioContext();
    if (audio.state !== "running") {
        audio.resume().catch(() => {});     // browsers stay silent until the first click
    }
    if (name === "yourTurn") {
        beep(587, 0, 0.18);
        beep(880, 0.14, 0.35);
    }
    if (name === "correct") beep(1047, 0, 0.25);
    if (name === "tick") beep(1320, 0, 0.06);
    if (name === "wrong") beep(165, 0, 0.2);
}
