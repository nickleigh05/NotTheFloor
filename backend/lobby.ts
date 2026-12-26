// Keeps track of all rooms and of which player is in which room. Every browser message ends up here.

import { Room, type RoomEvents } from "./room.ts";
import { categories } from "./questions.ts";
import { limits, maxRoomsPerVisitor } from "./limits.ts";
import { pickRandom } from "./shuffle.ts";
import { normalTiming, type Timing } from "./timing.ts";
import { boardSizes, figureColors, type ClientMessage, type PublicRoom, type ServerMessage } from "../shared/protocol.ts";

const maxRooms = 2000;          // somebody alone with bots also needs a whole room
const maxListed = 30;           // public rooms shown on the home screen
const lobbyGraceMs = 15000;     // time to reconnect before losing your spot in a lobby
const emptyRoomMs = 60000;      // a game nobody is watching is closed after this

export class Lobby {

    rooms = new Map<string, Room>();
    roomOfPlayer = new Map<string, Room>();
    graceTimers = new Map<string, NodeJS.Timeout>();        // running for everybody who just lost their connection
    emptyTimers = new Map<string, NodeJS.Timeout>();        // room code -> when to check if anybody is still there
    colorOfPlayer = new Map<string, number>();      // what they asked for, used when they join a room
    events: RoomEvents;
    timing: Timing;

    constructor(events: RoomEvents, timing: Timing = normalTiming) {
        this.events = events;
        this.timing = timing;
    }

    fail(playerId: string, message: string): void {
        this.events.send(playerId, { type: "error", message: message });
    }

    makeCode(): string {
        const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ".split("");       // no I and O, they look like 1 and 0
        while (true) {
            let code = "";
            for (let i = 0; i < 4; i++) {
                code += pickRandom(letters);
            }
            if (!this.rooms.has(code)) return code;
        }
    }

    // The rooms anybody can walk into, the fullest first
    publicRooms(): PublicRoom[] {
        return Array.from(this.rooms.values())
            .filter((room) => room.isPublic && room.canJoin() && room.hasConnectedHumans())
            .map((room) => ({
                code: room.code, hostName: room.getPlayer(room.hostId)?.name ?? "", players: room.players.length, size: room.size, startsInMs: room.msLeft(),
            }))
            .sort((a, b) => b.players - a.players)
            .slice(0, maxListed);
    }

    createRoom(size: number, isPublic: boolean, waitsForPeople: boolean, visitor: string): Room | null {
        const theirs = Array.from(this.rooms.values()).filter((room) => room.openedBy === visitor);
        if (this.rooms.size >= maxRooms || theirs.length >= maxRoomsPerVisitor) return null;
        const room = new Room(this.makeCode(), size, isPublic, this.events, this.timing);
        room.waitsForPeople = waitsForPeople;
        room.openedBy = visitor;
        this.rooms.set(room.code, room);
        return room;
    }

    join(playerId: string, name: string, room: Room): void {
        this.leave(playerId);
        this.roomOfPlayer.set(playerId, room);
        room.addPlayer(playerId, name, false, this.colorOfPlayer.get(playerId));
    }

    leave(playerId: string): void {
        const room = this.roomOfPlayer.get(playerId);
        if (!room) return;
        this.roomOfPlayer.delete(playerId);
        room.leave(playerId);
        this.closeIfEmpty(room);
    }

    closeIfEmpty(room: Room): void {
        // someone may still be on their way back, as long as they did not press leave
        const someoneMayReturn = room.players.some((player) => this.roomOfPlayer.get(player.id) === room);
        if (someoneMayReturn) return this.closeLaterIfEmpty(room);
        this.close(room);
    }

    // Counts from the last time somebody went away
    closeLaterIfEmpty(room: Room): void {
        clearTimeout(this.emptyTimers.get(room.code));
        this.emptyTimers.set(room.code, setTimeout(() => {
            this.emptyTimers.delete(room.code);
            if (!room.hasConnectedHumans()) this.close(room);
        }, emptyRoomMs).unref());
    }

    close(room: Room): void {
        room.clearTimers();
        clearTimeout(this.emptyTimers.get(room.code));
        this.emptyTimers.delete(room.code);
        this.rooms.delete(room.code);
        for (const player of room.players) {
            if (this.roomOfPlayer.get(player.id) === room) {
                this.roomOfPlayer.delete(player.id);
            }
        }
    }

    connected(playerId: string): void {
        clearTimeout(this.graceTimers.get(playerId));
        this.graceTimers.delete(playerId);
        const room = this.roomOfPlayer.get(playerId);
        if (room) room.setConnected(playerId, true);
    }

