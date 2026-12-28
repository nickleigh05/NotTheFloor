// Turns the state of the game into a picture for the 3D studio: who stands where, which shot, what is on the giant screen.

import type { Game } from "./connection.ts";
import { biggestBlock, brightPlayers, goldenPlayer, litPlayer, lookOf } from "./floorLayout.ts";
import { categoryName, findPlayer, isMyMove, isPicking } from "./helpers.ts";
import { hasHumanDuel, type Show } from "./useShow.ts";
import { duelSize, figureColors, type DailyView, type PlayerView, type RoomView } from "../../shared/protocol.ts";
import type { Label, Mood, Person, ScreenContent, ShotName, StudioPicture } from "./studio/types.ts";

// The home screen shows a floor with people on it, so you see at once what the game is
const demoCategories = ["Dogs", "Space", "Movie Quotes", "Flags", "", "Riddles", "Desserts", "", "Quick Math"];

export function homePicture(name: string, color: number): StudioPicture {
    const owners = demoCategories.map((_, i) => "demo" + i);
    const people: Person[] = [];
    owners.forEach((owner, i) => {
        if (i === 4 || i === 7) return;         // room for you in front
        people.push({ id: owner, color: figureColors[(color + 3 + i * 2) % 20], tag: "", place: "floor", ownerId: owner, mood: i % 3 === 0 ? "dance" : "idle" });
    });
    people.push({ id: "me", color: figureColors[color], tag: name.trim() === "" ? "You" : name.trim(), place: "hero", ownerId: "", mood: "idle" });
    return {
        roomCode: "", owners: owners, looks: owners.map(() => "blue"), flipDelay: 0, people: people, shot: "home", focus: [],
        labels: owners.map((owner, i) => ({
            ownerId: owner, category: demoCategories[i], player: "", color: "", isMe: false, look: "blue", block: { row: Math.floor(i / 3), column: i % 3, width: 1, height: 1 },
        })),
        active: null, activeIsMe: false, myMove: false, screen: { type: "logo" },
    };
}

// The Daily Floor: you alone at the podium, and afterwards the floor with the squares you won
export function dailyPicture(game: Game, daily: DailyView, color: number): StudioPicture {
    const done = daily.phase === "done";
    const owners = daily.squares.map((square) => square.categoryId);
    const looks = daily.squares.map((square) => square.result === "missed" ? "faded" as const : "blue" as const);
    const won = daily.squares.filter((square) => square.result === "won").length;
    let screen: ScreenContent = { type: "title", small: "Daily Floor " + daily.number, big: "Get ready", note: "Nine squares, " + daily.clockMs / 1000 + " seconds", emoji: false };
    if (done) screen = { type: "title", small: "Daily Floor " + daily.number, big: won + " of 9", note: "squares are yours", emoji: false };
    if (daily.question) {
        const isAlbum = daily.squares.find((square) => square.result === "open")!.categoryId === "album-covers";
        screen = { type: "question", question: daily.question, isAlbum: isAlbum };
    }
    return {
        roomCode: "daily", owners: owners, looks: looks, flipDelay: 0,
        labels: owners.map((owner, i) => ({
            ownerId: owner, category: categoryName(game, owner), player: "", color: "", isMe: false, look: looks[i], block: { row: Math.floor(i / 3), column: i % 3, width: 1, height: 1 },
        })),
        people: [{
            id: "me", color: figureColors[color], tag: "", place: done ? "hero" : "left", ownerId: "", mood: !done ? "ready" : won >= 5 ? "cheer" : "idle",
        }],
        shot: done ? "home" : "duel", focus: [], active: done ? null : "left", activeIsMe: !done, myMove: daily.phase === "running", screen: screen,
    };
}

