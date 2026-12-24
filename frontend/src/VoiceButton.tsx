import { turnVoiceOff, turnVoiceOn, useVoice, voiceSupported } from "./voice.ts";

export function VoiceButton({ className }: { className: string }) {
    const voice = useVoice();
    if (!voiceSupported) return null;
    return (
        <button type="button" className={className} aria-pressed={voice.on} onMouseDown={(event) => event.preventDefault()}
            onClick={voice.on ? turnVoiceOff : turnVoiceOn}>
            {voice.on ? "Turn microphone off" : "Turn microphone on"}
        </button>
    );
}
