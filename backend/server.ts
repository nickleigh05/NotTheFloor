// Starts everything: web server (images, categories, leaderboard, the frontend) and the WebSocket at /ws.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createReadStream, statSync, type Stats } from "node:fs";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { pipeline } from "node:stream";
import { WebSocketServer, type WebSocket } from "ws";
import { changeBotLevel, findOrCreatePlayer, getBotLevel, getLeaderboard, getSeen, saveDuel, saveGame, saveSeen } from "./database.ts";
import { Lobby } from "./lobby.ts";
import { normalTiming, type Timing } from "./room.ts";
import { listCategories } from "./questions.ts";
import { logProblem, orElse } from "./problems.ts";
import type { ClientMessage, ServerMessage } from "../shared/protocol.ts";

const port = Number(process.env.PORT ?? 3000);
const root = join(import.meta.dirname, "..");
const imageFolder = join(root, "backend", "content", "images");
const frontendFolder = process.env.FRONTEND_DIR ?? join(root, "frontend", "dist");
const maxMessagesPerSecond = 20;

const fileTypes: Record<string, string> = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
    ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp3": "audio/mpeg",
};


// ======================================= web server =======================================

function sendJson(response: ServerResponse, status: number, body: unknown): void {
    response.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    response.end(JSON.stringify(body));
}

// Returns false if the file does not exist
function sendFile(response: ServerResponse, folder: string, name: string): boolean {
    const path = normalize(join(folder, name));
    if (!path.startsWith(folder + sep)) return false;       // blocks tricks like /images/../../secret
    let stats: Stats | undefined;
    try {
        stats = statSync(path, { throwIfNoEntry: false });
    } catch {
        return false;       // not a possible file name, for example far too long
    }
    if (!stats || !stats.isFile()) return false;
    response.writeHead(200, {
        "Content-Type": fileTypes[extname(path)] ?? "application/octet-stream",
        "Content-Length": stats.size,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": folder === imageFolder ? "public, max-age=86400" : "no-cache",
    });
    pipeline(createReadStream(path), response, () => {});       // also closes the file when the visitor stops halfway
    return true;
}

function handleRequest(request: IncomingMessage, response: ServerResponse): void {
    let path: string;
    try {
        path = decodeURIComponent((request.url ?? "/").split("?")[0]);
    } catch {
        return sendJson(response, 400, { error: "Bad address" });
    }
    if (path.includes("\0")) return sendJson(response, 400, { error: "Bad address" });

    if (path === "/api/health") return sendJson(response, 200, { ok: true });
    if (path === "/api/categories") return sendJson(response, 200, listCategories());
    if (path === "/api/rooms") return sendJson(response, 200, lobby.publicRooms());
    if (path === "/api/leaderboard") return sendJson(response, 200, orElse([], () => getLeaderboard()));
    if (path.startsWith("/images/")) {
        if (!sendFile(response, imageFolder, path.slice("/images/".length))) sendJson(response, 404, { error: "Not found" });
        return;
    }
    if (sendFile(response, frontendFolder, path === "/" ? "index.html" : path)) return;
    sendJson(response, 404, { error: "Not found" });
}

const server = createServer((request, response) => {
    try {
        handleRequest(request, response);
    } catch (error) {
        logProblem("Problem answering a request:", error);
        if (response.headersSent) response.destroy();
        else sendJson(response, 500, { error: "Something went wrong" });
    }
});


// ======================================= websocket =======================================

type Session = { playerId: string; name: string };

const sockets = new Map<string, WebSocket>();       // player id -> their current connection

function send(playerId: string, message: ServerMessage): void {
    const socket = sockets.get(playerId);
    if (socket && socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify(message));
    }
}

// GAME_SPEED=10 makes everything ten times faster, for tests
const speed = Number(process.env.GAME_SPEED ?? 1);
const timing: Timing = {
    duelClock: normalTiming.duelClock / speed,
    publicLobby: normalTiming.publicLobby / speed,
    randomizer: normalTiming.randomizer / speed,
    challenge: normalTiming.challenge / speed,
    intro: normalTiming.intro / speed,
    duelOver: normalTiming.duelOver / speed,
    decision: normalTiming.decision / speed,
    absent: normalTiming.absent / speed,
    botThink: normalTiming.botThink / speed,
};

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
const webSockets = new WebSocketServer({ server: server, path: "/ws", maxPayload: 4096 });

function sayHello(socket: WebSocket, message: ClientMessage): Session | null {
    if (message.type !== "hello" || typeof message.name !== "string" || message.name.trim() === "") {
        socket.send(JSON.stringify({ type: "error", message: "Say hello with a name first" }));
        return null;
    }
    const token = typeof message.token === "string" ? message.token : undefined;
    const name = message.name.trim().slice(0, 20);
    const player = orElse(null, () => findOrCreatePlayer(token, name));
    if (!player) {
        socket.send(JSON.stringify({ type: "error", message: "The server has a problem, try again in a minute" }));
        return null;
    }

    const oldSocket = sockets.get(player.id);
    sockets.set(player.id, socket);
    if (oldSocket) oldSocket.close(4000, "Opened in another tab");

    send(player.id, { type: "welcome", playerId: player.id, token: player.token, name: player.name, categories: listCategories() });
    lobby.connected(player.id);
    return { playerId: player.id, name: player.name };
}

webSockets.on("connection", (socket: WebSocket) => {

    let session: Session | null = null;
    let messagesThisSecond = 0;
    let isAlive = true;

    const everySecond = setInterval(() => { messagesThisSecond = 0; }, 1000);

    // notices connections that died without saying goodbye (laptop closed, wifi gone)
    const heartbeat = setInterval(() => {
        if (!isAlive) return socket.terminate();
        isAlive = false;
        socket.ping();
    }, 10000);
    socket.on("pong", () => { isAlive = true; });
    socket.on("error", () => socket.terminate());

    socket.on("message", (data) => {
        messagesThisSecond++;
        if (messagesThisSecond > maxMessagesPerSecond) return;

        let message: ClientMessage;
        try {
            message = JSON.parse(data.toString());
        } catch {
            return socket.send(JSON.stringify({ type: "error", message: "That was not JSON" }));
        }
        if (typeof message !== "object" || message === null) return;

        try {
            if (!session) session = sayHello(socket, message);
            else lobby.handle(session.playerId, session.name, message);
        } catch (error) {
            logProblem("Problem handling a message:", error);       // one bad message must not stop everyone's game
        }
    });

    socket.on("close", () => {
        clearInterval(everySecond);
        clearInterval(heartbeat);
        // skip this if the player already came back on a newer connection
        if (session && sockets.get(session.playerId) === socket) {
            sockets.delete(session.playerId);
            lobby.disconnected(session.playerId);
        }
    });
});

server.listen(port, () => {
    console.log("NotTheFloor is running on http://localhost:" + port);
    for (const addresses of Object.values(networkInterfaces())) {
        for (const address of addresses ?? []) {
            if (address.family === "IPv4" && !address.internal) {
                console.log("On your own network: http://" + address.address + ":" + port);
            }
        }
    }
});
