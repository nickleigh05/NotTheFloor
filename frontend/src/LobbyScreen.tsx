// Before the game: everybody already stands on the floor, and you pick the category you defend.

import { useState } from "react";
import { send, type Game } from "./connection.ts";
import { categoryName, findPlayer, useElapsed } from "./helpers.ts";
import { setMe, useMe } from "./me.ts";
import { StickFigure, Swatches } from "./StickFigure.tsx";
import { VoiceButton } from "./VoiceButton.tsx";
import { useVoice, voiceSupported } from "./voice.ts";
import type { CategoryInfo, RoomView } from "../../shared/protocol.ts";

const kindsOfPlay: { kind: CategoryInfo["kind"]; name: string; how: string }[] = [
    { kind: "mixed", name: "A bit of everything", how: "Photos, emojis, clues or missing words. Each duel is one of those from start to finish." },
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
    const saved = useMe();
    const [copied, setCopied] = useState(false);
    const [showLink, setShowLink] = useState(false);
    const [search, setSearch] = useState("");
    const [kind, setKind] = useState<CategoryInfo["kind"] | "all">("all");
    const link = location.origin + "/?room=" + room.code;
    const isHost = room.hostId === game.playerId;
    const me = findPlayer(room, game.playerId)!;
    const hostName = findPlayer(room, room.hostId)?.name;
    const openSquares = room.size - room.players.length;

    // phones have their own share menu, with your chats in it
    const canShare = navigator.share !== undefined && window.matchMedia("(pointer: coarse)").matches;

    function copyLink(): void {
        if (canShare) {
            navigator.share({ title: "Not the Floor", text: "Duel me in room " + room.code, url: link }).catch(() => {});     // closed the menu
            return;
        }
        // browsers only allow copying on secure addresses, so otherwise show the link to copy by hand
        if (!navigator.clipboard) return setShowLink(true);
        navigator.clipboard.writeText(link).then(() => setCopied(true), () => setShowLink(true));
    }

    function choose(category: CategoryInfo): void {
        send({ type: "chooseCategory", categoryId: category.id });
    }

    function surprise(): void {
        const free = game.categories.filter((category) => !room.players.some((player) => player.categoryId === category.id));
        choose(free[Math.floor(Math.random() * free.length)]);
    }

    const wanted = search.trim().toLowerCase();
    const groups = kindsOfPlay.filter((play) => kind === "all" || kind === play.kind).map((play) => ({
        play: play,
        categories: game.categories.filter((category) => category.kind === play.kind && category.name.toLowerCase().includes(wanted)),
    })).filter((group) => group.categories.length > 0);

    let when = isHost ? "Start whenever you're ready." : "Waiting for " + hostName + " to start.";
    if (room.isPublic && isHost && room.players.length === 1) when = "Anyone can join. Wait for people, or start with bots.";
    if (room.phaseMsLeft !== null) {
        when = "Starts in " + Math.ceil(Math.max(0, room.phaseMsLeft - elapsed) / 1000) + " seconds.";
    }

    return (
        <main className="hud lobby">
            <header className="lobby-bar">
                <div className="room-code">
                    <span id="code-label">{room.isPublic ? "Public room" : "Room code"}</span>
                    <strong aria-labelledby="code-label">{room.code}</strong>
                </div>
                <button className="button yellow" onClick={copyLink}>{canShare ? "Invite" : copied ? "Link copied" : "Copy invite link"}</button>
                <button className="link" onClick={() => send({ type: "leaveRoom" })}>Leave</button>
                {showLink && <p className="invite-link">{link}</p>}
            </header>

            <div className="view" />

            <section className="lobby-people" aria-label="Players">
                <ul>
                    {room.players.map((player) => (
                        <li key={player.id}>
                            <StickFigure color={player.color} />
                            <span>{player.id === game.playerId ? "You" : player.name}{player.id === room.hostId && ", host"}{!player.connected && ", reconnecting"}</span>
                        </li>
                    ))}
                </ul>
                <p className="hint">{openSquares === 0 ? "The floor is full." : openSquares === 1 ? "A bot takes the last square." : "Bots take the other " + openSquares + " squares."}</p>
            </section>

            <section className="picker">
                <div className="picker-top">
                    <h1>What do you know best?</h1>
                    <p>Your category is yours to defend. Whoever challenges you has to beat you at it.</p>
                    <div className="search-row">
                        <input type="search" aria-label="Search categories" placeholder={"Search " + game.categories.length + " categories"} value={search} onChange={(event) => setSearch(event.target.value)} />
                        <button className="button" onClick={surprise}>Surprise me</button>
                    </div>
                    <div className="chips" role="group" aria-label="Type of play">
                        <button aria-pressed={kind === "all"} onClick={() => setKind("all")}>All</button>
                        {kindsOfPlay.map((play) => <button key={play.kind} aria-pressed={kind === play.kind} onClick={() => setKind(play.kind)}>{play.name}</button>)}
                    </div>
                </div>

                <div className="picker-list">
                    {groups.length === 0 && <p className="hint">No category called "{search}". Try a shorter word.</p>}
                    {groups.map((group) => (
                        <div key={group.play.kind}>
                            <h2>{group.play.name}</h2>
                            <p className="hint">{group.play.how}</p>
                            <div className="categories">
                                {group.categories.map((category) => {
                                    const owner = room.players.find((player) => player.categoryId === category.id);
                                    const mine = owner?.id === game.playerId;
                                    return (
                                        <button key={category.id} className={"category" + (mine ? " mine" : owner ? " taken" : "")} aria-pressed={mine} disabled={owner !== undefined && !mine}
                                            onClick={() => choose(category)}>
                                            {category.name}
                                            {owner && !mine && <small>{owner.name} has it</small>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    <div className="lobby-extra">
                        <h2>Your color</h2>
                        <Swatches chosen={me.color} taken={room.players.map((player) => player.color)}
                            onChoose={(color) => { setMe(saved.name, color); send({ type: "chooseColor", color: color }); }} />
                    </div>
                </div>

                <div className="lobby-voice">
                    <p>
                        <strong>{voice.on ? "Microphone on. Just say your answers" : "Answer out loud, like on the show"}</strong>
                        <small>
                            {voice.problem !== "" ? voice.problem : voiceSupported
                                ? "In a noisy room, hold the talk button or the space bar while you answer. Say \"pass\" if you don't know it. Your browser may use an online service to turn speech into text."
                                : "This browser can't listen. Use Chrome, Edge or Safari to talk, or type here."}
                        </small>
                    </p>
                    <VoiceButton className="button" />
                </div>

                <footer className="lobby-go">
                    <p>
                        <strong>{me.categoryId ? "You defend " + categoryName(game, me.categoryId) : "No category yet"}</strong>
                        <span>{me.categoryId ? when : "Without one you get a random one. " + when}</span>
                    </p>
                    {isHost && <button className="button yellow big" onClick={() => send({ type: "startGame" })}>Start game</button>}
                </footer>
            </section>
        </main>
    );
}
