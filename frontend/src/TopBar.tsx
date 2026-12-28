// The top of every screen in a game: what this is about, and the way out.

import { LeaveButton } from "./LeaveButton.tsx";

type Props = { label: string; text: string; question?: string; onLeave?: () => void };

export function TopBar({ label, text, question, onLeave }: Props) {
    return (
        <div className="topbar">
            <p className="topbar-text"><small>{label}</small> <strong>{text}</strong></p>
            <LeaveButton question={question} onLeave={onLeave} />
        </div>
    );
}
