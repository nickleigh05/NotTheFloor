// In a room with a TV every screen has its own part: the TV shows the studio, the phones are the controllers.

import type { Game } from "./connection.ts";
import { findPlayer } from "./helpers.ts";
import { createStore } from "./store.ts";

export type Part = "tv" | "controller" | "everything";

const store = createStore<{ seesTv: boolean }>({ seesTv: true });

export function usePart(game: Game): Part {
    const { seesTv } = store.use();
    if (!game.room) return "everything";
    if (!findPlayer(game.room, game.playerId)) return "tv";        // in the room, but not as a player
    return game.room.hasTv && seesTv ? "controller" : "everything";
}

// For somebody who joined from another place
export function showEverythingHere(): void {
    store.set({ seesTv: false });
}
