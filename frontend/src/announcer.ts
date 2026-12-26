// The voice of the studio. The browser itself speaks, and one that can't just stays silent.

const speech = "speechSynthesis" in window ? window.speechSynthesis : null;

let line: SpeechSynthesisUtterance | null = null;       // Chrome loses a sentence that nobody holds on to
let unlocked = false;

export function say(text: string): void {
    if (!speech) return;
    stopTalking();
    line = new SpeechSynthesisUtterance(text);
    line.lang = "en-US";
    line.rate = 1.1;
    line.pitch = 0.9;
    // a voice on this computer starts faster, and the names don't leave it
    const english = speech.getVoices().filter((voice) => voice.lang.replace("_", "-").startsWith("en-US"));
    line.voice = english.find((voice) => voice.localService) ?? english[0] ?? null;
    speech.speak(line);
}

export function stopTalking(): void {
    if (speech && (speech.speaking || speech.pending)) speech.cancel();
}

// An iPhone only speaks later on when its first sentence came from a tap, so say nothing at the first one
export function unlockAnnouncer(): void {
    if (!speech || unlocked) return;
    unlocked = true;
    const silence = new SpeechSynthesisUtterance(" ");
    silence.volume = 0;
    speech.speak(silence);
}
