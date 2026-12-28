// The line at the top of the floor screen: what is happening, and what you can do about it.

import type { Game } from "./connection.ts";
import { categoryName, findPlayer, isMyMove, ordinal } from "./helpers.ts";
import type { Show } from "./useShow.ts";
import { duelSize, type DuelView, type RoomView } from "../../shared/protocol.ts";

export type FloorText = {
    title: string;
    detail: string;
    celebrate: boolean;         // yellow screen for good news that needs no answer
};

export function floorText(game: Game, room: RoomView, show: Show): FloorText {
    const me = findPlayer(room, game.playerId);         // undefined on a TV
    const myMove = isMyMove(room, game.playerId);
    const iAmPicked = room.challengerId === game.playerId;
    const challengerName = findPlayer(room, room.challengerId)?.name ?? "";
    const nameOf = (playerId: string | null) => playerId === game.playerId ? "You" : findPlayer(room, playerId)?.name ?? "";

    const playing = me !== undefined && !me.eliminated;
    // while others decide. Whoever only watches never has anything to do, so they read what is going on instead
    const waiting = (forWatchers: string) => playing ? "Nothing to do right now." : forWatchers;

    switch (room.phase) {
        case "randomizer":
            if (show.spot) return { title: "Who plays next?", detail: "The floor is choosing a challenger.", celebrate: false };
            return iAmPicked
                ? { title: "You're up!", detail: "Get ready to pick a rival.", celebrate: true }
                : { title: challengerName + " is up", detail: "They pick a neighbor to duel.", celebrate: false };
        case "challenge":
            if (myMove) return { title: "Your turn! Pick a rival", detail: (room.hasTv ? "Tap a name below." : "Tap a flashing square, or a name below.") + " You'll play in their category.", celebrate: false };
            return {
                title: challengerName + " is picking a rival",
                detail: !playing ? "It has to be a neighbor, and they play in the rival's category."
                    : room.options.includes(game.playerId) ? "It could be you, get ready!" : "You're safe, they can't reach you.",
                celebrate: false,
            };
        case "intro":
            return {
                title: nameOf(room.duel!.challenger.playerId) + " vs " + nameOf(room.duel!.defender.playerId),
                detail: "Two bots play " + categoryName(game, room.duel!.categoryId) + ".",
                celebrate: false,
            };
        case "duelOver":
            return duelOverText(game, room, room.duel!, nameOf);
        case "prize": {
            const why = room.duel!.isGolden ? "the Golden Square" : "three duels in a row";
            if (!myMove) {
                return {
                    title: challengerName + " picks a prize", detail: "For " + why + ". They may swap categories with "
                        + (room.options.includes(game.playerId) ? "you." : "somebody."), celebrate: false,
                };
            }
            return {
                title: "Your turn! Pick a prize",
                detail: "You won " + why + ". Tap a " + (room.hasTv ? "name" : "square") + " to swap categories, or " + (me!.hasBoost ? "keep yours." : "take 5 extra seconds."),
                celebrate: false,
            };
        }
        case "swapped": {
            const { byId, withId } = room.swap!;
            const now = (playerId: string) => categoryName(game, findPlayer(room, playerId)!.categoryId);
            const iSwapped = byId === game.playerId || withId === game.playerId;
            const other = byId === game.playerId ? withId : byId;
            return {
                title: withId === game.playerId ? nameOf(byId) + " took your category!" : nameOf(byId) + " swapped with " + nameOf(withId),
                detail: iSwapped ? "You now have " + now(game.playerId) + ". " + nameOf(other) + " has " + now(other) + "."
                    : nameOf(byId) + " now has " + now(byId) + ", " + nameOf(withId) + " has " + now(withId) + ".",
                celebrate: false,
            };
        }
        case "decision":
            if (!myMove) return { title: challengerName + " is deciding", detail: waiting("Duel again, or let the floor choose someone else?"), celebrate: false };
            return { title: "Your turn! Keep going?", detail: prizeText(room.size, 3 - me!.streak), celebrate: false };
        case "finalPick":
            return {
                title: myMove ? "Your turn! Pick the first category" : "The final! " + challengerName + " picks first",
                detail: "Best of three rounds. If it's tied, a mystery category decides.",
                celebrate: false,
            };
        case "gameOver": {
            if (room.size === duelSize) return quickDuelText(game, room);
            const iWon = room.winnerId === game.playerId;
            const best = room.players.slice().sort((a, b) => b.crowdPoints - a.crowdPoints)[0];
            const audience = best.crowdPoints === 0 ? "" : "Best in the audience: " + nameOf(best.id) + " with "
                + best.crowdPoints + (best.crowdPoints === 1 ? " point. " : " points. ");
            const result = !me || me.place === null ? "" : "You finished " + ordinal(me.place) + " of " + room.size + " and won "
                + me.duelsWon + (me.duelsWon === 1 ? " duel. " : " duels. ");
            return {
                title: iWon ? "The whole floor is yours!" : nameOf(room.winnerId) + " takes the whole floor",
                detail: result + audience + (room.hostId === game.playerId
                    ? "Play again to go back to the room and pick new categories." : findPlayer(room, room.hostId)?.name + " can start a new game."),
                celebrate: iWon,
            };
        }
        default:
            return { title: "", detail: "", celebrate: false };     // the lobby and duels have their own screens
    }
}

