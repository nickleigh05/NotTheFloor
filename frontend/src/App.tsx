import { useEffect, useState } from "react";
import { reconnect, useGame } from "./connection.ts";
import { DailyScreen } from "./DailyScreen.tsx";
import { DuelScreen } from "./DuelScreen.tsx";
import { FloorScreen } from "./FloorScreen.tsx";
import { HomeScreen } from "./HomeScreen.tsx";
import { LobbyScreen } from "./LobbyScreen.tsx";
import { ShowSounds } from "./ShowSounds.tsx";
import { StudioView } from "./StudioView.tsx";
import { usePart } from "./tv.ts";
import { TvScreen } from "./TvScreen.tsx";
import { WaitingScreen } from "./WaitingScreen.tsx";
import { hasHumanDuel, useShow } from "./useShow.ts";
import { isMyMove } from "./helpers.ts";
import { playSound } from "./sound.ts";
import { duelSize } from "../../shared/protocol.ts";

export function App() {
    const game = useGame();
    const room = game.room;

    const show = useShow(room);
    const part = usePart(game);
    const controller = part === "controller";
    const [flat, setFlat] = useState(false);        // this browser can't draw the 3D studio

    // your move: chime, and a tab title you can see from another tab
    const myMove = room !== null && isMyMove(room, game.playerId);
    useEffect(() => {
        document.title = myMove ? "Your turn! Not the Floor" : "Not the Floor";
        if (myMove) playSound("yourTurn");
        if (myMove && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(250);     // not on an iPhone, that has no such thing
    }, [myMove]);

    if (game.status === "replaced") {
        // the studio stays, but rests. Closing it would leave it drawing in the background, next to a second one when you come back
        return (
            <>
                {!flat && <StudioView game={game} show={show} resting={true} onFlat={() => setFlat(true)} />}
                <main className="notice">
                    <h1>You opened the game in another tab</h1>
                    <p>It can only run in one tab at a time.</p>
                    <button className="button" onClick={reconnect}>Play here instead</button>
                </main>
            </>
        );
    }

    let screen = game.daily ? <DailyScreen game={game} daily={game.daily} flat={flat} /> : <HomeScreen game={game} />;
    if (room) {
        if (part === "tv") {
            screen = <TvScreen game={game} room={room} show={show} flat={flat} />;
        } else if (room.phase === "lobby" && room.isPublic && room.size === duelSize) {
            screen = <WaitingScreen game={game} room={room} />;
        } else if (room.phase === "lobby") {
            screen = <LobbyScreen game={game} room={room} controller={controller} />;
        } else if ((room.phase === "intro" || room.phase === "duel") && hasHumanDuel(room)) {
            screen = <DuelScreen game={game} room={room} duel={room.duel!} flat={flat} controller={controller} />;
        } else {
            screen = <FloorScreen game={game} room={room} show={show} flat={flat} controller={controller} />;
        }
    }

    return (
        <>
            {!flat && <StudioView game={game} show={show} resting={controller} onFlat={() => setFlat(true)} />}
            {screen}
            {!controller && <ShowSounds game={game} show={show} />}
            <div className="toasts" role="status">
                {game.error && <p className="toast">{game.error}</p>}
                {(room || game.daily) && game.status === "connecting" && <p className="toast">Connection lost. Getting you back in.</p>}
                {!room && !game.daily && game.status === "connecting" && game.unreachable && <p className="toast">The game is very busy or offline. We keep trying.</p>}
            </div>
        </>
    );
}
