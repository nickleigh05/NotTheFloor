// 1 against 1. A room with two seats: both own half of a tiny floor, one duel decides, and then you can ask for a rematch.

import { takeTerritory } from "./floor.ts";
import { otherSide } from "./gameLogic.ts";
import type { Room } from "./room.ts";
import type { Player } from "./roomState.ts";
import { shuffle } from "./shuffle.ts";

export function startQuickDuel(room: Room): void {
    const [first, second] = shuffle(room.players);
    room.floor = { width: 2, owners: [first.id, second.id, first.id, second.id] };
    room.startIntro(first.id, second.id);
}

export function finishQuickDuel(room: Room, winner: Player, loser: Player): void {
    winner.place = 1;
    loser.place = 2;
    loser.eliminated = true;
    room.floor = takeTerritory(room.floor!, winner.id, loser.id);
    room.winnerId = winner.id;
    room.setPhase("gameOver", null, () => {});
}

// Nobody should have to wait for the clock of somebody who pressed leave
export function giveUp(room: Room, playerId: string): void {
    if (room.phase !== "intro" && room.phase !== "duel") return;
    const ids = room.duel!.ids;
    if (ids.A !== playerId && ids.B !== playerId) return;
    const side = ids.A === playerId ? "A" : "B";
    room.finishDuel(otherSide(side));
}

// Starts once both want it. Bots always do
export function askRematch(room: Room, playerId: string): void {
    const player = room.getPlayer(playerId)!;
    if (room.phase !== "gameOver" || player.wantsRematch) return;
    player.wantsRematch = true;
    if (room.players.every((other) => other.isBot || (other.wantsRematch && other.connected))) return room.rematch();
    room.sendState();
}
