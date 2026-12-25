// Turns the state of the game into a picture for the 3D studio. Sits behind every screen and is never closed.

import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { biggestBlock, lookOf } from "./FloorBoard.tsx";
import { categoryName, findPlayer, isMyMove, ordinal } from "./helpers.ts";
import { useMe } from "./me.ts";
import { hasHumanDuel, type Show } from "./useShow.ts";
import { figureColors, type RoomView } from "../../shared/protocol.ts";
import type { Label, Mood, Person, ScreenContent, ShotName, Studio, StudioPicture } from "./studio/types.ts";

// The home screen shows a floor with people on it, so you see at once what the game is
const demoCategories = ["Dogs", "Space", "Movie Quotes", "Flags", "", "Riddles", "Desserts", "", "Quick Math"];

function homePicture(name: string, color: number): StudioPicture {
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
            ownerId: owner, category: demoCategories[i], player: "", isMe: false, look: "blue", block: { row: Math.floor(i / 3), column: i % 3, width: 1, height: 1 },
        })),
        active: null, activeIsMe: false, myMove: false, screen: { type: "logo" },
    };
}

// In the lobby nobody owns a square yet: the first player stands in the middle, the others around them
function lobbyOwners(room: RoomView): string[] {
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

// Who the light is on
export function litPlayer(room: RoomView, show: Show): string | null {
    if (room.phase === "randomizer") return show.spot ?? room.challengerId;
    if (room.phase === "duelOver") return room.duel?.winnerId ?? null;
    if (room.phase === "gameOver") return room.winnerId;
    return room.challengerId;
}

function gamePicture(game: Game, room: RoomView, show: Show): StudioPicture {
    const isMe = (id: string | null) => id === game.playerId;
    const inLobby = room.phase === "lobby";
    const owners = inLobby ? lobbyOwners(room) : room.owners;
    const size = Math.sqrt(owners.length);
    const myMove = isMyMove(room, game.playerId);
    const picking = room.phase === "challenge" && myMove;
    const lit = inLobby ? game.playerId : litPlayer(room, show);
    const floorProps = { game: game, room: room, lit: lit, options: room.phase === "challenge" ? room.options : [], onPick: picking ? () => {} : null };
    const look = (owner: string) => owner === "" ? "faded" as const : lookOf(owner, floorProps);

    const labels: Label[] = Array.from(new Set(owners)).filter((owner) => owner !== "").map((owner) => {
        const player = findPlayer(room, owner)!;
        return {
            ownerId: owner, category: categoryName(game, player.categoryId) || (inLobby ? "Choosing" : ""), player: isMe(owner) ? "You" : player.name,
            isMe: isMe(owner), look: look(owner), block: biggestBlock(owners, size, owner),
        };
    });

    // who is up on the stage?
    const duel = room.duel;
    const bigDuel = duel !== null && hasHumanDuel(room);
    const finalGoesOn = room.final !== null && !Object.values(room.final.wins).includes(2);
    const winnerWalksBack = room.phase === "duelOver" && show.late && !finalGoesOn;
    const onStage = bigDuel && (room.phase === "intro" || room.phase === "duel" || (room.phase === "duelOver" && !winnerWalksBack));

    const people: Person[] = [];
    for (const player of room.players) {
        const isDuelist = duel !== null && (player.id === duel.challenger.playerId || player.id === duel.defender.playerId);
        const staysOnStage = onStage && isDuelist;
        if (player.eliminated && !(staysOnStage && !show.late)) continue;
        let place: Person["place"] = "floor";
        let mood: Mood = "idle";
        if (staysOnStage) {
            place = player.id === duel!.challenger.playerId ? "left" : "right";
            mood = room.phase !== "duelOver" ? "ready" : duel!.winnerId === player.id ? "cheer" : "sad";
        }
        if (room.phase === "duelOver" && duel?.winnerId === player.id) mood = "cheer";
        if (room.phase === "randomizer" && !show.spot && room.challengerId === player.id) mood = "cheer";
        if (room.phase === "gameOver" && room.winnerId === player.id) {
            place = "winner";
            mood = "cheer";
        }
        if (inLobby && player.categoryId !== null && isMe(player.id)) mood = "dance";
        people.push({
            id: isMe(player.id) ? "me" : player.id, color: figureColors[player.color], tag: isMe(player.id) && !staysOnStage ? "You" : "",
            place: place, ownerId: player.id, mood: mood,
        });
    }

    let shot: ShotName = "floor";
    let focus: string[] = [];
    const landed = findPlayer(room, room.challengerId);
    if (inLobby) shot = "lobby";
    if (room.phase === "randomizer" && !show.spot && landed && !landed.isBot) {
        shot = "spotlight";
        focus = [landed.id];
    }
    if (picking) {
        shot = "pick";
        focus = room.options.concat(game.playerId);
    }
    if (bigDuel && room.phase === "intro") shot = show.late ? "duel" : "walk";
    if (room.phase === "duel") shot = "duel";
    if (room.phase === "duelOver" && onStage) shot = "result";
    if (room.phase === "gameOver") shot = "champion";

    // which side of the podium is lit
    let active: "left" | "right" | null = null;
    let activeId: string | null = null;
    if (duel && room.phase === "duel") activeId = duel.activePlayerId;
    if (duel && room.phase === "duelOver") activeId = duel.winnerId;
    if (duel && activeId) active = activeId === duel.challenger.playerId ? "left" : "right";

    return {
        roomCode: room.code, owners: owners, looks: owners.map(look), labels: labels, flipDelay: bigDuel ? 4200 : 400,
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
            type: "title", small: room.final ? "The final, round " + room.final.round : nameOf(duel.challenger.playerId) + " vs " + nameOf(duel.defender.playerId),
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

export function StudioView({ game, show, onFlat }: { game: Game; show: Show; onFlat: () => void }) {
    const holder = useRef<HTMLDivElement>(null);
    const studio = useRef<Studio | null>(null);
    const [ready, setReady] = useState(false);
    const [, setTick] = useState(0);
    const me = useMe();
    const room = game.room;

    useEffect(() => {
        if (studio.current) return;
        // three.js is big, so the page is usable before it has arrived
        import("./studio/studio.ts").then((module) => {
            if (studio.current) return;
            studio.current = module.createStudio(holder.current!);
            setReady(true);
        }).catch(onFlat);       // no 3D in this browser
    }, []);

    // counts down on the giant screen after a pass
    const waiting = room?.phase === "duel" && room.duel?.question === null;
    useEffect(() => {
        if (!waiting) return;
        const timer = setInterval(() => setTick((tick) => tick + 1), 250);
        return () => clearInterval(timer);
    }, [waiting]);

    useEffect(() => {
        if (!studio.current) return;
        studio.current.show(room ? gamePicture(game, room, show) : homePicture(me.name, me.color));
        const picking = room !== null && room.phase === "challenge" && room.challengerId === game.playerId;
        studio.current.onPick(picking ? (ownerId) => send({ type: "challenge", opponentId: ownerId }) : null);
    });

    let description = "The studio";
    if (room && room.phase !== "lobby") {
        const standing = room.players.filter((player) => !player.eliminated);
        description = "The floor. " + standing.map((player) => player.name + ", " + categoryName(game, player.categoryId) + ", squares: " + player.squares).join("; ")
            + (room.phase === "gameOver" ? ". You finished " + ordinal(findPlayer(room, game.playerId)?.place ?? 0) : "");
    }
    return <div ref={holder} className={"studio" + (ready ? " ready" : "")} role="img" aria-label={description} />;
}
