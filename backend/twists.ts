// The twists of the show: a hidden Golden Square, and a prize for winning there or for winning three duels in a row.
// The prize is swapping categories with somebody, or five extra seconds for a later duel.

import { pickRandom } from "./shuffle.ts";
import type { Player } from "./roomState.ts";

const smallestFloor = 9;            // a game with four players is over before a twist makes sense
const winsForPrize = 3;             // three duels in a row without returning to the floor
const botSwapChance = 0.4;

// The category of one random square, null = this floor is too small. Never send it to a browser:
// everybody finds out when that square is challenged
export function hideGoldenSquare(players: Player[], size: number): string | null {
    if (size < smallestFloor || players.length === 0) return null;
    return pickRandom(players).categoryId;
}

// Three wins in a row? Then counting starts again
export function countWin(winner: Player): boolean {
    winner.streak++;
    if (winner.streak < winsForPrize) return false;
    winner.streak = 0;
    return true;
}

export function swapCategories(one: Player, other: Player): void {
    const mine = one.categoryId;
    one.categoryId = other.categoryId;
    other.categoryId = mine;
}

// null = takes the extra seconds
export function pickBotSwap(rivals: Player[]): string | null {
    return Math.random() < botSwapChance ? pickRandom(rivals).id : null;
}
