import { setMuted, useMuted } from "./sound.ts";

export function SoundButton() {
    const muted = useMuted();
    return (
        <button type="button" className="link" onMouseDown={(event) => event.preventDefault()} onClick={() => setMuted(!muted)}>
            {muted ? "Turn sound on" : "Turn sound off"}
        </button>
    );
}
