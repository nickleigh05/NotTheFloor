// Protects the server and the hosting bill: how much one visitor may do, and how much may be sent per day.
//
// A visitor is one internet address. A family on the same wifi, or a whole office, counts as one visitor,
// so the limits are far above what they need.
//
// To put the game online, run cloudflared (Cloudflare Tunnel) on the same computer as the server and start it with
//   HOST=127.0.0.1 npm start
// Then nobody can go around Cloudflare. Behind another kind of proxy all players would look like one visitor.

import type { IncomingMessage } from "node:http";
import type { Socket } from "node:net";

const minute = 60 * 1000;
const hour = 60 * minute;
const megabyte = 1000 * 1000;
const gigabyte = 1000 * megabyte;

// Reaching this pauses the game until midnight UTC. 50 GB is thousands of games
const dailyTraffic = Number(process.env.DAILY_TRAFFIC_GB ?? 50) * gigabyte;
if (!(dailyTraffic > 0)) throw new Error("DAILY_TRAFFIC_GB must be a number above 0");
export const headerBytes = 700;     // sent with every answer, however short it is


// ======================================= per visitor =======================================

// IPv6 gives every home its own network, but one person can also get 65,536 of them at once. So a whole block of networks
// has limits too: ten times those of one home. null = IPv4, nobody gets thousands of those addresses for free
const homesPerBlock = 10;

function blockOf(visitor: string): string | null {
    return visitor.includes(":") ? "block " + visitor.split(":").slice(0, 3).join(":") : null;
}

// Counts something per visitor and starts again from zero every `ms`
class Limit {

    max: number;
    counts = new Map<string, number>();

    constructor(max: number, ms: number) {
        this.max = max;
        setInterval(() => this.counts.clear(), ms).unref();
    }

    // Returns false once it is too much
    add(visitor: string, amount: number = 1): boolean {
        const block = blockOf(visitor);
        this.counts.set(visitor, this.count(visitor) + amount);
        if (block) this.counts.set(block, this.count(block) + amount);
        return !this.isOver(visitor);
    }

    count(who: string): number {
        return this.counts.get(who) ?? 0;
    }

    isOver(visitor: string): boolean {
        const block = blockOf(visitor);
        return this.count(visitor) > this.max || (block !== null && this.count(block) > this.max * homesPerBlock);
    }
}

// Counts what a visitor has open right now
class OpenCount {

    max: number;
    counts = new Map<string, number>();

    constructor(max: number) {
        this.max = max;
    }

    isFull(visitor: string): boolean {
        const block = blockOf(visitor);
        return this.count(visitor) >= this.max || (block !== null && this.count(block) >= this.max * homesPerBlock);
    }

    count(who: string): number {
        return this.counts.get(who) ?? 0;
    }

    open(visitor: string): void {
        this.change(visitor, 1);
    }

    close(visitor: string): void {
        this.change(visitor, -1);
    }

    change(visitor: string, by: number): void {
        for (const who of [visitor, blockOf(visitor)]) {
            if (who === null) continue;
            const now = this.count(who) + by;
            if (now > 0) this.counts.set(who, now);
            else this.counts.delete(who);
        }
    }
}

export const limits = {
    requests: new Limit(3000, minute),              // pages, photos, the list of rooms
    newConnections: new Limit(120, minute),
    newPlayers: new Limit(100, hour),
    allNewPlayers: new Limit(10000, hour),          // everybody together, or the database could be filled from many addresses
    refusals: new Limit(60, minute),                // answers to somebody who is over a limit, after that we just hang up
    wrongCodes: new Limit(20, 10 * minute),         // or private rooms could be found by trying every code
    traffic: new Limit(Math.min(500 * megabyte, dailyTraffic / 10), hour),
    openGames: new OpenCount(30),                   // browsers connected to /ws
    openSockets: new OpenCount(200),                // everything, a browser opens about 7
};

export const maxConnections = 2000;                 // everybody together, enough for 1000 players of whom some are reconnecting
export const maxRoomsPerVisitor = 20;


// ======================================= who is it =======================================

export function isThisComputer(address: string): boolean {
    return address === "::1" || address.replace("::ffff:", "").startsWith("127.");
}

// With IPv6 one home gets billions of addresses, and the first four groups are the same for all of them
export function networkOf(address: string): string {
    const plain = address.replace("::ffff:", "");
    if (!plain.includes(":")) return plain;
    return plain.split("::")[0].split(":").concat(["0", "0", "0", "0"]).slice(0, 4).join(":");
}

export function visitorOf(request: IncomingMessage): string {
    const address = request.socket.remoteAddress ?? "";
    const toldByCloudflare = request.headers["cf-connecting-ip"];
    // only believe cloudflared on this computer, anybody else could make this up
    if (isThisComputer(address) && typeof toldByCloudflare === "string") return networkOf(toldByCloudflare);
    return networkOf(address);
}


// ======================================= all traffic of today =======================================

function today(): string {
    return new Date().toISOString().slice(0, 10);
}

// Measured on the connections themselves, so nothing is forgotten
export class TrafficMeter {

    day = today();
    sent: number;
    counted = new Map<Socket, number>();        // open connection -> how many of its bytes are already in `sent`

    // `load` gives back what was already sent today, before a restart
    constructor(load: (day: string) => number) {
        this.sent = load(this.day);
    }

    watch(socket: Socket): void {
        this.counted.set(socket, 0);
        socket.on("close", () => {
            this.count(socket);
            this.counted.delete(socket);
        });
    }

    count(socket: Socket): void {
        const before = this.counted.get(socket) ?? 0;
        this.sent += socket.bytesWritten - before;
        this.counted.set(socket, socket.bytesWritten);
    }

    // Call this every second
    update(): void {
        for (const socket of Array.from(this.counted.keys())) this.count(socket);
        if (this.day !== today()) {
            this.day = today();
            this.sent = 0;
        }
    }

    isUsedUp(): boolean {
        return this.sent >= dailyTraffic;
    }

    // Even the message that the game is paused costs traffic, so at some point that stops as well
    isFarOver(): boolean {
        return this.sent >= dailyTraffic * 1.02;
    }
}
