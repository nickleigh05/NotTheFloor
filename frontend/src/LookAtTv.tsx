// What a phone shows while there is nothing to do on it.

import { showEverythingHere } from "./tv.ts";

export function LookAtTv() {
    return (
        <div className="look-at-tv">
            <svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 3h42v27H3zM15 37h18M24 30v7" /></svg>
            <p>Look at the TV</p>
            <button type="button" className="link" onClick={showEverythingHere}>Can't see it? Show everything here</button>
        </div>
    );
}