// In the lobby nobody owns a square yet: the first player stands in the middle, the others around them
function lobbyOwners(room: RoomView): string[] {
    if (room.size === duelSize) {
        const [first, second] = [room.players[0]?.id ?? "", room.players[1]?.id ?? ""];        // a TV waits in an empty room
        return [first, second, first, second];
    }
    const across = Math.sqrt(room.size);
    const middle = (across - 1) / 2;
    const order = Array.from({ length: room.size }, (_, i) => i).sort((a, b) => {
        const far = (i: number) => Math.hypot(i % across - middle, (Math.floor(i / across) - middle) * 1.1);
        return far(a) - far(b);
    });
    const owners: string[] = Array.from({ length: room.size }, () => "");
    room.players.forEach((player, i) => { owners[order[i]] = player.id; });
    return owners;
}

// Does the podium still belong to the duelists, or are they on their way back to the floor?
function isStageInUse(room: RoomView, show: Show): boolean {
    if (room.phase === "intro" || room.phase === "duel") return true;
    const finalGoesOn = room.final !== null && !Object.values(room.final.wins).includes(2);
    return room.phase === "duelOver" && (!show.late || finalGoesOn);
}

function isOnStage(room: RoomView, playerId: string, onStage: boolean): boolean {
    return onStage && (room.duel!.challenger.playerId === playerId || room.duel!.defender.playerId === playerId);
}

// Whoever is out disappears, but the loser of a duel stays at the podium for a moment
function isVisible(room: RoomView, show: Show, player: PlayerView, onStage: boolean): boolean {
    return !player.eliminated || (isOnStage(room, player.id, onStage) && !show.late);
}

function placePerson(game: Game, room: RoomView, show: Show, player: PlayerView, onStage: boolean): Person {
    const isMe = player.id === game.playerId;
    const atPodium = isOnStage(room, player.id, onStage);
    let place: Person["place"] = "floor";
    let mood: Mood = "idle";
    if (atPodium) {
        place = player.id === room.duel!.challenger.playerId ? "left" : "right";
        mood = room.phase === "duelOver" ? "sad" : "ready";
    }
    if (room.phase === "duelOver" && room.duel?.winnerId === player.id) mood = "cheer";
    if (room.phase === "randomizer" && !show.spot && room.challengerId === player.id) mood = "cheer";
    if (room.phase === "gameOver" && room.winnerId === player.id) {
        place = "winner";
        mood = "cheer";
    }
    if (room.phase === "lobby" && player.categoryId !== null && isMe) mood = "dance";
    return {
        id: isMe ? "me" : player.id, color: figureColors[player.color], tag: isMe && place === "winner" ? "You" : "",       // on the floor your square says it, and a tag would hide the name behind you
        place: place, ownerId: player.id, mood: mood,
    };
}

function chooseShot(game: Game, room: RoomView, show: Show, onStage: boolean): { shot: ShotName; focus: string[] } {
    switch (room.phase) {
        case "lobby":
            return { shot: "lobby", focus: [] };
        case "randomizer": {
            const landed = show.spot ? undefined : findPlayer(room, room.challengerId);
            return landed && !landed.isBot ? { shot: "spotlight", focus: [landed.id] } : { shot: "floor", focus: [] };
        }
        case "challenge":
            return isMyMove(room, game.playerId) ? { shot: "pick", focus: room.options.concat(game.playerId) } : { shot: "floor", focus: [] };
        case "swapped":
            return { shot: "pick", focus: brightPlayers(room) };
        case "intro":
            // first a look at the golden square
            if (room.duel!.isGolden && !show.late) return { shot: "pick", focus: [room.duel!.defender.playerId] };
            return { shot: !onStage ? "floor" : show.late ? "duel" : "walk", focus: [] };
        case "duel":
            return { shot: "duel", focus: [] };
        case "duelOver":
            return { shot: onStage ? "result" : "floor", focus: [] };
        case "gameOver":
            return { shot: "champion", focus: [] };
        default:
            return { shot: "floor", focus: [] };
    }
}

