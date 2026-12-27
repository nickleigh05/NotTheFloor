// Starts everything: web server (images, categories, leaderboard, the frontend) and the WebSocket at /ws.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createReadStream, readFileSync, statSync, type Stats } from "node:fs";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { pipeline } from "node:stream";
import { gzipSync } from "node:zlib";
import { WebSocketServer, type WebSocket } from "ws";
import { DailyFloor, dailyTiming } from "./daily.ts";
import {
    changeBotLevel, findOrCreatePlayer, forgetUnusedPlayers, getBotLevel, getDaily, getDailyDays, getDailySecret, getLeaderboard, getSeen, loadTraffic, rankDaily, saveDaily, saveDuel, saveGame,
    saveSeen, saveTraffic,
} from "./database.ts";
import { headerBytes, isThisComputer, limits, maxConnections, networkOf, TrafficMeter, visitorOf } from "./limits.ts";
import { Lobby } from "./lobby.ts";
import { cleanName } from "./names.ts";
import { logProblem, orElse } from "./problems.ts";
import { listCategories } from "./questions.ts";
import { timingAtSpeed } from "./timing.ts";
import type { ClientMessage, ServerMessage } from "../shared/protocol.ts";

const port = Number(process.env.PORT ?? 3000);
const root = join(import.meta.dirname, "..");
const imageFolder = join(root, "backend", "content", "images");
const frontendFolder = process.env.FRONTEND_DIR ?? join(root, "frontend", "dist");

const maxMessagesPerSecond = 20;        // more than this is ignored
const floodPerSecond = 100;             // and this many gets you disconnected
const maxClicks = 20 * Math.max(1, Number(process.env.GAME_SPEED ?? 1));    // at once, and after that 2 per second
const answerTypes = ["guess", "speech", "pass"];                            // everything else is a click
const helloMs = 10000;                  // time to say hello after connecting
const maxWaitingBytes = 200000;         // for somebody who doesn't read what we send. All 2000 together have to fit in memory

const fileTypes: Record<string, string> = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
    ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp3": "audio/mpeg",
};


// ======================================= web server =======================================

// What browsers may do with our page. It only uses its own files, and no other website can show it or use our photos
const safetyHeaders: Record<string, string> = {
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; "
        + "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
    "Referrer-Policy": "same-origin",
    "Strict-Transport-Security": "max-age=31536000",        // always https from now on. Browsers ignore it on http://localhost
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
};

function sendJson(request: IncomingMessage, response: ServerResponse, status: number, body: unknown): void {
    const text = JSON.stringify(body);
    limits.traffic.add(visitorOf(request), text.length);
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(text);
}

// For somebody who is over a limit. Saying no costs traffic too, so whoever keeps asking gets no answer at all
function refuse(request: IncomingMessage, response: ServerResponse, status: number, text: string): void {
    if (!limits.refusals.add(visitorOf(request)) || meter.isFarOver()) {
        request.socket.destroy();
        return;
    }
    response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "3600" });
    response.end(text);
}

const compressible = [".html", ".js", ".css", ".svg", ".json"];
const compressed = new Map<string, { changedMs: number; body: Buffer }>();      // path -> the file, made smaller once

function compress(path: string, changedMs: number): Buffer {
    const known = compressed.get(path);
    if (known && known.changedMs === changedMs) return known.body;
    const body = gzipSync(readFileSync(path));
    compressed.set(path, { changedMs: changedMs, body: body });
    return body;
}

