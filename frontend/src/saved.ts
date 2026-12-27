// What this browser remembers for your next visit. Some don't allow that (blocked cookies, or the browser inside another app),
// and then it is only remembered until you close the page.

const untilClosed = new Map<string, string>();

export function load(key: string): string | null {
    let found: string | null = null;
    try {
        found = localStorage.getItem(key);
    } catch {
        // not allowed
    }
    return found ?? untilClosed.get(key) ?? null;
}

export function save(key: string, value: string): void {
    untilClosed.set(key, value);
    try {
        localStorage.setItem(key, value);
    } catch {
        // not allowed, or full
    }
}
