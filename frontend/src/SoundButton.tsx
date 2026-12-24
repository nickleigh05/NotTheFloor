import { useState } from "react";
import { isMuted, setMuted } from "./sound.ts";

export function SoundButton() {
    const [muted, setMutedState] = useState(isMuted());

    function toggle(): void {
        setMuted(!muted);
        setMutedState(!muted);
    }

    return (
        <button type="button" className="sound" onMouseDown={(event) => event.preventDefault()} onClick={toggle}>
            {muted ? "Turn sound on" : "Turn sound off"}
        </button>
    );
}
