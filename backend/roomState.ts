// What a room remembers about its game, and the part of it that browsers get to see.

import { tickDown, type DuelState, type Side } from "./gameLogic.ts";
import { countSquares, getNeighbors, type Floor } from "./floor.ts";
import type { QuestionDeck } from "./questionDeck.ts";
import type { Question } from "./questions.ts";
import type { DuelistView, DuelView, Phase, PlayerView, QuestionView, RoomView, SwapView } from "../shared/protocol.ts";

export type Player = {
    id: string;
    name: string;
    color: number;
    isBot: boolean;
    botSkill: number;           // 0 = slow, 1 = fast
    connected: boolean;
    hasLeft: boolean;           // pressed leave, so unlike a lost connection they don't come back
    categoryId: string | null;
    eliminated: boolean;
    hasDueled: boolean;
    streak: number;
    hasBoost: boolean;
    duelsWon: number;
    place: number | null;
    crowdPoints: number;        // right answers while others were in a duel
    crowdQuestionId: number;    // the last question that gave a point, 0 = none yet
    wantsRematch: boolean;
};

export type Duel = {
    state: DuelState;           // side A is the challenger, side B the defender
    ids: Record<Side, string>;
    boosted: Record<Side, boolean>;
    categoryId: string;
    isGolden: boolean;
    deck: QuestionDeck;
    question: Question | null;
    slowestBotMs: number;
    lastTickMs: number;
    winnerId: string | null;
};

export type Final = {
    round: number;
    wins: Record<string, number>;
    unplayed: string[];         // the finalists' two categories, removed once played
};

export type RoomState = {
    code: string;
    isPublic: boolean;
    size: number;
    hostId: string;
    tvs: string[];
    phase: Phase;
    phaseEndsMs: number | null;
    canAddTime: () => boolean;
    players: Player[];
    floor: Floor | null;
    challengerId: string | null;
    duel: Duel | null;
    final: Final | null;
    swap: SwapView | null;
    winnerId: string | null;
};

// Time until the phase ends by itself, null = no limit
export function phaseMsLeft(room: RoomState, nowMs: number): number | null {
    return room.phaseEndsMs === null ? null : Math.max(0, Math.round(room.phaseEndsMs - nowMs));
}

// Never put an answer in here, or where the Golden Square is hidden
export function viewRoom(room: RoomState, nowMs: number): RoomView {
    return {
        code: room.code,
        isPublic: room.isPublic,
        size: room.size,
        hostId: room.hostId,
        hasTv: room.tvs.length > 0,
        phase: room.phase,
        phaseMsLeft: phaseMsLeft(room, nowMs),
        canAddTime: room.canAddTime(),
        players: room.players.map((player) => viewPlayer(player, room.floor)),
        owners: room.floor ? room.floor.owners : [],
        challengerId: room.challengerId,
        options: listOptions(room),
        swap: room.phase === "swapped" ? room.swap : null,
        duel: room.duel ? viewDuel(room.duel, room.phase === "duel", nowMs) : null,
        final: room.final ? { round: room.final.round, wins: room.final.wins } : null,
        winnerId: room.winnerId,
    };
}

function listOptions(room: RoomState): string[] {
    if (room.phase === "challenge") return getNeighbors(room.floor!, room.challengerId!);
    if (room.phase === "prize") return room.players.filter((player) => !player.eliminated && player.id !== room.challengerId).map((player) => player.id);
    if (room.phase === "finalPick") return room.final!.unplayed;
    return [];
}

function viewPlayer(player: Player, floor: Floor | null): PlayerView {
    return {
        id: player.id,
        name: player.name,
        color: player.color,
        isBot: player.isBot,
        connected: player.connected,
        categoryId: player.categoryId,
        eliminated: player.eliminated,
        squares: floor ? countSquares(floor, player.id) : 0,
        streak: player.streak,
        hasBoost: player.hasBoost,
        duelsWon: player.duelsWon,
        place: player.place,
        crowdPoints: player.crowdPoints,
        wantsRematch: player.wantsRematch,
    };
}

function viewDuel(duel: Duel, isRunning: boolean, nowMs: number): DuelView {
    // the active clock is only updated on events, so subtract what passed since then
    const live = isRunning ? tickDown(duel.state, nowMs - duel.lastTickMs) : duel.state;
    return {
        categoryId: duel.categoryId,
        isGolden: duel.isGolden,
        challenger: viewDuelist(duel, live, "A"),
        defender: viewDuelist(duel, live, "B"),
        activePlayerId: duel.ids[duel.state.activeSide],
        question: duel.question ? viewQuestion(duel.question) : null,
        lockedMs: Math.max(0, Math.round(duel.state.lockedUntilMs - nowMs)),
        winnerId: duel.winnerId,
    };
}

function viewDuelist(duel: Duel, live: DuelState, side: Side): DuelistView {
    return { playerId: duel.ids[side], remainingMs: Math.round(live.remainingMs[side]), boosted: duel.boosted[side] };
}

export function viewQuestion(question: Question): QuestionView {
    return { id: question.id, kind: question.kind, prompt: question.prompt, clue: question.clue, imageUrl: question.imageUrl };
}
