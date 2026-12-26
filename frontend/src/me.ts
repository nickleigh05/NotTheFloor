// Your name and color, remembered in this browser. The home screen changes them and the studio shows them right away.

import { createStore } from "./store.ts";
import { figureColors } from "../../shared/protocol.ts";

type Me = { name: string; color: number };

function savedColor(): number {
    const saved = Number(localStorage.getItem("color") ?? NaN);
    return figureColors[saved] ? saved : Math.floor(Math.random() * 10);
}

const store = createStore<Me>({ name: localStorage.getItem("name") ?? "", color: savedColor() });

export const useMe = store.use;

// The name is only saved once you really enter a room, see enter() in connection.ts
export function setMe(name: string, color: number): void {
    localStorage.setItem("color", String(color));
    store.set({ name: name, color: color });
}