// Returns false if the file does not exist
function sendFile(request: IncomingMessage, response: ServerResponse, folder: string, name: string): boolean {
    const path = normalize(join(folder, name));
    if (!path.startsWith(folder + sep)) return false;       // blocks tricks like /images/../../secret
    let stats: Stats | undefined;
    try {
        stats = statSync(path, { throwIfNoEntry: false });
    } catch {
        return false;       // not a possible file name, for example far too long
    }
    if (!stats || !stats.isFile()) return false;

    // photos and /assets/ get a new name when they change, so browsers and Cloudflare can keep them
    const neverChanges = folder === imageFolder || name.startsWith("/assets/");
    response.setHeader("Content-Type", fileTypes[extname(path)] ?? "application/octet-stream");
    response.setHeader("Cache-Control", neverChanges ? "public, max-age=31536000, immutable" : "no-cache");

    if (compressible.includes(extname(path))) {
        response.setHeader("Vary", "Accept-Encoding");
        if (String(request.headers["accept-encoding"]).includes("gzip")) {
            const body = compress(path, stats.mtimeMs);
            limits.traffic.add(visitorOf(request), body.length);
            response.writeHead(200, { "Content-Encoding": "gzip", "Content-Length": body.length });
            response.end(body);
            return true;
        }
    }
    limits.traffic.add(visitorOf(request), stats.size);
    response.writeHead(200, { "Content-Length": stats.size });
    pipeline(createReadStream(path), response, () => {});       // also closes the file when the visitor stops halfway
    return true;
}

function handleRequest(request: IncomingMessage, response: ServerResponse): void {
    if (meter.isUsedUp()) return refuse(request, response, 503, "Not the Floor is taking a break. Come back tomorrow!");
    const visitor = visitorOf(request);
    limits.traffic.add(visitor, headerBytes);
    if (!limits.requests.add(visitor) || limits.traffic.isOver(visitor)) return refuse(request, response, 429, "Too many requests, try again later");
    if (request.method !== "GET" && request.method !== "HEAD") return sendJson(request, response, 405, { error: "Only GET" });

    let path: string;
    try {
        path = decodeURIComponent((request.url ?? "/").split("?")[0]);
    } catch {
        return sendJson(request, response, 400, { error: "Bad address" });
    }
    if (path.includes("\0")) return sendJson(request, response, 400, { error: "Bad address" });

    if (path === "/api/health") return sendJson(request, response, 200, { ok: true });
    if (path === "/api/categories") return sendJson(request, response, 200, listCategories());
    if (path === "/api/rooms") return sendJson(request, response, 200, lobby.publicRooms());
    if (path === "/api/leaderboard") return sendJson(request, response, 200, orElse([], () => getLeaderboard()));

    // Only the exact address. To Cloudflare photo.jpg?1 and photo.jpg?2 are different files, so its copy would never be used
    const isImage = path.startsWith("/images/");
    const isExact = request.url === path && normalize(path) === path;
    if ((isImage || path.startsWith("/assets/")) && !isExact) return sendJson(request, response, 404, { error: "Not found" });

    if (isImage) {
        if (!sendFile(request, response, imageFolder, path.slice("/images/".length))) sendJson(request, response, 404, { error: "Not found" });
        return;
    }
    if (sendFile(request, response, frontendFolder, path === "/" ? "index.html" : path)) return;
    sendJson(request, response, 404, { error: "Not found" });
}

const server = createServer((request, response) => {
    for (const [name, value] of Object.entries(safetyHeaders)) response.setHeader(name, value);
    try {
        handleRequest(request, response);
    } catch (error) {
        logProblem("Problem answering a request:", error);
        if (response.headersSent) response.destroy();
        else sendJson(request, response, 500, { error: "Something went wrong" });
    }
});

// Nobody can keep a connection busy by sending or reading extremely slowly
server.headersTimeout = 10000;
server.requestTimeout = 15000;
server.setTimeout(30000);
server.maxConnections = 3 * maxConnections;

server.on("connection", (socket) => {
    meter.watch(socket);
    const address = socket.remoteAddress ?? "";
    if (isThisComputer(address)) return;        // cloudflared, which brings in everybody
    const visitor = networkOf(address);
    if (limits.openSockets.isFull(visitor)) {
        socket.destroy();
        return;
    }
    limits.openSockets.open(visitor);
    socket.on("close", () => limits.openSockets.close(visitor));
});


// ======================================= daily traffic =======================================

const meter = new TrafficMeter((day) => orElse(0, () => loadTraffic(day)));
let seconds = 0;
let paused = false;

