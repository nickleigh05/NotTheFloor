// How the floor looks right now: which squares light up, and where the names go. Used by the 3D floor and the flat one.

import type { RoomView } from "../../shared/protocol.ts";
import type { Show } from "./useShow.ts";

export type SquareLook = "blue" | "selected" | "lit" | "pickable" | "option" | "faded" | "golden";

export type Block = { row: number; column: number; width: number; height: number };

export type Lighting = {
    myId: string;
    lit: string | null;         // this player is selected: yellow if it is you, white for others
    options: string[];          // when choosing: only these territories stay bright
    iChoose: boolean;
    golden: string | null;      // this player stands on the Golden Square that was just found
};

// Who the light is on
export function litPlayer(room: RoomView, show: Show): string | null {
    if (room.phase === "randomizer") return show.spot ?? room.challengerId;
    if (room.phase === "duelOver") return room.duel?.winnerId ?? null;
    if (room.phase === "gameOver") return room.winnerId;
    if (room.phase === "swapped") return null;
    return room.challengerId;
}

// Which territories stand out, besides the lit one
export function brightPlayers(room: RoomView): string[] {
    if (room.phase === "swapped" && room.swap) return [room.swap.byId, room.swap.withId];
    return room.phase === "challenge" || room.phase === "prize" ? room.options : [];
}

export function goldenPlayer(room: RoomView): string | null {
    const showing = room.phase === "intro" || room.phase === "duel";
    return showing && room.duel?.isGolden ? room.duel.defender.playerId : null;
}

export function lookOf(ownerId: string, { myId, lit, options, iChoose, golden }: Lighting): SquareLook {
    if (golden === ownerId) return "golden";
    if (lit === ownerId) return ownerId === myId ? "selected" : "lit";
    if (options.length === 0) return "blue";
    if (options.includes(ownerId)) return iChoose ? "pickable" : "option";
    return iChoose ? "faded" : "blue";      // only dim the rest when it is you who has to choose
}

// The biggest rectangle inside a territory, so the name sits in the middle of it. Of two equal ones the wider wins.
export function biggestBlock(owners: string[], size: number, ownerId: string): Block {
    let best: Block = { row: 0, column: 0, width: 0, height: 0 };
    for (let start = 0; start < owners.length; start++) {
        const row = Math.floor(start / size);
        const column = start % size;
        let width = size - column;
        for (let height = 1; row + height <= size; height++) {
            let free = 0;
            while (free < width && owners[(row + height - 1) * size + column + free] === ownerId) free++;
            width = free;       // each extra row can only make the rectangle narrower
            if (width === 0) break;
            const area = width * height;
            const bestArea = best.width * best.height;
            if (area > bestArea || (area === bestArea && width > best.width)) {
                best = { row: row, column: column, width: width, height: height };
            }
        }
    }
    return best;
}
