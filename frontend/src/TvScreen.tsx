// Everything a TV shows: how to join, the floor, and the duels. Big enough to read from the couch, and nothing to press.

import { useEffect } from "react";
import { send, type Game } from "./connection.ts";
import { Side } from "./DuelScreen.tsx";
import { duelFeedback, duelTitle } from "./duelTexts.ts";
import { FloorBoard } from "./FloorBoard.tsx";
import { brightPlayers, litPlayer } from "./floorLayout.ts";
import { floorText } from "./floorTexts.ts";
import { categoryName, findPlayer, useElapsed } from "./helpers.ts";
import { Question } from "./Question.tsx";
import { playSound } from "./sound.ts";
import { SoundButton } from "./SoundButton.tsx";
import { StickFigure } from "./StickFigure.tsx";
import { useFlash } from "./useFlash.ts";
import { hasHumanDuel, type Show } from "./useShow.ts";
import type { DuelView, RoomView } from "../../shared/protocol.ts";

const hurryMs = 10000;
const onlyHere = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

type Props = { game: Game; room: RoomView; show: Show; flat: boolean };

export function TvScreen({ game, room, show, flat }: Props) {
    useBigScreen();
    if (room.phase === "lobby") return <TvLobby game={game} room={room} />;
    if ((room.phase === "intro" || room.phase === "duel") && hasHumanDuel(room)) return <TvDuel game={game} room={room} duel={room.duel!} flat={flat} />;
    return <TvFloor game={game} room={room} show={show} flat={flat} />;
}

// Bigger letters, and nobody touches a TV, so it has to be told to stay awake
function useBigScreen(): void {
    useEffect(() => {
        let lock: WakeLockSentinel | null = null;
        function stayAwake(): void {
            if (!document.hidden) navigator.wakeLock?.request("screen").then((granted) => { lock = granted; }, () => {});
        }
        stayAwake();
        document.addEventListener("visibilitychange", stayAwake);      // looking at another tab ends it
        document.documentElement.classList.add("on-tv");
        return () => {
            document.removeEventListener("visibilitychange", stayAwake);
            document.documentElement.classList.remove("on-tv");
            lock?.release().catch(() => {});
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        };
    }, []);
}

function CloseButton() {
    return <button className="link" onClick={() => send({ type: "leaveRoom" })}>Stop using this screen as the TV</button>;
}

function TvLobby({ game, room }: { game: Game; room: RoomView }) {
    const hostName = findPlayer(room, room.hostId)?.name;
    const openSquares = room.size - room.players.length;
    return (
        <main className="hud tv-lobby">
            <section className="tv-join">
                <h1>Play with your phone</h1>
                <ol>
                    <li>Go to <strong>{location.host}</strong></li>
                    <li>Tap <strong>Play with friends</strong></li>
                    <li>Type this code</li>
                </ol>
                <p className="tv-code">{room.code}</p>
                {onlyHere && <p className="problem">That address only works on this computer. Open this page with the address the server shows for your own network.</p>}
                <div className="small-actions">
                    <SoundButton />
                    <CloseButton />
                </div>
            </section>
            <div className="view" />
            <section className="tv-people" aria-label="Players" aria-live="polite">
                <p>{hostName ? hostName + " starts the game." + (openSquares > 0 ? " Bots fill the other squares." : "") : "The first one to join starts the game."}</p>
                <ul>
                    {room.players.map((player) => (
                        <li key={player.id}>
                            <StickFigure color={player.color} />
                            <span><strong>{player.name}</strong><small>{player.connected ? categoryName(game, player.categoryId) || "Choosing a category" : "Reconnecting"}</small></span>
                        </li>
                    ))}
                </ul>
            </section>
        </main>
    );
}

function TvFloor({ game, room, show, flat }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const { title, detail } = floorText(game, room, show);
    const chooser = ["challenge", "prize", "decision", "finalPick"].includes(room.phase) ? findPlayer(room, room.challengerId) : undefined;
    const secondsLeft = Math.ceil(Math.max(0, (room.phaseMsLeft ?? 0) - elapsed) / 1000);
    const standing = room.players.filter((player) => !player.eliminated).sort((a, b) => b.squares - a.squares);
    return (
        <main className="hud floor-screen">
            <header className="turn">
                <div className="turn-text" aria-live="polite">
                    <h1>{title}</h1>
                    <p>{detail}</p>
                </div>
                {chooser && !chooser.isBot && <p className="turn-clock" role="timer"><b>{secondsLeft}</b><span className="visually-hidden"> seconds left</span></p>}
            </header>
            <div className="view">
                {flat && <FloorBoard game={game} room={room} lit={litPlayer(room, show)} options={brightPlayers(room)} onPick={null} />}
            </div>
            <footer className="floor-bottom">
                <ol className="standings" aria-label={standing.length + " players left"}>
                    {standing.slice(0, 7).map((player) => <li key={player.id}><StickFigure color={player.color} />{player.name} <b>{player.squares}</b></li>)}
                    {standing.length > 7 && <li>{standing.length - 7} more</li>}
                </ol>
                {room.phase === "gameOver" && <CloseButton />}
            </footer>
        </main>
    );
}

function TvDuel({ game, room, duel, flat }: { game: Game; room: RoomView; duel: DuelView; flat: boolean }) {
    const elapsed = useElapsed(game.receivedAt);
    const flash = useFlash(game, true);
    const { question, challenger, defender } = duel;
    const running = room.phase === "duel";
    const active = duel.activePlayerId === challenger.playerId ? challenger : defender;
    const activeMsLeft = active.remainingMs - elapsed;
    const tick = running && activeMsLeft < hurryMs ? Math.ceil(activeMsLeft / 1000) : 0;
    useEffect(() => {
        if (tick > 0) playSound("tick");
    }, [tick]);

    const { title, detail } = duelTitle({ game: game, room: room, duel: duel, flash: flash, elapsed: elapsed }, false);
    const missed = running && (flash === "wrong" || flash === "close");
    const activeName = findPlayer(room, active.playerId)!.name;

    let said = duelFeedback(game, room, duel);
    if (said === "" && running) said = game.reveal ? "The answer was " + game.reveal.answer : "";

    let screenClass = "hud duel";
    if (!running && duel.isGolden) screenClass += " golden";
    if (running && flash === "correct") screenClass += " right-guess";
    if (missed) screenClass += " wrong-guess";

    return (
        <main className={screenClass}>
            <div className="top">
                <div className="topbar"><p className="topbar-text"><small>Category</small> <strong>{categoryName(game, duel.categoryId)}</strong></p></div>
                <header className="turn">
                    <div className="turn-text" aria-live="polite">
                        <h1>{missed ? flash === "close" ? "So close!" : "Wrong!" : title}</h1>
                        <p>{missed ? activeName + " can try again" : detail}</p>
                    </div>
                </header>
            </div>
            <div className="view">{flat && question && <Question question={question} />}</div>
            <div className="versus">
                {[challenger, defender].map((duelist, i) => (
                    <Side key={duelist.playerId} game={game} room={room} duelist={duelist} place={i === 0 ? "left" : "right"} isActive={running && duelist === active}
                        msLeft={running && duelist === active ? activeMsLeft : duelist.remainingMs} />
                ))}
                <p className="answer tv-said" role="status">{said}</p>
            </div>
            <footer className="under">{game.reveal?.credit && <small>Photo: {game.reveal.credit}</small>}</footer>
        </main>
    );
}
