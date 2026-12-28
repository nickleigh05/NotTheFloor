// Everything the duel screen says: the big line at the top, the text in the empty answer box and the line below it.

import type { Game } from "./connection.ts";
import { categoryName, findPlayer } from "./helpers.ts";
import type { DuelView, RoomView } from "../../shared/protocol.ts";

export type Flash = "" | "correct" | "close" | "wrong";     // your own guess, for a moment after you made it

type Situation = { game: Game; room: RoomView; duel: DuelView; flash: Flash; elapsed: number };

export function isDuelist(duel: DuelView, playerId: string): boolean {
    return duel.challenger.playerId === playerId || duel.defender.playerId === playerId;
}

// Always says who has to answer
export function duelTitle({ game, room, duel, flash, elapsed }: Situation, hurry: boolean): { title: string; detail: string } {
    const challenger = findPlayer(room, duel.challenger.playerId)!.name;
    if (room.phase !== "duel") {
        const iGoFirst = duel.challenger.playerId === game.playerId;
        const seconds = Math.max(1, Math.ceil(((room.phaseMsLeft ?? 0) - elapsed) / 1000));
        if (duel.isGolden) {
            return { title: "★ The Golden Square!", detail: "The winner picks a prize. " + (iGoFirst ? "You go" : challenger + " goes") + " first in " + seconds + "." };
        }
        return {
            title: iGoFirst ? "You go first" : challenger + " goes first" + (isDuelist(duel, game.playerId) ? ", then you" : ""),
            detail: categoryName(game, duel.categoryId) + " starts in " + seconds,
        };
    }

    const active = findPlayer(room, duel.activePlayerId)!.name;
    const myTurn = duel.activePlayerId === game.playerId;
    if (flash === "correct" && !myTurn) return { title: "Correct!", detail: "Now " + active + " has to answer" };
    if (!duel.question) {
        const reveal = game.reveal;
        return {
            title: (myTurn ? "You" : active) + " passed",
            detail: reveal?.reason === "pass" ? "The answer was " + reveal.answer : "The clock is still running",
        };
    }
    if (flash === "close" && myTurn) return { title: "So close!", detail: "Check your spelling" };
    if (flash === "wrong" && myTurn) return { title: "Wrong!", detail: "Still your turn. Try again or pass" };
    return { title: !myTurn ? active + " is answering" : hurry ? "Your turn! Hurry!" : "Your turn!", detail: duel.question.prompt };
}

export function answerPlaceholder(game: Game, room: RoomView, duel: DuelView): string {
    if (room.phase !== "duel") return "Get ready";
    if (duel.activePlayerId !== game.playerId) return "Wait, " + findPlayer(room, duel.activePlayerId)!.name + " is answering";
    if (!duel.question) return "Next one is coming";
    const guess = game.lastGuess;
    const missed = guess && guess.result !== "correct" && guess.playerId === game.playerId;
    return missed ? "Not \"" + guess.text + "\"" : "Type your answer";
}

// What happened to the last guess, "" = nothing to say
export function duelFeedback(game: Game, room: RoomView, duel: DuelView): string {
    const inDuel = isDuelist(duel, game.playerId);
    if (room.phase !== "duel") return inDuel ? "Type or say the answer, then tap Send. Don't know it? Tap Pass." : "";

    const guess = game.lastGuess;
    if (!guess) return "";
    const active = findPlayer(room, duel.activePlayerId)!.name;
    const myTurn = duel.activePlayerId === game.playerId;
    if (guess.result === "correct") return inDuel && !myTurn && guess.playerId === game.playerId ? "Correct! " + active + " is up." : "";
    if (guess.playerId !== duel.activePlayerId) return "";
    if (!myTurn) return active + " guessed \"" + guess.text + "\"";
    return guess.result === "close" ? "So close! Check the spelling of \"" + guess.text + "\"" : "Not \"" + guess.text + "\". Try again, or pass";
}
