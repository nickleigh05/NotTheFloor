import { useEffect, useState } from "react";
import { loadFloorScene } from "./Floor3D.tsx";
import { send, type Game } from "./connection.ts";
import { categoryName, findPlayer, useElapsed } from "./helpers.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import { useVoice, voiceSupported } from "./voice.ts";
import type { CategoryInfo, QuestionKind, RoomView } from "../../shared/protocol.ts";

const kindsOfPlay: { kind: QuestionKind; name: string; how: string }[] = [
    { kind: "picture", name: "Pictures", how: "Name what's in the photo." },
    { kind: "closeup", name: "Close-ups", how: "The photo starts zoomed in and slowly pulls back." },
    { kind: "emoji", name: "Emoji", how: "Work out what the emojis mean." },
    { kind: "blank", name: "Fill in the blank", how: "Say the missing word." },
    { kind: "clue", name: "Clues", how: "Read the clue, give the answer." },
    { kind: "link", name: "Connections", how: "Say what three things have in common." },
    { kind: "scramble", name: "Scrambled words", how: "Put the letters in the right order." },
    { kind: "vowels", name: "Missing vowels", how: "Read the word without its vowels." },
    { kind: "number", name: "Numbers", how: "Every answer is a number." },
];

export function LobbyScreen({ game, room }: { game: Game; room: RoomView }) {
    const elapsed = useElapsed(game.receivedAt);
    const voice = useVoice();
    const [copied, setCopied] = useState(false);
    const [showLink, setShowLink] = useState(false);
    const link = location.origin + "/?room=" + room.code;
    useEffect(() => { loadFloorScene().catch(() => {}); }, []);
    const isHost = room.hostId === game.playerId;
    const me = findPlayer(room, game.playerId);
    const hostName = findPlayer(room, room.hostId)?.name;
    const openSquares = room.size - room.players.length;
    const chosen = me?.categoryId ? categoryName(game, me.categoryId) : null;

    function copyLink(): void {
        // browsers only allow copying on secure addresses, so otherwise show the link to copy by hand
        if (!navigator.clipboard) return setShowLink(true);
        navigator.clipboard.writeText(link).then(() => setCopied(true), () => setShowLink(true));
    }

    function categoryButton(category: CategoryInfo) {
        const owner = room.players.find((player) => player.categoryId === category.id);
        const mine = owner?.id === game.playerId;
        const state = mine ? "yellow" : owner ? "taken" : "open";
        return (
            <button key={category.id} className={"category " + state} aria-pressed={mine} disabled={owner !== undefined && !mine}
                onClick={() => send({ type: "chooseCategory", categoryId: category.id })}>
                <span className="category-name">{category.name}</span>
                {owner && <span className="category-owner">{mine ? "Yours" : "Taken by " + owner.name}</span>}
            </button>
        );
    }

    let when = isHost ? "Start whenever you're ready." : "Waiting for " + hostName + " to start.";
    if (room.phaseMsLeft !== null) {
        when = "Starts by itself in " + Math.ceil(Math.max(0, room.phaseMsLeft - elapsed) / 1000) + " seconds.";
    }

    return (
        <main className="lobby">
            <aside className="lobby-side">
                <div>
                    <p className="code-label" id="code-label">Room code</p>
                    <p className="code" aria-labelledby="code-label">{room.code}</p>
                </div>
                <button className="button quiet" onClick={copyLink}>{copied ? "Link copied" : "Copy invite link"}</button>
                {showLink && <p className="invite-link">{link}</p>}
                <ul className="people">
                    {room.players.map((player) => (
                        <li key={player.id}>
                            <span className="person-name">{player.id === game.playerId ? "You" : player.name}{player.id === room.hostId && " (host)"}</span>
                            <span className="person-note">{player.connected ? categoryName(game, player.categoryId) || "Choosing a category" : "Reconnecting"}</span>
                        </li>
                    ))}
                </ul>
                <p className="hint">
                    {openSquares === 0 ? "The floor is full." : openSquares + (openSquares === 1 ? " open square goes to a bot." : " open squares go to bots.")}
                </p>
                <button className="button quiet" onClick={() => send({ type: "leaveRoom" })}>Leave room</button>
            </aside>

            <section className="lobby-main">
                <h1>Pick the category you know best</h1>
                <p>It's yours to defend. Anyone who challenges you has to beat you at it.</p>
                <div className="talk">
                    <div>
                        <strong>{voice.on ? "Microphone on. Just say your answers" : "Answer out loud, like on the show"}</strong>
                        <p className="hint">
                            {voice.problem !== "" ? voice.problem : voiceSupported
                                ? "Say \"pass\" to skip. Typing always works too. Your browser turns speech into text, and may use its maker's online service for that."
                                : "This browser can't listen. Use Chrome, Edge or Safari to talk, or type your answers here."}
                        </p>
                    </div>
                    <VoiceButton className={voice.on ? "button quiet" : "button yellow"} />
                </div>
                {kindsOfPlay.map((play) => (
                    <div key={play.kind}>
                        <h2>{play.name}</h2>
                        <p className="hint">{play.how}</p>
                        <div className="categories">{game.categories.filter((category) => category.kind === play.kind).map(categoryButton)}</div>
                    </div>
                ))}
            </section>

            <footer className="lobby-go">
                <p>
                    <strong>{chosen ? "You're defending " + chosen + "." : "No category yet. You'll get a random one."}</strong>{" "}
                    <span>{when}</span>
                </p>
                {isHost && <button className="button yellow" onClick={() => send({ type: "startGame" })}>Start game</button>}
            </footer>
        </main>
    );
}