// 1 against 1: who won, how it stands and if there is a rematch
function quickDuelText(game: Game, room: RoomView): FloorText {
    const me = findPlayer(room, game.playerId);         // undefined on a TV
    const rival = room.players.find((player) => player.id !== game.playerId)!;
    const iWon = room.winnerId === game.playerId;
    const answer = game.reveal?.reason === "timeout" ? "The answer was " + game.reveal.answer + ". " : "";
    if (!me) {
        const winner = findPlayer(room, room.winnerId)!;
        const loser = room.players.find((player) => player !== winner)!;
        return { title: winner.name + " beats " + loser.name, detail: answer + "It stands at " + winner.duelsWon + " to " + loser.duelsWon + ".", celebrate: false };
    }
    let next = "";
    if (!rival.connected) next = rival.name + " left.";
    else if (rival.wantsRematch) next = rival.name + " wants a rematch!";
    else if (me.wantsRematch) next = "Waiting for " + rival.name + ".";
    return {
        title: iWon ? "You beat " + rival.name + "!" : rival.name + " beat you",
        detail: answer + "It stands at " + me.duelsWon + " to " + rival.duelsWon + ". " + next,
        celebrate: iWon,
    };
}

function duelOverText(game: Game, room: RoomView, duel: DuelView, nameOf: (playerId: string | null) => string): FloorText {
    const loserId = duel.winnerId === duel.challenger.playerId ? duel.defender.playerId : duel.challenger.playerId;
    const iWon = duel.winnerId === game.playerId;
    const iLost = loserId === game.playerId;
    const winner = nameOf(duel.winnerId);
    const me = findPlayer(room, game.playerId);         // undefined on a TV

    let detail = winner + " now holds " + findPlayer(room, duel.winnerId)!.squares + " squares.";
    if (me && iWon) {
        detail = "You hold " + me.squares + " squares and defend " + categoryName(game, me.categoryId) + "."
            + (me.hasBoost ? " You have a 5 second time boost to use before a duel." : "");
    }
    if (me && iLost) detail = "Your clock ran out, so you're off the floor in " + ordinal(me.place ?? 0) + " place.";
    if (room.final) {
        const wins = room.final.wins;
        detail = "Round " + room.final.round + " of the final. It stands at " + wins[duel.winnerId!] + " to " + wins[loserId] + ".";
    }
    // the duel ended on this question, so tell everybody what it was
    if (game.reveal?.reason === "timeout") detail = "The answer was " + game.reveal.answer + ". " + detail;

    return {
        title: iWon ? "You beat " + nameOf(loserId) + "!" : iLost ? winner + " beat you" : winner + " beats " + nameOf(loserId),
        detail: detail,
        celebrate: iWon,
    };
}

function prizeText(size: number, winsNeeded: number): string {
    if (size < 9) return "Duel another neighbor, or let the floor choose who plays next.";
    if (winsNeeded === 3) return "Win three duels without stopping and you pick a prize.";
    return winsNeeded + (winsNeeded === 1 ? " more win" : " more wins") + " without stopping and you pick a prize.";
}
