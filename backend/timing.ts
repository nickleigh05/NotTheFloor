// How long everything takes, in milliseconds.

import { duelClockMs } from "./gameLogic.ts";

export type Timing = {
    duelClock: number;
    publicLobby: number;
    rival: number;              // 1 against 1: how long to wait for a person before a bot steps in
    randomizer: number;
    challenge: number;
    intro: number;
    duelOver: number;
    decision: number;
    twist: number;              // to see what happened: a golden square, or two swapped categories
    absent: number;             // how long to wait for bots and disconnected players
    botThink: number;           // slowest bot answer at level 0, see bot_levels in schema.sql
};

export const normalTiming: Timing = {
    duelClock: duelClockMs,
    publicLobby: 45000,
    rival: 15000,
    randomizer: 4000,
    challenge: 25000,
    intro: 6500,                // time to walk up to the podium
    duelOver: 6500,
    decision: 15000,
    twist: 4500,
    absent: 1200,
    botThink: 12000,            // easy at first, the bots get faster when you win
};

// speed 10 = everything ten times faster, for tests
export function timingAtSpeed(speed: number): Timing {
    return {
        duelClock: normalTiming.duelClock / speed,
        publicLobby: normalTiming.publicLobby / speed,
        rival: normalTiming.rival / speed,
        randomizer: normalTiming.randomizer / speed,
        challenge: normalTiming.challenge / speed,
        intro: normalTiming.intro / speed,
        duelOver: normalTiming.duelOver / speed,
        decision: normalTiming.decision / speed,
        twist: normalTiming.twist / speed,
        absent: normalTiming.absent / speed,
        botThink: normalTiming.botThink / speed,
    };
}
