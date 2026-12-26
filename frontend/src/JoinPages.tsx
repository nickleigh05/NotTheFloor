// The two ways to pick your own room: one of the public rooms, or one with friends.

import { useState } from "react";
import { boardSizes, duelSize, type ClientMessage, type PublicRoom } from "../../shared/protocol.ts";

export const codeLength = 4;
export const friendSizes = [duelSize].concat(boardSizes);
const sizeNotes: Record<number, string> = { [duelSize]: "One duel", 4: "Quick", 9: "Normal", 16: "Long", 25: "Epic" };

type SizePickerProps = { question: string; sizes: number[]; size: number; onSize: (size: number) => void };

export function SizePicker({ question, sizes, size, onSize }: SizePickerProps) {
    return (
        <fieldset className="field sizes">
            <legend>{question}</legend>
            <div className="size-row">
                {sizes.map((option) => (
                    <label key={option} className="size">
                        <input type="radio" name="size" checked={size === option} onChange={() => onSize(option)} />
                        <span className="size-grid" style={{ gridTemplateColumns: "repeat(" + Math.ceil(Math.sqrt(option)) + ", 1fr)" }}>
                            {Array.from({ length: option }, (_, square) => <i key={square} />)}
                        </span>
                        <span>{option} players</span>
                        <small>{sizeNotes[option]}</small>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

type PageProps = {
    busy: boolean;
    size: number;
    onSize: (size: number) => void;
    onGo: (message: ClientMessage) => void;
    onBack: () => void;
};

export function RoomsPage({ rooms, busy, size: chosen, onSize, onGo, onBack }: PageProps & { rooms: PublicRoom[] }) {
    const size = boardSizes.includes(chosen) ? chosen : 9;      // a duel is only for friends here, strangers have their own button
    return (
        <div className="panel-page">
            <button type="button" className="back" onClick={onBack}>Back</button>
            <h2>Public rooms</h2>
            {rooms.length === 0
                ? <p className="hint">Nobody is waiting right now. Open a room and other people see it here.</p>
                : <ul className="rooms">
                    {rooms.map((room) => (
                        <li key={room.code}>
                            <button className="room" disabled={busy} onClick={() => onGo({ type: "joinRoom", code: room.code })}>
                                <span>
                                    <strong>{room.hostName}'s room</strong>
                                    <small>{room.players} of {room.size} players{room.startsInMs === null ? "" : ", starts in " + Math.ceil(room.startsInMs / 1000) + " sec"}</small>
                                </span>
                                <b>Join</b>
                            </button>
                        </li>
                    ))}
                </ul>}
            <SizePicker question="Open your own. How big is the floor?" sizes={boardSizes} size={size} onSize={onSize} />
            <button className="button yellow big" disabled={busy} onClick={() => onGo({ type: "createRoom", size: size, isPublic: true })}>
                {busy ? "Connecting" : "Open a public room"}
            </button>
            <p className="hint">Everybody can see your name and join. Bots fill the squares that stay empty.</p>
        </div>
    );
}

export function FriendsPage({ busy, size, onSize, onGo, onBack, onTv }: PageProps & { onTv: () => void }) {
    const [code, setCode] = useState("");
    const isComplete = code.trim().length === codeLength;
    return (
        <div className="panel-page">
            <button type="button" className="back" onClick={onBack}>Back</button>
            <h2>Play with friends</h2>
            <form className="field" onSubmit={(event) => { event.preventDefault(); onGo({ type: "joinRoom", code: code }); }}>
                <label htmlFor="code">Got a room code?</label>
                <div className="code-row">
                    <input id="code" className="code-input" value={code} maxLength={codeLength} placeholder="ABCD" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                        onChange={(event) => setCode(event.target.value.toUpperCase())} />
                    <button className={"button" + (isComplete ? " yellow" : "")} disabled={busy || !isComplete}>Join</button>
                </div>
            </form>
            <SizePicker question="Or make a room. How big is the floor?" sizes={friendSizes} size={size} onSize={onSize} />
            <button className="button yellow big" disabled={busy} onClick={() => onGo({ type: "createRoom", size: size, isPublic: false })}>
                {busy ? "Connecting" : "Make a room"}
            </button>
            <p className="hint">You get a link to share. Bots fill the squares your friends leave empty.</p>
            <button type="button" className="link" onClick={onTv}>All in one room? Play on a TV</button>
        </div>
    );
}
