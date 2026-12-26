import { useEffect, useState } from "react";
import type { ClientMessage, PlayerView, RoomView } from "../../shared/protocol.ts";
import type { Game } from "./connection.ts";

// 1 -> 1st, 2 -> 2nd, 11 -> 11th
export function ordinal(place: number): string {
    const lastTwo = place % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return place + "th";
    const endings = ["th", "st", "nd", "rd"];
    return place + (endings[place % 10] ?? "th");
}

// Is the game waiting for me right now? Your tile and the lights turn yellow.
export function isMyMove(room: RoomView, myId: string): boolean {
    if (room.phase === "duel") return room.duel?.activePlayerId === myId;
    const choosing = room.phase === "challenge" || room.phase === "prize" || room.phase === "decision" || room.phase === "finalPick";
    return choosing && room.challengerId === myId;
}

// Do I have to tap somebody on the floor: a rival, or who to swap categories with?
export function isPicking(room: RoomView, myId: string): boolean {
    return (room.phase === "challenge" || room.phase === "prize") && isMyMove(room, myId);
}

export function pickMessage(room: RoomView, playerId: string): ClientMessage {
    return room.phase === "prize" ? { type: "choosePrize", swapWith: playerId } : { type: "challenge", opponentId: playerId };
}

export function findPlayer(room: RoomView, playerId: string | null): PlayerView | undefined {
    return room.players.find((player) => player.id === playerId);
}

export function categoryName(game: Game, categoryId: string | null): string {
    return game.categories.find((category) => category.id === categoryId)?.name ?? "";
}

// Milliseconds since the last state arrived, updated ten times a second
export function useElapsed(receivedAt: number): number {
    const [now, setNow] = useState(performance.now());
    useEffect(() => {
        setNow(performance.now());
        const timer = setInterval(() => setNow(performance.now()), 100);
        return () => clearInterval(timer);
    }, [receivedAt]);
    return Math.max(0, now - receivedAt);
}

// 43 while there is plenty of time, 7.4 when it gets tight
export function formatClock(ms: number): string {
    const left = Math.max(0, ms);
    if (left >= 10000) return String(Math.ceil(left / 1000));
    return (Math.floor(left / 100) / 10).toFixed(1);      // rounded down, so never "10.0"
}
