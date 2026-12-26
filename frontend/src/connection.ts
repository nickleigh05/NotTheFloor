// Talks to the server and remembers the latest thing it said.
// Components read it with useGame() and redraw whenever something new arrives.

import { useSyncExternalStore } from "react";
import type { CategoryInfo, ClientMessage, RoomView, ServerMessage } from "../../shared/protocol.ts";

export type Reveal = { answer: string; reason: "correct" | "pass" | "timeout"; credit: string | null };
export type LastGuess = { playerId: string; text: string; result: "correct" | "close" | "wrong"; count: number };

export type Game = {
    status: "idle" | "connecting" | "online" | "replaced";      // replaced = opened in another tab
    playerId: string;
    categories: CategoryInfo[];
    room: RoomView | null;
    receivedAt: number;             // when `room` arrived, clocks count down from here
    reveal: Reveal | null;          // the answer to the previous question
    lastGuess: LastGuess | null;
    error: string | null;
};

let game: Game = {
    status: "idle", playerId: "", categories: [], room: null, receivedAt: 0, reveal: null, lastGuess: null, error: null,
};
const listeners = new Set<() => void>();

function update(changes: Partial<Game>): void {
    game = Object.assign({}, game, changes);
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function useGame(): Game {
    return useSyncExternalStore(subscribe, () => game);
}


// ======================================= the socket =======================================

let socket: WebSocket | null = null;
let connectedName = "";
let waiting: ClientMessage[] = [];              // sent as soon as the server has welcomed us
let errorTimer = 0;
let retryTimer = 0;
let failedTries = 0;

function savedName(): string {
    return localStorage.getItem("name") ?? "";
}

function open(name: string): void {
    clearTimeout(retryTimer);
    if (socket) {
        socket.onclose = null;      // we are replacing it ourselves, so no reconnect
        socket.close();
    }
    connectedName = name;
    update({ status: "connecting" });

    const scheme = location.protocol === "https:" ? "wss://" : "ws://";
    const current = new WebSocket(scheme + location.host + "/ws");
    socket = current;

    current.onopen = () => {
        const token = localStorage.getItem("token") ?? undefined;
        current.send(JSON.stringify({ type: "hello", name: name, token: token }));
    };
    current.onmessage = (event) => receive(JSON.parse(event.data));
    current.onclose = (event) => {
        if (event.code === 4000) {
            update({ status: "replaced" });
            return;
        }
        failedTries++;
        update({ status: "connecting" });
        retryTimer = window.setTimeout(() => open(name), Math.min(500 * failedTries, 4000));
    };
}

// A phone cuts the connection when it locks or you switch apps, often without telling us. So connect again as soon as you're back
const awayMs = 5000;
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        hiddenAt = performance.now();
        return;
    }
    if (game.status !== "online" && game.status !== "connecting") return;
    const lost = !socket || socket.readyState > WebSocket.OPEN;
    if (lost || (game.status === "online" && performance.now() - hiddenAt > awayMs)) open(connectedName);
});

// Coming back to the page puts you back in your game
export function resumeSession(): void {
    if (savedName() !== "" && localStorage.getItem("token")) {
        open(savedName());
    }
}

export function reconnect(): void {
    open(connectedName);
}

// Used on the home screen, where the name can still change
export function enter(name: string, color: number, message: ClientMessage): void {
    localStorage.setItem("name", name);
    waiting = [{ type: "chooseColor", color: color }, message];
    if (game.status === "online" && name === connectedName) {
        sendWaiting();
        return;
    }
    open(name);
}

function sendWaiting(): void {
    for (const message of waiting) send(message);
    waiting = [];
}

export function send(message: ClientMessage): void {
    if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
    }
}

function showError(message: string): void {
    clearTimeout(errorTimer);
    update({ error: message });
    errorTimer = window.setTimeout(() => update({ error: null }), 4000);
}

function receive(message: ServerMessage): void {
    switch (message.type) {
        case "welcome":
            failedTries = 0;
            localStorage.setItem("token", message.token);
            // if we are still in a game, its state follows right after this
            update({ status: "online", playerId: message.playerId, categories: message.categories, room: null });
            sendWaiting();
            break;
        case "state": {
            const newDuel = message.room.phase === "intro";
            update({
                room: message.room,
                receivedAt: performance.now(),
                reveal: newDuel ? null : game.reveal,
                lastGuess: newDuel ? null : game.lastGuess,
            });
            break;
        }
        case "guessed": {
            const count = (game.lastGuess?.count ?? 0) + 1;
            update({ lastGuess: { playerId: message.playerId, text: message.text, result: message.result, count: count } });
            break;
        }
        case "answer":
            update({
                reveal: { answer: message.answer, reason: message.reason, credit: message.credit },
                lastGuess: message.reason === "correct" ? game.lastGuess : null,       // a wrong guess belongs to the old question
            });
            break;
        case "leftRoom":
            update({ room: null });
            break;
        case "error":
            showError(message.message);
            break;
    }
}
