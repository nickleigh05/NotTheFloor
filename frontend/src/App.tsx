import { useEffect } from "react";
import { reconnect, useGame } from "./connection.ts";
import { DuelScreen } from "./DuelScreen.tsx";
import { FloorScreen } from "./FloorScreen.tsx";
import { HomeScreen } from "./HomeScreen.tsx";
import { LobbyScreen } from "./LobbyScreen.tsx";
import { findPlayer, isMyMove } from "./helpers.ts";
import { playSound } from "./sound.ts";

export function App() {
    const game = useGame();
    const room = game.room;

    // every new screen starts at the top
    const place = !room ? "home" : room.phase === "lobby" ? "lobby" : room.phase === "duel" ? "duel" : "floor";
    useEffect(() => { window.scrollTo(0, 0); }, [place]);

    // your move: chime, and a tab title you can see from another tab
    const myMove = room !== null && isMyMove(room, game.playerId);
    useEffect(() => {
        document.title = myMove ? "Your turn! Not the Floor" : "Not the Floor";
        if (myMove) playSound("yourTurn");
    }, [myMove]);

    if (game.status === "replaced") {
        return (
            <main className="notice">
                <h1>You opened the game in another tab</h1>
                <p>It can only run in one tab at a time.</p>
                <button className="button" onClick={reconnect}>Play here instead</button>
            </main>
        );
    }

    let screen = <HomeScreen game={game} />;
    if (room) {
        // duels between two bots are over in a second, so those stay on the floor
        const duelists = [findPlayer(room, room.duel?.challenger.playerId ?? null), findPlayer(room, room.duel?.defender.playerId ?? null)];
        const hasHuman = duelists.some((player) => player && !player.isBot);
        if (room.phase === "lobby") {
            screen = <LobbyScreen game={game} room={room} />;
        } else if ((room.phase === "intro" || room.phase === "duel") && hasHuman) {
            screen = <DuelScreen game={game} room={room} duel={room.duel!} />;
        } else {
            screen = <FloorScreen game={game} room={room} />;
        }
    }

    return (
        <>
            {screen}
            <div className="toasts" role="status">
                {game.error && <p className="toast">{game.error}</p>}
                {room && game.status === "connecting" && <p className="toast">Connection lost. Getting you back in.</p>}
            </div>
        </>
    );
}
