// Turns this screen into the TV: it opens a room, and everybody joins with their phone.

import { useState } from "react";
import { enter } from "./connection.ts";
import { codeLength, friendSizes, SizePicker } from "./JoinPages.tsx";
import { useMe } from "./me.ts";
import type { ClientMessage } from "../../shared/protocol.ts";

type Props = { busy: boolean; size: number; onSize: (size: number) => void; onBack: () => void };

export function TvPage({ busy, size, onSize, onBack }: Props) {
    const me = useMe();
    const [code, setCode] = useState("");
    const isComplete = code.trim().length === codeLength;

    // Nobody plays on a TV, so it doesn't have to ask for a name
    function show(message: ClientMessage): void {
        document.documentElement.requestFullscreen?.().catch(() => {});
        enter(me.name.trim() || "TV", me.color, message);
    }

    return (
        <div className="panel-page">
            <button type="button" className="back" onClick={onBack}>Back</button>
            <h2>Play on a TV</h2>
            <p>Open this page on a TV or a laptop. It shows the studio, and everybody plays on their own phone.</p>
            <SizePicker question="How big is the floor?" sizes={friendSizes} size={size} onSize={onSize} />
            <button className="button yellow big" disabled={busy} onClick={() => show({ type: "openTv", size: size })}>
                {busy ? "Connecting" : "Use this screen as the TV"}
            </button>
            <form className="field" onSubmit={(event) => { event.preventDefault(); show({ type: "watchRoom", code: code }); }}>
                <label htmlFor="code">Already in a room with friends?</label>
                <div className="code-row">
                    <input id="code" className="code-input" value={code} maxLength={codeLength} placeholder="ABCD" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                        onChange={(event) => setCode(event.target.value.toUpperCase())} />
                    <button className="button" disabled={busy || !isComplete}>Show it here</button>
                </div>
            </form>
        </div>
    );
}
