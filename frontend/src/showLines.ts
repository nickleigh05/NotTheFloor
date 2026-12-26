// What you hear when the game moves on: a sentence of the announcer, the crowd, the hit when the light lands.
// This file only decides, ShowSounds.tsx plays it. The announcer never says an answer.

import { duelSize, type CategoryInfo, type DailyView, type RoomView } from "../../shared/protocol.ts";

export type Crowd = "cheer" | "party" | "ooh";      // party = the longest and loudest one, for the winner

export type Cue = {
    say: string;                // "" = nothing
    crowd: Crowd | null;
    landed: boolean;            // the randomizer just stopped on somebody
};

// Everything that can make a sound, as it is right now
export type Moment = {
    room: RoomView | null;
    daily: DailyView | null;
    landed: boolean;            // the light of the randomizer stands still
    guess: { result: string } | null;       // the last guess at the podium
};

export const nothingYet: Moment = { room: null, daily: null, landed: false, guess: null };

const longestName = 20;
const goodDaily = 5;            // squares of the Daily Floor that are worth a cheer

// Names come from strangers and can hold hearts and dots, which a computer voice would read out one by one
export function spokenName(name: string): string {
    const words = name.replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
    return Array.from(words).slice(0, longestName).join("").trim() || "Somebody";
}

export function cueFor(before: Moment, now: Moment, categories: CategoryInfo[]): Cue {
    const cue: Cue = { say: "", crowd: null, landed: false };

    const missedByALetter = now.guess !== before.guess && now.guess?.result === "close";
    if (missedByALetter) cue.crowd = "ooh";
    if (before.daily?.phase === "running" && now.daily?.phase === "done") cue.crowd = dailyCrowd(now.daily);

    // just walked in, or back after losing the connection: that is not news
    const { room } = now;
    if (!room || before.room?.code !== room.code) return cue;

    if (now.landed && !before.landed) {
        cue.landed = true;
        cue.say = nameIn(room, room.challengerId) + ", you're up!";
    }
    if (before.room.phase === room.phase) return cue;

    if (room.phase === "intro" && hasHuman(room)) cue.say = introLine(room, categories);
    if (room.phase === "duelOver") {
        cue.say = resultLine(room);
        if (hasHuman(room)) cue.crowd = "cheer";
    }
    if (room.phase === "swapped") {
        cue.say = nameIn(room, room.swap!.byId) + " swaps with " + nameIn(room, room.swap!.withId) + ".";
        cue.crowd = "ooh";
    }
    if (room.phase === "gameOver" && room.size === duelSize) {
        cue.say = resultLine(room);
        cue.crowd = "cheer";
    } else if (room.phase === "gameOver") {
        cue.say = nameIn(room, room.winnerId) + " takes the whole floor!";
        cue.crowd = "party";
    }
    return cue;
}

function nameIn(room: RoomView, playerId: string | null): string {
    return spokenName(room.players.find((player) => player.id === playerId)?.name ?? "");
}

// Two bots are done in a second, too fast for a whole introduction
function hasHuman(room: RoomView): boolean {
    const duelists = [room.duel?.challenger.playerId, room.duel?.defender.playerId];
    return room.players.some((player) => !player.isBot && duelists.includes(player.id));
}

function introLine(room: RoomView, categories: CategoryInfo[]): string {
    const duel = room.duel!;
    const challenger = nameIn(room, duel.challenger.playerId);
    const defender = nameIn(room, duel.defender.playerId);
    const category = categories.find((candidate) => candidate.id === duel.categoryId)?.name ?? "";
    if (duel.isGolden) return "The Golden Square! " + challenger + " against " + defender + ", in " + category + ".";
    if (room.size === duelSize) return challenger + " against " + defender + ", in " + category + ".";
    if (!room.final) return challenger + " challenges " + defender + ", in " + category + ".";
    if (room.final.round === 1) return "The final! " + challenger + " against " + defender + ", in " + category + ".";
    if (room.final.round === 2) return "Round two, in " + category + ".";
    return "The last round decides it all, in " + category + ".";
}

function resultLine(room: RoomView): string {
    const duel = room.duel!;
    const winner = nameIn(room, duel.winnerId);
    if (room.final) return winner + " takes round " + ["one", "two", "three"][room.final.round - 1] + ".";
    const loserId = duel.winnerId === duel.challenger.playerId ? duel.defender.playerId : duel.challenger.playerId;
    return winner + " beats " + nameIn(room, loserId) + ".";
}

function dailyCrowd(daily: DailyView): Crowd | null {
    const won = daily.squares.filter((square) => square.result === "won").length;
    if (won === daily.squares.length) return "party";
    return won >= goodDaily ? "cheer" : null;
}
