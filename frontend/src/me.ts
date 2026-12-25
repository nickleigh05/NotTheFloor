// Your name and color, remembered in this browser. The home screen changes them and the studio shows them right away.

import { useSyncExternalStore } from "react";
import { figureColors } from "../../shared/protocol.ts";

export type Me = { name: string; color: number };

function savedColor(): number {
    const saved = Number(localStorage.getItem("color") ?? NaN);
    return figureColors[saved] ? saved : Math.floor(Math.random() * 10);
}

let me: Me = { name: localStorage.getItem("name") ?? "", color: savedColor() };
const listeners = new Set<() => void>();

export function setMe(name: string, color: number): void {
    me = { name: name, color: color };
    localStorage.setItem("color", String(color));
    for (const listener of listeners) listener();
}

export function useMe(): Me {
    return useSyncExternalStore((listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }, () => me);
}