setInterval(() => {
    meter.update();
    seconds++;
    if (seconds % 10 === 0) orElse(undefined, () => saveTraffic(meter.day, meter.sent));      // a restart must not start from zero

    if (meter.isUsedUp()) {
        if (!paused) console.error("All traffic of today is used up. The game is paused until midnight UTC, see limits.ts");
        for (const socket of webSockets.clients) socket.terminate();
        server.closeAllConnections();
    }
    paused = meter.isUsedUp();
}, 1000).unref();

// Or a stranger could slowly fill the database with players who never play
setInterval(() => orElse(undefined, forgetUnusedPlayers), 10 * 60000).unref();


// ======================================= websocket =======================================

type Session = { playerId: string; name: string };
type Connection = { socket: WebSocket; visitor: string };

const connections = new Map<string, Connection>();      // player id -> their current connection

function send(playerId: string, message: ServerMessage): void {
    const connection = connections.get(playerId);
    if (!connection || connection.socket.readyState !== connection.socket.OPEN) return;
    const text = JSON.stringify(message);
    const tooMuch = !limits.traffic.add(connection.visitor, text.length);
    if (tooMuch || connection.socket.bufferedAmount > maxWaitingBytes) return connection.socket.terminate();
    connection.socket.send(text);
}

// Browsers say which website opened the connection. Other programs say nothing
function isOurPage(request: IncomingMessage): boolean {
    const origin = request.headers.origin;
    return origin === undefined || (URL.canParse(origin) && new URL(origin).host === request.headers.host);
}

// Asked before every new connection
function mayConnect(request: IncomingMessage): boolean {
    if (!isOurPage(request)) return false;
    const visitor = visitorOf(request);
    if (meter.isUsedUp() || limits.traffic.isOver(visitor) || !limits.newConnections.add(visitor)) return false;
    return webSockets.clients.size < maxConnections && !limits.openGames.isFull(visitor);
}

// GAME_SPEED=10 makes everything ten times faster, for tests
const speed = Number(process.env.GAME_SPEED ?? 1);
const timing = timingAtSpeed(speed);

// These also run from timers inside a game, where an error would stop the whole server
const lobby = new Lobby({
    send: send,
    duelFinished: (winnerId, loserId) => orElse(undefined, () => saveDuel(winnerId, loserId)),
    gameFinished: (size, playerIds, winnerId, winnerName, winnerIsBot) =>
        orElse(undefined, () => saveGame(size, playerIds, winnerId, winnerName, winnerIsBot)),
    questionShown: (playerIds, questionKey) => orElse(undefined, () => saveSeen(playerIds, questionKey)),
    getSeen: (playerIds) => orElse(new Map<string, number>(), () => getSeen(playerIds)),
    getBotLevel: (playerId, easy) => orElse(0, () => getBotLevel(playerId, easy)),
    changeBotLevel: (playerId, easy, change) => orElse(undefined, () => changeBotLevel(playerId, easy, change)),
}, timing);
const daily = new DailyFloor({
    // the clock keeps running when you walk into a room, but the game there should not notice
    send: (playerId, message) => { if (!lobby.isInRoom(playerId)) send(playerId, message); },
    questionShown: (playerIds, questionKey) => orElse(undefined, () => saveSeen(playerIds, questionKey)),
    saveDaily: (day, playerId, squares, ms) => orElse(undefined, () => saveDaily(day, playerId, squares, ms)),
    getDaily: (day, playerId) => orElse(null, () => getDaily(day, playerId)),
    getDailyDays: (playerId) => orElse([], () => getDailyDays(playerId)),
    rankDaily: (day, won, ms) => orElse({ players: 0, worse: 0 }, () => rankDaily(day, won, ms)),
}, getDailySecret(), { clock: dailyTiming.clock / speed, countdown: dailyTiming.countdown / speed });
const webSockets = new WebSocketServer({
    server: server, path: "/ws", maxPayload: 4096, verifyClient: (info: { req: IncomingMessage }) => mayConnect(info.req),
});

