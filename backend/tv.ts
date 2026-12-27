// A TV shows a room with friends, while the phones are the controllers. It gets everything the players get,
// but it is not a player: it has no square, can't answer and never becomes the host.

import { later } from "./problems.ts";
import type { Room } from "./room.ts";

const maxTvs = 2;               // per room
const tvGraceMs = 15000;        // time to reconnect, after that the phones show everything themselves

export class Tvs {

    roomOfTv = new Map<string, Room>();                 // kept while the TV is offline, so it can always come back
    goneTimers = new Map<string, NodeJS.Timeout>();
    onGone: (room: Room) => void;

    constructor(onGone: (room: Room) => void) {
        this.onGone = onGone;
    }

    // Returns false when the room has enough TVs already
    show(tvId: string, room: Room): boolean {
        clearTimeout(this.goneTimers.get(tvId));
        this.goneTimers.delete(tvId);
        const isNew = !room.tvs.includes(tvId);
        if (isNew && room.tvs.length >= maxTvs) return false;
        if (isNew) room.tvs.push(tvId);
        this.roomOfTv.set(tvId, room);
        // only the first TV changes something for the phones
        if (isNew && room.tvs.length === 1) room.sendState();
        else room.sendStateTo(tvId);
        return true;
    }

    connected(tvId: string): void {
        const room = this.roomOfTv.get(tvId);
        if (room && !this.show(tvId, room)) this.roomOfTv.delete(tvId);     // others took its place
    }

    disconnected(tvId: string): void {
        const room = this.roomOfTv.get(tvId);
        if (!room) return;
        clearTimeout(this.goneTimers.get(tvId));
        this.goneTimers.set(tvId, later(() => {
            this.goneTimers.delete(tvId);
            this.takeAway(tvId, room);
            this.onGone(room);
        }, tvGraceMs).unref());
    }

    takeAway(tvId: string, room: Room): void {
        if (!room.tvs.includes(tvId)) return;
        room.tvs = room.tvs.filter((id) => id !== tvId);
        if (room.tvs.length === 0) room.sendState();
    }

    // Gives back the room it was showing
    leave(tvId: string): Room | null {
        const room = this.roomOfTv.get(tvId);
        if (!room) return null;
        this.forget(tvId);
        this.takeAway(tvId, room);
        return room;
    }

    forget(tvId: string): void {
        clearTimeout(this.goneTimers.get(tvId));
        this.goneTimers.delete(tvId);
        this.roomOfTv.delete(tvId);
    }

    roomClosed(room: Room): void {
        for (const [tvId, shown] of Array.from(this.roomOfTv)) {
            if (shown !== room) continue;
            this.forget(tvId);
            room.events.send(tvId, { type: "leftRoom" });
            room.fail(tvId, "Nobody is playing anymore, so the room is closed");
        }
    }
}
