// The rules of one duel: two clocks, whose turn it is, and the wait after a pass.
// Every function returns a new state and changes nothing itself. The time always comes in from outside.

export const duelClockMs = 45000;
export const passWaitMs = 3000;

export type Side = "A" | "B";       // A is always the challenger

export type DuelState = {
    remainingMs: Record<Side, number>;
    activeSide: Side;
    lockedUntilMs: number;          // nobody can answer before this moment
};

export function otherSide(side: Side): Side {
    return side === "A" ? "B" : "A";
}

// The challenger goes first. The clocks only differ when someone has a time boost.
export function createDuel(startMsA: number, startMsB: number): DuelState {
    return { remainingMs: { A: startMsA, B: startMsB }, activeSide: "A", lockedUntilMs: 0 };
}

export function switchTurn(duel: DuelState): DuelState {
    return { remainingMs: duel.remainingMs, activeSide: otherSide(duel.activeSide), lockedUntilMs: duel.lockedUntilMs };
}

// It stays your turn and your clock keeps running, but the next question has to wait
export function pass(duel: DuelState, nowMs: number): DuelState {
    return { remainingMs: duel.remainingMs, activeSide: duel.activeSide, lockedUntilMs: nowMs + passWaitMs };
}

export function unlock(duel: DuelState): DuelState {
    return { remainingMs: duel.remainingMs, activeSide: duel.activeSide, lockedUntilMs: 0 };
}

export function isLocked(duel: DuelState, nowMs: number): boolean {
    return nowMs < duel.lockedUntilMs;
}

// Only the clock of the active player runs
export function tickDown(duel: DuelState, elapsedMs: number): DuelState {
    const left = Math.max(0, duel.remainingMs[duel.activeSide] - elapsedMs);
    const remainingMs = duel.activeSide === "A"
        ? { A: left, B: duel.remainingMs.B }
        : { A: duel.remainingMs.A, B: left };
    return { remainingMs: remainingMs, activeSide: duel.activeSide, lockedUntilMs: duel.lockedUntilMs };
}

// Out of time means you lose, so the other player is the winner
export function getWinner(duel: DuelState): Side | null {
    if (duel.remainingMs.A <= 0) return "B";
    if (duel.remainingMs.B <= 0) return "A";
    return null;
}