function sayHello(socket: WebSocket, visitor: string, message: ClientMessage): Session | null {
    const name = message.type === "hello" && typeof message.name === "string" ? cleanName(message.name) : "";
    if (message.type !== "hello" || name === "") {
        socket.send(JSON.stringify({ type: "error", message: "Say hello with a name first" }));
        return null;
    }
    const token = typeof message.token === "string" ? message.token : undefined;
    const mayCreate = !limits.newPlayers.isOver(visitor) && !limits.allNewPlayers.isOver("everybody");
    const player = orElse(null, () => findOrCreatePlayer(token, name, mayCreate));
    if (!player) {
        socket.send(JSON.stringify({ type: "error", message: "The server can't add new players right now, try again later" }));
        return null;
    }
    if (player.token !== token) {
        limits.newPlayers.add(visitor);
        limits.allNewPlayers.add("everybody");
    }

    const old = connections.get(player.id);
    connections.set(player.id, { socket: socket, visitor: visitor });
    if (old) old.socket.close(4000, "Opened in another tab");

    send(player.id, { type: "welcome", playerId: player.id, token: player.token, name: player.name, categories: listCategories() });
    lobby.connected(player.id);
    daily.connected(player.id);
    return { playerId: player.id, name: player.name };
}

webSockets.on("connection", (socket: WebSocket, request: IncomingMessage) => {

    const visitor = visitorOf(request);
    limits.openGames.open(visitor);

    let session: Session | null = null;
    let messagesThisSecond = 0;
    let clicks = 0;
    let isAlive = true;

    const everySecond = setInterval(() => {
        messagesThisSecond = 0;
        clicks = Math.max(0, clicks - 2);
    }, 1000);
    const helloTimer = setTimeout(() => { if (!session) socket.terminate(); }, helloMs);

    // notices connections that died without saying goodbye (laptop closed, wifi gone)
    const heartbeat = setInterval(() => {
        if (!isAlive) return socket.terminate();
        isAlive = false;
        socket.ping();
    }, 10000);
    socket.on("pong", () => { isAlive = true; });
    socket.on("error", () => socket.terminate());

    // Browsers never send a ping, and every one of them is answered
    socket.on("ping", () => {
        messagesThisSecond++;
        if (messagesThisSecond > maxMessagesPerSecond) socket.terminate();
    });

    socket.on("message", (data) => {
        messagesThisSecond++;
        if (messagesThisSecond > floodPerSecond) return socket.terminate();
        if (messagesThisSecond > maxMessagesPerSecond) return;

        let message: ClientMessage;
        try {
            message = JSON.parse(data.toString());
        } catch {
            return socket.send(JSON.stringify({ type: "error", message: "That was not JSON" }));
        }
        if (typeof message !== "object" || message === null) return;

        // a click in a full room is sent to 25 people, so those are limited more than answers
        if (!answerTypes.includes(message.type)) {
            clicks++;
            if (clicks > maxClicks) return socket.send(JSON.stringify({ type: "error", message: "Not so fast, wait a few seconds" }));
        }

        try {
            if (!session) session = sayHello(socket, visitor, message);
            else if (lobby.isInRoom(session.playerId) || !daily.handle(session.playerId, message)) {
                lobby.handle(session.playerId, session.name, message, visitor);
            }
        } catch (error) {
            logProblem("Problem handling a message:", error);       // one bad message must not stop everyone's game
        }
    });

    socket.on("close", () => {
        clearInterval(everySecond);
        clearInterval(heartbeat);
        clearTimeout(helloTimer);
        limits.openGames.close(visitor);
        // skip this if the player already came back on a newer connection
        if (session && connections.get(session.playerId)?.socket === socket) {
            connections.delete(session.playerId);
            lobby.disconnected(session.playerId);
        }
    });
});

server.listen(port, process.env.HOST, () => {
    console.log("NotTheFloor is running on http://localhost:" + port);
    if (process.env.HOST) return;       // not open to your own network
    for (const addresses of Object.values(networkInterfaces())) {
        for (const address of addresses ?? []) {
            if (address.family === "IPv4" && !address.internal) {
                console.log("On your own network: http://" + address.address + ":" + port);
            }
        }
    }
});
