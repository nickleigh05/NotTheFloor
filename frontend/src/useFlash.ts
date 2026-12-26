// Your own guess: a sound, and for a moment the screen flashes red or green. A TV does that for everybody's guess.

import { useEffect, useState } from "react";
import type { Game } from "./connection.ts";
import type { Flash } from "./duelTexts.ts";
import { playSound } from "./sound.ts";

export function useFlash(game: Game, forEverybody: boolean = false): Flash {
    const guess = game.lastGuess;
    const [flash, setFlash] = useState<Flash>("");
    useEffect(() => {
        if (!guess || (guess.playerId !== game.playerId && !forEverybody)) return setFlash("");
        playSound(guess.result === "correct" ? "correct" : "wrong");
        setFlash(guess.result);
        const timer = setTimeout(() => setFlash(""), 1500);
        return () => clearTimeout(timer);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- count goes up with every guess, also for the same text twice
    }, [guess?.count]);
    return flash;
}
