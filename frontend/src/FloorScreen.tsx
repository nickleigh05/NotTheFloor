// Everything that happens between duels: randomizer, choosing a rival, results, the end.

import { useState } from "react";
import { send, type Game } from "./connection.ts";
import { FloorBoard } from "./FloorBoard.tsx";
import { brightPlayers, litPlayer } from "./floorLayout.ts";
import { LookAtTv } from "./LookAtTv.tsx";
import { floorText } from "./floorTexts.ts";
import { SoundButton } from "./SoundButton.tsx";
import { StickFigure } from "./StickFigure.tsx";
import { categoryName, findPlayer, isMyMove, isPicking, ordinal, pickMessage, useElapsed } from "./helpers.ts";
import type { Show } from "./useShow.ts";
import { duelSize, type RoomView } from "../../shared/protocol.ts";

// The buttons in the line at the top, only for whoever has something to decide
function Actions({ game, room }: { game: Game; room: RoomView }) {
    const myMove = isMyMove(room, game.playerId);
    if (room.phase === "decision" && myMove) {
        return (
            <div className="actions">
                <button className="button dark" onClick={() => send({ type: "decide", choice: "continue" })}>Duel another neighbor</button>
                <button className="button quiet" onClick={() => send({ type: "decide", choice: "return" })}>Stop and wait</button>
            </div>
        );
    }
    if (room.phase === "prize" && myMove) {
        return (
            <div className="actions">
                <button className="button dark" onClick={() => send({ type: "choosePrize", swapWith: null })}>
                    {findPlayer(room, game.playerId)!.hasBoost ? "Keep my category" : "Take 5 extra seconds"}
                </button>
            </div>
        );
    }
    if (room.phase === "finalPick" && myMove) {
        const myCategory = findPlayer(room, game.playerId)!.categoryId;
        return (
            <div className="actions">
                {room.options.map((id) => (
                    <button key={id} className="button dark" onClick={() => send({ type: "chooseFinalCategory", categoryId: id })}>
                        {categoryName(game, id)}{id === myCategory ? " (yours)" : ""}
                    </button>
                ))}
            </div>
        );
    }
    if (room.phase === "gameOver") {
        const iWon = room.winnerId === game.playerId;
        if (room.size === duelSize) return <DuelRoomActions game={game} room={room} main={iWon ? "dark" : "yellow"} />;
        return (
            <div className="actions">
                {room.hostId === game.playerId && <button className={"button " + (iWon ? "dark" : "yellow")} onClick={() => send({ type: "playAgain" })}>Play again</button>}
                <button className="button quiet" onClick={() => send({ type: "leaveRoom" })}>Leave</button>
            </div>
        );
    }
    return null;
}

// After 1 against 1. With a rival who left there is nobody to play again
function DuelRoomActions({ game, room, main }: { game: Game; room: RoomView; main: string }) {
    const me = findPlayer(room, game.playerId)!;
    const rivalIsHere = room.players.every((player) => player.connected);
    return (
        <div className="actions">
            {rivalIsHere && <button className={"button " + main} disabled={me.wantsRematch} onClick={() => send({ type: "playAgain" })}>Rematch</button>}
            <button className={"button " + (rivalIsHere ? "quiet" : main)} onClick={() => send({ type: "quickDuel" })}>New rival</button>
            <button className="button quiet" onClick={() => send({ type: "leaveRoom" })}>Leave</button>
        </div>
    );
}

type Props = { game: Game; room: RoomView; show: Show; flat: boolean; controller: boolean };

export function FloorScreen({ game, room, show, flat, controller }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const [leaving, setLeaving] = useState(false);

    const me = findPlayer(room, game.playerId)!;
    const myMove = isMyMove(room, game.playerId);
    const secondsLeft = Math.ceil(Math.max(0, (room.phaseMsLeft ?? 0) - elapsed) / 1000);
    const { title, detail, celebrate } = floorText(game, room, show);

    const picking = isPicking(room, game.playerId);
    // this screen can appear while you are still tapping Pass, so a button that ends your game has to wait
    const justLost = room.phase === "duelOver" && (room.duel?.challenger.playerId === game.playerId || room.duel?.defender.playerId === game.playerId);
    const pick = (playerId: string) => send(pickMessage(room, playerId));
    const standing = room.players.filter((player) => !player.eliminated).sort((a, b) => b.squares - a.squares);

    return (
        <main className={"hud floor-screen" + (myMove || celebrate ? " mine" : "") + (controller ? " controller" : "")}>
            <header className="turn">
                <div className="turn-text" aria-live="assertive">
                    <h1>{title}</h1>
                    <p>{detail}</p>
                </div>
                {myMove && <p className={"turn-clock" + (secondsLeft <= 5 ? " urgent" : "")} role="timer"><b>{secondsLeft}</b><span className="visually-hidden"> seconds left</span></p>}
                <Actions game={game} room={room} />
            </header>

            <div className="view">
                {controller && !myMove && <LookAtTv />}
                {flat && !controller && <FloorBoard game={game} room={room} lit={litPlayer(room, show)} options={brightPlayers(room)} onPick={picking ? pick : null} />}
            </div>

            {picking ? (
                <ul className="choices" aria-label={room.phase === "prize" ? "Who do you swap categories with?" : "Who do you challenge?"}>
                    {room.options.map((id) => {
                        const rival = findPlayer(room, id)!;
                        return (
                            <li key={id}>
                                <button className="choice" onClick={() => pick(id)}>
                                    <StickFigure color={rival.color} />
                                    <span>
                                        <strong>{categoryName(game, rival.categoryId)}</strong>
                                        <small>{rival.name}, {rival.squares} {rival.squares === 1 ? "square" : "squares"}</small>
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <footer className="floor-bottom">
                    <div className="my-status">
                        <StickFigure color={me.color} />
                        {room.size === duelSize
                            ? <p><strong>{me.name}</strong><small>{me.duelsWon} {me.duelsWon === 1 ? "duel" : "duels"} won against each other</small></p>
                            : me.eliminated
                            ? <p><strong>You're out</strong><small>{ordinal(me.place ?? 0)} of {room.size}. {me.crowdPoints === 0 ? (room.phase === "gameOver" ? "" : "Answer along with the next duels for points.") : me.crowdPoints + " audience " + (me.crowdPoints === 1 ? "point" : "points") + "."}</small></p>
                            : <p><strong>{categoryName(game, me.categoryId) || me.name}</strong><small>{me.squares} {me.squares === 1 ? "square" : "squares"}{me.hasBoost ? ", 5 second boost ready" : ""}</small></p>}
                        {me.eliminated && !justLost && room.phase !== "gameOver" && <button className="button yellow" onClick={() => send({ type: "quickPlay" })}>Play a new game</button>}
                    </div>
                    <ol className="standings" aria-label={standing.length + " players left"}>
                        {standing.slice(0, 5).map((player) => (
                            <li key={player.id}><StickFigure color={player.color} />{player.id === game.playerId ? "You" : player.name} <b>{player.squares}</b></li>
                        ))}
                        {standing.length > 5 && <li>{standing.length - 5} more</li>}
                    </ol>
                    {room.phase !== "gameOver" && <div className="small-actions">
                        <SoundButton />
                        {leaving
                            ? <>
                                <button className="link" onClick={() => send({ type: "leaveRoom" })}>Yes, leave</button>
                                <button className="link" onClick={() => setLeaving(false)}>Stay</button>
                            </>
                            : <button className="link" onClick={() => setLeaving(true)}>Leave game</button>}
                    </div>}
                </footer>
            )}
        </main>
    );
}
