// Walking into the studio. One question at a time: who are you, then how do you want to play.

import { useEffect, useState } from "react";
import { enter, type Game } from "./connection.ts";
import { setMe, useMe } from "./me.ts";
import { StickFigure, Swatches } from "./StickFigure.tsx";
import { boardSizes } from "../../shared/protocol.ts";
import type { ClientMessage, PublicRoom } from "../../shared/protocol.ts";

type Row = { name: string; gamesWon: number; duelsWon: number };
type Page = "start" | "rooms" | "friends" | "rules";

const invitedTo = (new URLSearchParams(location.search).get("room") ?? "").toUpperCase();
const sizeNotes: Record<number, string> = { 4: "Quick", 9: "Normal", 16: "Long", 25: "Epic" };

export function HomeScreen({ game }: { game: Game }) {
    const me = useMe();
    const [page, setPage] = useState<Page>("start");
    const [nameMissing, setNameMissing] = useState(false);
    const [code, setCode] = useState("");
    const [size, setSize] = useState(9);
    const [leaders, setLeaders] = useState<Row[]>([]);
    const [rooms, setRooms] = useState<PublicRoom[]>([]);
    const busy = game.status === "connecting";

    useEffect(() => {
        fetch("/api/leaderboard")
            .then((response) => response.json())
            .then((rows: Row[]) => setLeaders(rows.filter((row) => row.duelsWon > 0).slice(0, 5)))
            .catch(() => {});       // the page works fine without it
    }, []);

    // the open rooms change all the time, so keep asking while somebody is looking
    useEffect(() => {
        function load(): void {
            if (document.hidden) return;
            fetch("/api/rooms").then((response) => response.json()).then(setRooms).catch(() => {});
        }
        load();
        const timer = setInterval(load, 2500);
        return () => clearInterval(timer);
    }, []);

    function hasName(): boolean {
        if (me.name.trim() !== "") return true;
        setNameMissing(true);
        document.getElementById("name")?.focus();
        return false;
    }

    function go(message: ClientMessage): void {
        if (hasName()) enter(me.name.trim(), me.color, message);
    }

    const back = <button type="button" className="back" onClick={() => setPage("start")}>Back</button>;

    const sizePicker = (question: string) => (
        <fieldset className="field sizes">
            <legend>{question}</legend>
            <div className="size-row">
                {boardSizes.map((option) => (
                    <label key={option} className="size">
                        <input type="radio" name="size" checked={size === option} onChange={() => setSize(option)} />
                        <span className="size-grid" style={{ gridTemplateColumns: "repeat(" + Math.sqrt(option) + ", 1fr)" }}>
                            {Array.from({ length: option }, (_, square) => <i key={square} />)}
                        </span>
                        <span>{option} players</span>
                        <small>{sizeNotes[option]}</small>
                    </label>
                ))}
            </div>
        </fieldset>
    );

    return (
        <main className="hud home">
            <h1 className="visually-hidden">Not the Floor</h1>
            <div className="view" />
            <div className="home-panel">
                {page === "start" && (
                    <form className="panel-page" onSubmit={(event) => { event.preventDefault(); go(invitedTo ? { type: "joinRoom", code: invitedTo } : { type: "quickPlay" }); }}>
                        <h2>{invitedTo ? "You're invited to room " + invitedTo : "Step onto the floor"}</h2>
                        <div className="field">
                            <label htmlFor="name">Your name</label>
                            <input id="name" value={me.name} maxLength={20} autoComplete="nickname" aria-invalid={nameMissing} aria-describedby="name-hint"
                                onChange={(event) => { setMe(event.target.value, me.color); setNameMissing(false); }} />
                            {nameMissing && <p id="name-hint" className="problem">Type a name first, so rivals know who beat them.</p>}
                        </div>
                        <div className="field">
                            <p>Your color</p>
                            <Swatches chosen={me.color} taken={[]} onChoose={(color) => setMe(me.name, color)} />
                        </div>
                        <button className="button yellow big" disabled={busy}>{busy ? "Connecting" : invitedTo ? "Join room " + invitedTo : "Play now"}</button>
                        <button type="button" className="button big" disabled={busy} onClick={() => { if (hasName()) setPage("rooms"); }}>
                            Public rooms{rooms.length > 0 && <small> {rooms.length} open</small>}
                        </button>
                        <button type="button" className="button big" disabled={busy} onClick={() => { if (hasName()) setPage("friends"); }}>Play with friends</button>
                        <button type="button" className="link" onClick={() => setPage("rules")}>How to play</button>
                    </form>
                )}

                {page === "rooms" && (
                    <div className="panel-page">
                        {back}
                        <h2>Public rooms</h2>
                        {rooms.length === 0
                            ? <p className="hint">Nobody is waiting right now. Open a room and other people see it here.</p>
                            : <ul className="rooms">
                                {rooms.map((room) => (
                                    <li key={room.code}>
                                        <button className="room" disabled={busy} onClick={() => go({ type: "joinRoom", code: room.code })}>
                                            <span>
                                                <strong>{room.hostName}'s room</strong>
                                                <small>{room.players} of {room.size} players{room.startsInMs === null ? "" : ", starts in " + Math.ceil(room.startsInMs / 1000) + " sec"}</small>
                                            </span>
                                            <b>Join</b>
                                        </button>
                                    </li>
                                ))}
                            </ul>}
                        {sizePicker("Open your own. How big is the floor?")}
                        <button className="button yellow big" disabled={busy} onClick={() => go({ type: "createRoom", size: size, isPublic: true })}>
                            {busy ? "Connecting" : "Open a public room"}
                        </button>
                        <p className="hint">Everybody can see your name and join. Bots fill the squares that stay empty.</p>
                    </div>
                )}

                {page === "friends" && (
                    <div className="panel-page">
                        {back}
                        <h2>Play with friends</h2>
                        <form className="field" onSubmit={(event) => { event.preventDefault(); go({ type: "joinRoom", code: code }); }}>
                            <label htmlFor="code">Got a room code?</label>
                            <div className="code-row">
                                <input id="code" className="code-input" value={code} maxLength={4} placeholder="ABCD" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                                    onChange={(event) => setCode(event.target.value.toUpperCase())} />
                                <button className={"button" + (code.trim().length === 4 ? " yellow" : "")} disabled={busy || code.trim().length !== 4}>Join</button>
                            </div>
                        </form>
                        {sizePicker("Or make a room. How big is the floor?")}
                        <button className="button yellow big" disabled={busy} onClick={() => go({ type: "createRoom", size: size, isPublic: false })}>
                            {busy ? "Connecting" : "Make a room"}
                        </button>
                        <p className="hint">You get a link to share. Bots fill the squares your friends leave empty.</p>
                    </div>
                )}

                {page === "rules" && (
                    <div className="panel-page">
                        {back}
                        <h2>How to play</h2>
                        <ol className="rules">
                            <li><StickFigure color={me.color} /><p><strong>You stand on the floor</strong> with the category you know best. So does everybody else.</p></li>
                            <li><i className="rule-square" /><p><strong>Your square turns yellow?</strong> You're up. Challenge a neighbor and duel in their category.</p></li>
                            <li><b className="rule-clock">45</b><p><strong>Each of you gets 45 seconds.</strong> Say or type the answer, and your rival's clock runs instead of yours. Don't know it? Skip, and the next one comes after 3 seconds.</p></li>
                            <li><i className="rule-square blue" /><p><strong>Out of time means out of the game.</strong> The winner takes your squares. Own the whole floor to win.</p></li>
                        </ol>
                        {leaders.length > 0 && (
                            <>
                                <h2>Top players</h2>
                                <table className="leaders">
                                    <thead><tr><th>Name</th><th>Floors won</th><th>Duels won</th></tr></thead>
                                    <tbody>
                                        {leaders.map((row, index) => (
                                            <tr key={index}><td>{row.name}</td><td>{row.gamesWon}</td><td>{row.duelsWon}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}
                    </div>
                )}
            </div>
        </main>
    );
}
