// Sound and microphone, always in the same corner. Lit = on, with a line through it = off.

import { setMuted, useMuted } from "./sound.ts";
import { turnVoiceOff, turnVoiceOn, useVoice, voiceSupported } from "./voice.ts";

export function MicIcon({ off = false }: { off?: boolean }) {
    return (
        <svg className="icon" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="12" y="3" width="8" height="15" rx="4" />
            <path d="M7 14v1a9 9 0 0 0 18 0v-1M16 24v5M11 29h10" />
            {off && <path d="M4 4l24 24" />}
        </svg>
    );
}

export function KeyboardIcon() {
    return (
        <svg className="icon" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="2" y="7" width="28" height="18" rx="3" />
            <path d="M8 13h.1M13.3 13h.1M18.6 13h.1M24 13h.1M10 19.5h12" />
        </svg>
    );
}

function SoundIcon({ off }: { off: boolean }) {
    return (
        <svg className="icon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M4 12v8h5l8 6V6l-8 6z" />
            {off ? <path d="M22 12l7 8M29 12l-7 8" /> : <path d="M21 12a6 6 0 0 1 0 8M25 8a12 12 0 0 1 0 16" />}
        </svg>
    );
}

export function ToolButtons() {
    const muted = useMuted();
    const voice = useVoice();
    // preventDefault keeps the keyboard of a phone open
    return (
        <>
            <div className="tools">
                <button type="button" className={"tool" + (muted ? "" : " on")} aria-label="Sound" aria-pressed={!muted}
                    onMouseDown={(event) => event.preventDefault()} onClick={() => setMuted(!muted)}>
                    <SoundIcon off={muted} />
                    <small>{muted ? "Sound off" : "Sound on"}</small>
                </button>
                {voiceSupported && (
                    <button type="button" className={"tool" + (voice.on ? " on" : "")} aria-label="Answer by talking" aria-pressed={voice.on}
                        onMouseDown={(event) => event.preventDefault()} onClick={voice.on ? turnVoiceOff : turnVoiceOn}>
                        <MicIcon off={!voice.on} />
                        <small>{voice.on ? "Mic on" : "Mic off"}</small>
                    </button>
                )}
            </div>
            {voice.problem !== "" && <p className="hint tool-problem" role="status">{voice.problem}</p>}
        </>
    );
}