export function gamePicture(game: Game, room: RoomView, show: Show): StudioPicture {
    const isMe = (id: string | null) => id === game.playerId;
    const inLobby = room.phase === "lobby";
    const owners = inLobby ? lobbyOwners(room) : room.owners;
    const choosing = inLobby && !(room.isPublic && room.size === duelSize);     // against a stranger the floor picks the category
    const size = Math.sqrt(owners.length);
    const myMove = isMyMove(room, game.playerId);
    const picking = isPicking(room, game.playerId);
    const lit = inLobby ? game.playerId : litPlayer(room, show);
    const lighting = { myId: game.playerId, lit: lit, options: brightPlayers(room), iChoose: picking, golden: goldenPlayer(room) };
    const look = (owner: string) => owner === "" ? "faded" as const : lookOf(owner, lighting);

    const labels: Label[] = Array.from(new Set(owners)).filter((owner) => owner !== "").map((owner) => {
        const player = findPlayer(room, owner)!;
        return {
            ownerId: owner, category: categoryName(game, player.categoryId) || (choosing ? "Choosing" : ""), player: isMe(owner) ? "You" : player.name,
            color: figureColors[player.color], isMe: isMe(owner), look: look(owner), block: biggestBlock(owners, size, owner),
        };
    });

    const duel = room.duel;
    const bigDuel = duel !== null && hasHumanDuel(room);
    const onStage = bigDuel && isStageInUse(room, show);
    const people = room.players.filter((player) => isVisible(room, show, player, onStage)).map((player) => placePerson(game, room, show, player, onStage));
    const { shot, focus } = chooseShot(game, room, show, onStage);

    // which side of the podium is lit
    let active: "left" | "right" | null = null;
    let activeId: string | null = null;
    if (duel && room.phase === "duel") activeId = duel.activePlayerId;
    if (duel && room.phase === "duelOver") activeId = duel.winnerId;
    if (duel && activeId) active = activeId === duel.challenger.playerId ? "left" : "right";

    return {
        roomCode: room.code, owners: owners, looks: owners.map(look), labels: labels,
        flipDelay: room.phase === "swapped" ? 600 : bigDuel && room.phase === "duelOver" ? 4200 : 400,
        swapped: room.phase === "swapped" ? brightPlayers(room) : [],
        people: people, shot: shot, focus: focus, active: active, activeIsMe: isMe(activeId),
        myMove: myMove || (isMe(lit) && !inLobby && (room.phase === "duelOver" || room.phase === "gameOver" || (room.phase === "randomizer" && !show.spot))),
        screen: screenContent(game, room, bigDuel),
    };
}

function screenContent(game: Game, room: RoomView, bigDuel: boolean): ScreenContent {
    const duel = room.duel;
    const nameOf = (id: string | null) => id === game.playerId ? "You" : findPlayer(room, id)?.name ?? "";
    if (room.phase === "gameOver") {
        return { type: "title", small: "The whole floor belongs to", big: nameOf(room.winnerId), note: "", emoji: false };
    }
    if (!duel || !bigDuel) return { type: "logo" };
    if (room.phase === "intro") {
        const first = nameOf(duel.challenger.playerId);
        const kind = game.categories.find((category) => category.id === duel.categoryId)?.kind;
        return {
            type: "title", golden: duel.isGolden,
            small: duel.isGolden ? "★ The Golden Square ★" : room.final ? "The final, round " + room.final.round : nameOf(duel.challenger.playerId) + " vs " + nameOf(duel.defender.playerId),
            big: categoryName(game, duel.categoryId), note: first === "You" ? "You go first" : first + " goes first", emoji: kind === "emoji",
        };
    }
    if (room.phase === "duel") {
        if (duel.question) return { type: "question", question: duel.question, isAlbum: duel.categoryId === "album-covers" };
        const elapsed = performance.now() - game.receivedAt;
        const answer = game.reveal?.reason === "pass" ? game.reveal.answer : "";
        return { type: "wait", seconds: Math.max(1, Math.ceil((duel.lockedMs - elapsed) / 1000)), answer: answer };
    }
    if (room.phase === "duelOver") {
        const winner = findPlayer(room, duel.winnerId);
        const squares = room.final ? room.final.wins[duel.winnerId!] + " of 2 rounds won" : winner?.squares + " squares now";
        return { type: "title", small: duel.winnerId === game.playerId ? "You win the duel" : "Winner of the duel", big: nameOf(duel.winnerId), note: squares, emoji: false };
    }
    return { type: "logo" };
}
