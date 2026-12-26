// 1 against 1: waiting for somebody else who wants to duel.

import { send, type Game } from "./connection.ts";
import { useElapsed } from "./helpers.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import type { RoomView } from "../../shared/protocol.ts";

export function WaitingScreen({ game, room }: { game: Game; room: RoomView }) {
    const elapsed = useElapsed(game.receivedAt);
    const seconds = Math.ceil(Math.max(0, (room.phaseMsLeft ?? 0) - elapsed) / 1000);
    return (
        <main className="hud home">
            <div className="view" />
            <div className="home-panel">
                <div className="panel-page">
                    <h2>Looking for a rival</h2>
                    <p>One duel, one winner. The floor picks the category.</p>
                    <p className="hint" role="timer">If nobody comes within {seconds} {seconds === 1 ? "second" : "seconds"}, you play a bot.</p>
                    <button className="button big" onClick={() => send({ type: "startGame" })}>Play a bot now</button>
                    <VoiceButton className="link" />
                    <button type="button" className="link" onClick={() => send({ type: "leaveRoom" })}>Cancel</button>
                </div>
            </div>
        </main>
    );
}