    disconnected(playerId: string): void {
        this.colorOfPlayer.delete(playerId);
        const room = this.roomOfPlayer.get(playerId);
        if (!room) return;
        room.setConnected(playerId, false);

        this.graceTimers.set(playerId, setTimeout(() => {
            this.graceTimers.delete(playerId);
            if (this.roomOfPlayer.get(playerId) === room && room.phase === "lobby") this.leave(playerId);
        }, lobbyGraceMs).unref());

        this.closeLaterIfEmpty(room);
    }

    // visitor = the internet address this counts for, see limits.ts
    handle(playerId: string, name: string, message: ClientMessage, visitor: string = playerId): void {

        // messages that work without being in a room
        switch (message.type) {
            case "chooseColor": {
                if (!Number.isInteger(message.color) || !figureColors[message.color]) return this.fail(playerId, "Unknown color");
                this.colorOfPlayer.set(playerId, message.color);
                this.roomOfPlayer.get(playerId)?.chooseColor(playerId, message.color);
                return;
            }
            case "createRoom": {
                if (!boardSizes.includes(message.size)) return this.fail(playerId, "Board size must be 4, 9, 16 or 25");
                // everyone needs their own category, plus one spare for the mystery round
                if (message.size >= categories.size) return this.fail(playerId, "Not enough categories for that board. Run: npm run images");
                const room = this.createRoom(message.size, message.isPublic === true, true, visitor);
                if (!room) return this.fail(playerId, "The server is full, try again later");
                return this.join(playerId, name, room);
            }
            case "joinRoom": {
                if (typeof message.code !== "string") return this.fail(playerId, "No room with that code");
                if (limits.wrongCodes.isOver(visitor)) return this.fail(playerId, "Too many wrong codes, try again in 10 minutes");
                const room = this.rooms.get(message.code.trim().toUpperCase());
                if (!room) {
                    limits.wrongCodes.add(visitor);
                    return this.fail(playerId, "No room with that code");
                }
                if (this.roomOfPlayer.get(playerId) === room) return room.sendStateTo(playerId);
                if (!room.canJoin()) return this.fail(playerId, "That room is full or already playing");
                return this.join(playerId, name, room);
            }
            case "quickPlay": {
                const current = this.roomOfPlayer.get(playerId);
                if (current && current.isPublic && current.phase === "lobby") return current.sendStateTo(playerId);
                const open = Array.from(this.rooms.values()).find((room) => room.isPublic && room.canJoin());
                const room = open ?? this.createRoom(9, true, false, visitor);
                if (!room) return this.fail(playerId, "The server is full, try again later");
                return this.join(playerId, name, room);
            }
            case "leaveRoom": {
                this.leave(playerId);
                const reply: ServerMessage = { type: "leftRoom" };
                return this.events.send(playerId, reply);
            }
        }

        const room = this.roomOfPlayer.get(playerId);
        if (!room) return this.fail(playerId, "Join a room first");

        switch (message.type) {
            case "chooseCategory":
                return room.chooseCategory(playerId, message.categoryId);
            case "startGame":
                if (room.phase !== "lobby" || room.hostId !== playerId) return this.fail(playerId, "Only the host can start the game");
                return room.startGame();
            case "challenge":
                return room.challenge(playerId, message.opponentId);
            case "useBoost":
                return room.useBoost(playerId);
            case "guess": {
                if (!Array.isArray(message.guesses)) return this.fail(playerId, "guesses must be a list");
                const guesses = message.guesses.filter((guess) => typeof guess === "string" && guess.trim() !== "")
                    .slice(0, 5).map((guess) => guess.slice(0, 80));
                if (guesses.length === 0) return;
                return room.guess(playerId, guesses);
            }
            case "speech": {
                if (!Array.isArray(message.heard)) return this.fail(playerId, "heard must be a list");
                // the end of a long sentence matters most, so keep that part
                const heard = message.heard.filter((text) => typeof text === "string" && text.trim() !== "")
                    .slice(0, 5).map((text) => text.slice(-80));
                if (heard.length === 0) return;
                return room.speak(playerId, message.questionId, heard, message.isFinal === true);
            }
            case "pass":
                return room.pass(playerId);
            case "decide":
                return room.decide(playerId, message.choice);
            case "chooseFinalCategory":
                return room.chooseFinalCategory(playerId, message.categoryId);
            case "playAgain":
                if (room.phase !== "gameOver" || room.hostId !== playerId) return this.fail(playerId, "Only the host can start a new game");
                for (const player of room.players) {
                    if (!player.connected && this.roomOfPlayer.get(player.id) === room) {
                        this.roomOfPlayer.delete(player.id);        // gone, so they lose their spot
                    }
                }
                return room.playAgain();
            default:
                return this.fail(playerId, "Unknown message type");
        }
    }
}
