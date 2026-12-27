// Talks to the server and remembers the latest thing it said.
// Components read it with useGame() and redraw whenever something new arrives.

import { load, save } from "./saved.ts";
import { createStore } from "./store.ts";
import type { CategoryInfo, ClientMessage, DailyView, RoomView, ServerMessage } from "../../shared/protocol.ts";

type Reveal = { answer: string; reason: "correct" | "pass" | "timeout"; credit: string | null };
type PlayedAlong = { questionId: number; text: string; result: "correct" | "close" | "wrong"; points: number };
type LastGuess = { playerId: string; text: string; result: "correct" | "close" | "wrong"; count: number };

export type Game = {
    status: "idle" | "connecting" | "online" | "replaced";      // replaced = opened in another tab
    unreachable: boolean;           // connecting failed a few times in a row, we keep trying
    playerId: string;
    categories: CategoryInfo[];
    room: RoomView | null;
    daily: DailyView | null;        // the Daily Floor is open
    receivedAt: number;             // when `room` or `daily` arrived, clocks count down from here
    reveal: Reveal | null;          // the answer to the previous question
    lastGuess: LastGuess | null;
    along: PlayedAlong | null;      // your last answer from the audience
    error: string | null;
};

const store = createStore<Game>({
    status: "idle", unreachable: false, playerId: "", categories: [], room: null, daily: null, receivedAt: 0, reveal: null, lastGuess: null, along: null, error: null,
});

export const useGame = store.use;


// ======================================= the socket =======================================

let socket: WebSocket | null = null;
let connectedName = "";
let waiting: ClientMessage[] = [];              // sent as soon as the server has welcomed us
let errorTimer = 0;
let retryTimer = 0;
let failedTries = 0;

function savedName(): string {
    return load("name") ?? "";
}

function open(name: string): void {
    clearTimeout(retryTimer);
    if (socket) {
        socket.onclose = null;      // we are replacing it ourselves, so no reconnect
        socket.close();
    }
    connectedName = name;
    store.set({ status: "connecting" });

    const scheme = location.protocol === "https:" ? "wss://" : "ws://";
    const current = new WebSocket(scheme + location.host + "/ws");
    socket = current;

    current.onopen = () => {
        const token = load("token") ?? undefined;
        current.send(JSON.stringify({ type: "hello", name: name, token: token }));
    };
    current.onmessage = (event) => receive(JSON.parse(event.data));
    current.onclose = (event) => {
        if (event.code === 4000) {
            store.set({ status: "replaced" });
            return;
        }
        failedTries++;
        store.set({ status: "connecting", unreachable: failedTries >= 3 });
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
    const status = store.get().status;
    if (status !== "online" && status !== "connecting") return;
    const lost = !socket || socket.readyState > WebSocket.OPEN;
    if (lost || (status === "online" && performance.now() - hiddenAt > awayMs)) open(connectedName);
});

// Coming back to the page puts you back in your game
export function resumeSession(): void {
    if (savedName() !== "" && load("token")) {
        open(savedName());
    }
}

export function reconnect(): void {
    open(connectedName);
}

// Used on the home screen, where the name can still change
export function enter(name: string, color: number, message: ClientMessage): void {
    save("name", name);
    waiting = [{ type: "chooseColor", color: color }, message];
    if (store.get().status === "online" && name === connectedName) {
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

// Back to the home screen. If your clock is still running it keeps running, you have only one try
export function closeDaily(): void {
    store.set({ daily: null, reveal: null, lastGuess: null });
}

function showError(message: string): void {
    clearTimeout(errorTimer);
    store.set({ error: message });
    errorTimer = window.setTimeout(() => store.set({ error: null }), 4000);
}

function receive(message: ServerMessage): void {
    switch (message.type) {
        case "welcome": {
            failedTries = 0;
            save("token", message.token);
            // if we are still in a game or on the Daily Floor, that follows right after this
            const daily = store.get().daily;
            const wasPlaying = daily !== null && (daily.phase === "countdown" || daily.phase === "running");
            store.set({ status: "online", unreachable: false, playerId: message.playerId, categories: message.categories, room: null, daily: wasPlaying ? null : daily });
            sendWaiting();
            break;
        }
        case "state": {
            const newDuel = message.room.phase === "intro";
            store.set({
                room: message.room,
                daily: null,
                receivedAt: performance.now(),
                reveal: newDuel ? null : store.get().reveal,
                lastGuess: newDuel ? null : store.get().lastGuess,
                along: newDuel ? null : store.get().along,
            });
            break;
        }
        case "daily": {
            const fresh = message.daily.phase === "ready" || message.daily.phase === "countdown";
            store.set({
                daily: message.daily,
                receivedAt: performance.now(),
                reveal: fresh ? null : store.get().reveal,
                lastGuess: fresh ? null : store.get().lastGuess,
            });
            break;
        }
        case "guessed": {
            const count = (store.get().lastGuess?.count ?? 0) + 1;
            store.set({ lastGuess: { playerId: message.playerId, text: message.text, result: message.result, count: count } });
            break;
        }
        case "playedAlong":
            store.set({ along: { questionId: message.questionId, text: message.text, result: message.result, points: message.points } });
            break;
        case "answer":
            store.set({
                reveal: { answer: message.answer, reason: message.reason, credit: message.credit },
                lastGuess: message.reason === "correct" ? store.get().lastGuess : null,       // a wrong guess belongs to the old question
            });
            break;
        case "leftRoom":
            store.set({ room: null });
            break;
        case "error":
            showError(message.message);
            break;
    }
}
