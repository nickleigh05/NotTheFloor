// A value that lives outside of React, for things that keep going while screens come and go.
// Components read it with use() and redraw when it changes. Everything else uses get() and set().

import { useSyncExternalStore } from "react";

export type Store<T> = {
    get: () => T;
    set: (changes: Partial<T>) => void;
    use: () => T;
};

export function createStore<T extends object>(start: T): Store<T> {
    let value = start;
    const listeners = new Set<() => void>();

    function get(): T {
        return value;
    }

    function set(changes: Partial<T>): void {
        value = Object.assign({}, value, changes);
        for (const listener of listeners) listener();
    }

    function subscribe(listener: () => void): () => void {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    return { get: get, set: set, use: () => useSyncExternalStore(subscribe, get) };
}
