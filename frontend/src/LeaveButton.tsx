// The way out, looks the same on every screen: somebody walking out of a door.

import { useState } from "react";
import { send } from "./connection.ts";

function DoorIcon() {
    return (
        <svg className="door" viewBox="0 0 44 32" aria-hidden="true">
            <path d="M25 9V3h15v26H25v-6" />
            <circle cx="20" cy="7" r="3" />
            <path d="M19 12l-1 8M18 20l-5 8M18 20l4 3 1 6M19 13l-5 4M19 13l5 4" />
            <path d="M9 16H2M5 12.5L1.5 16 5 19.5" />
        </svg>
    );
}

type Props = {
    question?: string;          // what you lose by leaving. Without it you leave at once
    onLeave?: () => void;
};

export function LeaveButton({ question, onLeave }: Props) {
    const [asking, setAsking] = useState(false);
    const leave = onLeave ?? (() => send({ type: "leaveRoom" }));

    return (
        <div className="leave">
            <button type="button" className="leave-button" aria-expanded={question ? asking : undefined} onClick={question ? () => setAsking(!asking) : leave}>
                <DoorIcon />
                Leave
            </button>
            {asking && question && (
                <div className="leave-question" role="alertdialog" aria-label="Leave the game?">
                    <p><strong>Leave the game?</strong> {question}</p>
                    <div className="button-pair">
                        <button type="button" className="button dark" autoFocus onClick={() => setAsking(false)}>Stay</button>
                        <button type="button" className="button leave-yes" onClick={leave}>Yes, leave</button>
                    </div>
                </div>
            )}
        </div>
    );
}
