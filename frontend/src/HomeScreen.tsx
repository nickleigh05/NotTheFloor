import { useEffect, useState } from "react";
import { enter, savedName, type Game } from "./connection.ts";
import { boardSizes } from "../../shared/protocol.ts";
import type { ClientMessage } from "../../shared/protocol.ts";

type Row = { name: string; gamesWon: number; duelsWon: number };

const invitedTo = new URLSearchParams(location.search).get("room") ?? "";

// The name, painted on the floor. Dots are empty squares.
const floorRows = [".........", "...NOT...", "...THE...", "..FLOOR.."];

export function HomeScreen({ game }: { game: Game }) {
    const [name, setName] = useState(savedName());
    const [nameMissing, setNameMissing] = useState(false);
    const [code, setCode] = useState(invitedTo);
    const [size, setSize] = useState(9);
    const [leaders, setLeaders] = useState<Row[]>([]);

    useEffect(() => {
        fetch("/api/leaderboard")
            .then((response) => response.json())
            .then((rows: Row[]) => setLeaders(rows.filter((row) => row.duelsWon > 0).slice(0, 5)))
            .catch(() => {});       // the page works fine without it
    }, []);

    function go(message: ClientMessage): void {
        if (name.trim() === "") {
            setNameMissing(true);
            document.getElementById("name")!.focus();
            return;
        }
        enter(name.trim(), message);
    }

    const busy = game.status === "connecting";

    return (
        <main className="home">
            <h1 className="visually-hidden">Not the floor</h1>
            <div className="hero-floor" aria-hidden="true">
                <div className="hero-grid">
                    {floorRows.join("").split("").map((letter, index) => <span key={index}>{letter === "." ? "" : letter}</span>)}
                </div>
            </div>

            <form className="play" onSubmit={(event) => { event.preventDefault(); go({ type: "quickPlay" }); }}>
                <label htmlFor="name">Your name</label>
                <input id="name" value={name} maxLength={20} autoComplete="nickname" aria-invalid={nameMissing}
                    aria-describedby="name-hint"
                    onChange={(event) => { setName(event.target.value); setNameMissing(false); }} />
                <p id="name-hint" className="hint">{nameMissing ? "Type a name first, so rivals know who beat them." : ""}</p>
                <button className="button yellow" disabled={busy}>{busy ? "Connecting" : "Play now"}</button>
            </form>

            <p className="pitch">
                Pick the category you know best. Duel your neighbors, 45 seconds each, and take their squares until the whole floor is yours.
            </p>

            <div className="home-columns">
                <section>
                    <h2>Play with friends</h2>
                    <form className="join" onSubmit={(event) => { event.preventDefault(); go({ type: "joinRoom", code: code }); }}>
                        <label htmlFor="code">Room code</label>
                        <input id="code" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                            onChange={(event) => setCode(event.target.value.toUpperCase())} />
                        <button className="button" disabled={busy || code.trim().length !== 4}>Join room</button>
                    </form>
                    <fieldset className="sizes">
                        <legend>Or make your own room</legend>
                        {boardSizes.map((option) => (
                            <label key={option} className="size">
                                <input type="radio" name="size" checked={size === option} onChange={() => setSize(option)} />
                                <span className="size-grid" style={{ gridTemplateColumns: "repeat(" + Math.sqrt(option) + ", 1fr)" }}>
                                    {Array.from({ length: option }, (_, square) => <i key={square} />)}
                                </span>
                                {option} squares
                            </label>
                        ))}
                    </fieldset>
                    <button className="button" disabled={busy} onClick={() => go({ type: "createRoom", size: size, isPublic: false })}>
                        Create room
                    </button>
                    <p className="hint">Bots take the squares your friends leave empty.</p>
                </section>

                <section>
                    <h2>How a duel works</h2>
                    <ul className="rules">
                        <li>When you light up yellow, it's your turn.</li>
                        <li>Type what you see. Small typos are fine.</li>
                        <li>Get it right and your rival's clock runs instead of yours.</li>
                        <li>Wrong guesses cost nothing. Passing costs three seconds.</li>
                        <li>Run out of time and you lose your squares.</li>
                    </ul>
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
                </section>
            </div>
        </main>
    );
}
