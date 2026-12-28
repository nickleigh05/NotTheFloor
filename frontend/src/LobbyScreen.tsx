// Before the game: everybody already stands on the floor, and you pick the category you defend.

import { useState } from "react";
import { CategoryPicker } from "./CategoryPicker.tsx";
import { send, type Game } from "./connection.ts";
import { categoryName, findPlayer, useElapsed } from "./helpers.ts";
import { LeaveButton } from "./LeaveButton.tsx";
import { setMe, useMe } from "./me.ts";
import { StickFigure, Swatches } from "./StickFigure.tsx";
import { VoiceButton } from "./VoiceButton.tsx";
import { useVoice, voiceSupported } from "./voice.ts";
import type { RoomView } from "../../shared/protocol.ts";

export function LobbyScreen({ game, room, controller }: { game: Game; room: RoomView; controller: boolean }) {
    const elapsed = useElapsed(game.receivedAt);
    const voice = useVoice();
    const saved = useMe();
    const [copied, setCopied] = useState(false);
    const [showLink, setShowLink] = useState(false);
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

    const secondsLeft = Math.ceil(Math.max(0, (room.phaseMsLeft ?? 0) - elapsed) / 1000);
    const everybodyPicked = room.players.every((player) => player.categoryId !== null);
    const mustHurry = room.phaseMsLeft !== null && !me.categoryId && secondsLeft <= 20;
    let when = isHost ? "Start whenever you're ready." : "Waiting for " + hostName + " to start.";
    if (room.isPublic && isHost && room.players.length === 1) when = "Anyone can join. Wait for people, or start with bots.";
    if (room.phaseMsLeft !== null) {
        when = "Starts in " + secondsLeft + " seconds" + (openSquares === 0 && !everybodyPicked ? ", or when everybody picked." : ".");
    }

    return (
        <main className={"hud lobby" + (controller ? " controller" : "")}>
            <header className="lobby-bar">
                <div className="room-code">
                    <span id="code-label">{room.isPublic ? "Public room" : "Room code"}</span>
                    <strong aria-labelledby="code-label">{room.code}</strong>
                </div>
                <button className="button yellow" onClick={copyLink}>{canShare ? "Invite" : copied ? "Link copied" : "Copy link"}</button>
                <LeaveButton />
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
                <CategoryPicker game={game} room={room}>
                    <div className="lobby-extra">
                        <h2>Your color</h2>
                        <Swatches chosen={me.color} taken={room.players.map((player) => player.color)}
                            onChoose={(color) => { setMe(saved.name, color); send({ type: "chooseColor", color: color }); }} />
                    </div>
                </CategoryPicker>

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

                <footer className={"lobby-go" + (mustHurry ? " hurry-up" : "")}>
                    <p>
                        <strong>{me.categoryId ? "You defend " + categoryName(game, me.categoryId) : room.phaseMsLeft !== null ? "Pick your category now" : "No category yet"}</strong>
                        <span>{me.categoryId ? when : "Without one you get a random one. " + when}</span>
                    </p>
                    {isHost && room.canAddTime && <button className="button more-time" onClick={() => send({ type: "addTime" })}>+30 seconds</button>}
                    {isHost && <button className="button yellow big" onClick={() => send({ type: "startGame" })}>Start game</button>}
                </footer>
            </section>
        </main>
    );
}
