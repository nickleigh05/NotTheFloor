// Listens to the game and lets the studio be heard: announcer, crowd and music. Shows nothing itself.
// While your microphone is open it is silent, because it would hear the announcer as your answer.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { say, stopTalking } from "./announcer.ts";
import type { Game } from "./connection.ts";
import { playMusic, playOnce, prepareSounds, stopCrowd, stopMusic } from "./showAudio.ts";
import { cueFor, nothingYet, type Moment } from "./showLines.ts";
import { useMuted } from "./sound.ts";
import { calm, type Show } from "./useShow.ts";
import { microphoneIsOpen, useVoice } from "./voice.ts";

function useHidden(): boolean {
    return useSyncExternalStore((listener) => {
        document.addEventListener("visibilitychange", listener);
        return () => document.removeEventListener("visibilitychange", listener);
    }, () => document.hidden);
}

// What is left on the clock that runs right now, null = no clock runs
function runningClock({ room, daily, receivedAt }: Game): number | null {
    const sinceThen = performance.now() - receivedAt;
    if (room?.phase === "duel" && room.duel) {
        const { challenger, defender, activePlayerId } = room.duel;
        const active = challenger.playerId === activePlayerId ? challenger : defender;
        return active.remainingMs - sinceThen;
    }
    if (!room && daily?.phase === "running") return daily.msLeft - sinceThen;
    return null;
}

function beSilent(): void {
    stopTalking();
    stopCrowd();
    stopMusic();
}

export function ShowSounds({ game, show }: { game: Game; show: Show }) {
    useVoice();                 // the microphone going on or off changes what may be heard
    const muted = useMuted();
    const hidden = useHidden();
    const before = useRef<Moment>(nothingYet);
    const hopping = useRef(false);

    // After every change. This component is drawn after the screens, so a duel has already opened the microphone by now
    useEffect(() => {
        const { room, daily } = game;
        const randomizer = room?.phase === "randomizer";
        hopping.current = randomizer && (hopping.current || calm || show.spot !== null);
        const now: Moment = { room: room, daily: daily, landed: hopping.current && show.spot === null, guess: game.lastGuess };
        const cue = cueFor(before.current, now, game.categories);
        before.current = now;

        const nobodyPlays = game.status !== "online" || (!room && !daily);
        if (muted || hidden || nobodyPlays || microphoneIsOpen()) return beSilent();

        const clock = runningClock(game);
        if (clock === null) {
            stopMusic();
        } else {
            stopTalking();      // somebody has to think now
            playMusic(clock);
        }

        if (cue.landed) playOnce("landed");
        if (cue.crowd) playOnce(cue.crowd);
        if (cue.say !== "") say(cue.say);
    });

    const started = game.daily !== null || (game.room !== null && game.room.phase !== "lobby");
    useEffect(() => {
        if (started && !muted) prepareSounds();
    }, [started, muted]);

    useEffect(() => beSilent, []);      // the game was opened in another tab
    return null;
}
