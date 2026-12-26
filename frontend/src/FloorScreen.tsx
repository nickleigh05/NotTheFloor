// Everything that happens between duels: randomizer, choosing a rival, results, the end.

import { useState } from "react";
import { send, type Game } from "./connection.ts";
import { FloorBoard } from "./FloorBoard.tsx";
import { SoundButton } from "./SoundButton.tsx";
import { StickFigure } from "./StickFigure.tsx";
import { litPlayer } from "./StudioView.tsx";
import { categoryName, findPlayer, isMyMove, ordinal, useElapsed } from "./helpers.ts";
import type { Show } from "./useShow.ts";
import type { RoomView } from "../../shared/protocol.ts";

export function FloorScreen({ game, room, show, flat }: { game: Game; room: RoomView; show: Show; flat: boolean }) {
    const elapsed = useElapsed(game.receivedAt);
    const spot = show.spot;
    const [leaving, setLeaving] = useState(false);

    const me = findPlayer(room, game.playerId)!;
    const myMove = isMyMove(room, game.playerId);
    const iAmPicked = room.challengerId === game.playerId;
    const challengerName = findPlayer(room, room.challengerId)?.name ?? "";
    const secondsLeft = Math.ceil(Math.max(0, (room.phaseMsLeft ?? 0) - elapsed) / 1000);

    function nameOf(playerId: string | null): string {
        return playerId === game.playerId ? "You" : findPlayer(room, playerId)?.name ?? "";
    }

    let title = "";
    let detail = "";
    let actions = null;
    let celebrate = false;          // yellow screen for good news that needs no answer

    if (room.phase === "randomizer") {
        celebrate = spot === null && iAmPicked;
        title = spot ? "Who plays next?" : iAmPicked ? "You're up!" : challengerName + " is up";
        detail = spot ? "The floor is choosing a challenger." : iAmPicked ? "Get ready to pick a rival." : "They pick a neighbor to duel.";
    }
    if (room.phase === "challenge") {
        title = myMove ? "Your turn! Pick a rival" : challengerName + " is picking a rival";
        detail = myMove ? "Tap a flashing square, or a name below. You'll play in their category." : room.options.includes(game.playerId)
            ? "You're a neighbor, so it could be you." : "You're not next to them, so you're safe for now.";
    }
    if (room.phase === "intro" && room.duel) {
        title = nameOf(room.duel.challenger.playerId) + " vs " + nameOf(room.duel.defender.playerId);
        detail = "A quick bot duel in " + categoryName(game, room.duel.categoryId) + ".";
    }
    if (room.phase === "duelOver" && room.duel) {
        const duel = room.duel;
        const loserId = duel.winnerId === duel.challenger.playerId ? duel.defender.playerId : duel.challenger.playerId;
        const iWon = duel.winnerId === game.playerId;
        const iLost = loserId === game.playerId;
        const winner = nameOf(duel.winnerId);
        celebrate = iWon;
        title = iWon ? "You beat " + nameOf(loserId) + "!" : iLost ? winner + " beat you" : winner + " beats " + nameOf(loserId);
        if (room.final) {
            const wins = room.final.wins;
            detail = "Round " + room.final.round + " of the final. It stands at " + wins[duel.winnerId!] + " to " + wins[loserId] + ".";
        } else if (iWon) {
            detail = "You hold " + me.squares + " squares and defend " + categoryName(game, me.categoryId) + "."
                + (me.hasBoost ? " You have a 5 second time boost to use before a duel." : "");
        } else if (iLost) {
            detail = "Your clock ran out, so you're off the floor in " + ordinal(me.place ?? 0) + " place.";
        } else {
            detail = winner + " now holds " + findPlayer(room, duel.winnerId)!.squares + " squares.";
        }
    }
    // the duel ended on this question, so tell everybody what it was
    if (room.phase === "duelOver" && game.reveal?.reason === "timeout") {
        detail = "The answer was " + game.reveal.answer + ". " + detail;
    }
    if (room.phase === "decision") {
        title = myMove ? "Your turn! Keep going?" : challengerName + " decides whether to keep going";
        detail = "They can duel again or let the floor choose someone else.";
        if (myMove) {
            const winsNeeded = 3 - me.streak;
            detail = me.hasBoost ? "You already hold a time boost for a later duel."
                : winsNeeded === 3 ? "Win three duels without stopping and you earn a 5 second time boost."
                : winsNeeded + (winsNeeded === 1 ? " more win" : " more wins") + " without stopping and you earn a 5 second time boost.";
            actions = (
                <>
                    <button className="button dark" onClick={() => send({ type: "decide", choice: "continue" })}>Duel another neighbor</button>
                    <button className="button quiet" onClick={() => send({ type: "decide", choice: "return" })}>Stop and wait</button>
                </>
            );
        }
    }
    if (room.phase === "finalPick") {
        title = myMove ? "Your turn! Pick the first category" : "The final. " + challengerName + " picks the first category";
        detail = "Two players left, best of three rounds. If it's tied, a mystery category decides.";
        if (myMove) {
            actions = room.options.map((id) => (
                <button key={id} className="button dark" onClick={() => send({ type: "chooseFinalCategory", categoryId: id })}>
                    {categoryName(game, id)}{id === me.categoryId ? " (yours)" : ""}
                </button>
            ));
        }
    }
    if (room.phase === "gameOver") {
        celebrate = room.winnerId === game.playerId;
        title = celebrate ? "The whole floor is yours!" : nameOf(room.winnerId) + " takes the whole floor";
        const result = me.place === null ? "" : "You finished " + ordinal(me.place) + " of " + room.size + " and won "
            + me.duelsWon + (me.duelsWon === 1 ? " duel. " : " duels. ");
        detail = result + (room.hostId === game.playerId ? "Play again to go back to the room and pick new categories." : findPlayer(room, room.hostId)?.name + " can start a new game.");
        actions = (
            <>
                {room.hostId === game.playerId && <button className={"button " + (celebrate ? "dark" : "yellow")} onClick={() => send({ type: "playAgain" })}>Play again</button>}
                <button className="button quiet" onClick={() => send({ type: "leaveRoom" })}>Leave</button>
            </>
        );
    }

    const picking = room.phase === "challenge" && myMove;
    // this screen can appear while you are still tapping Pass, so a button that ends your game has to wait
    const justLost = room.phase === "duelOver" && (room.duel?.challenger.playerId === game.playerId || room.duel?.defender.playerId === game.playerId);
    const pick = (playerId: string) => send({ type: "challenge", opponentId: playerId });
    const standing = room.players.filter((player) => !player.eliminated).sort((a, b) => b.squares - a.squares);

    return (
        <main className={"hud floor-screen" + (myMove || celebrate ? " mine" : "")}>
            <header className="turn">
                <div className="turn-text" aria-live="assertive">
                    <h1>{title}</h1>
                    <p>{detail}</p>
                </div>
                {myMove && <p className={"turn-clock" + (secondsLeft <= 5 ? " urgent" : "")} role="timer"><b>{secondsLeft}</b><span className="visually-hidden"> seconds left</span></p>}
                {actions && <div className="actions">{actions}</div>}
            </header>

            <div className="view">
                {flat && <FloorBoard game={game} room={room} lit={litPlayer(room, show)} options={room.phase === "challenge" ? room.options : []} onPick={picking ? pick : null} />}
            </div>

            {picking ? (
                <ul className="choices" aria-label="Who do you challenge?">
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
                        {me.eliminated
                            ? <p><strong>You're out</strong><small>{ordinal(me.place ?? 0)} of {room.size}. Watch the rest, or play again.</small></p>
                            : <p><strong>{categoryName(game, me.categoryId) || me.name}</strong><small>{me.squares} {me.squares === 1 ? "square" : "squares"}{me.hasBoost ? ", 5 second boost ready" : ""}</small></p>}
                        {me.eliminated && !justLost && room.phase !== "gameOver" && <button className="button yellow" onClick={() => send({ type: "quickPlay" })}>Play a new game</button>}
                    </div>
                    <ol className="standings" aria-label={standing.length + " players left"}>
                        {standing.slice(0, 5).map((player) => (
                            <li key={player.id}><StickFigure color={player.color} />{nameOf(player.id)} <b>{player.squares}</b></li>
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
