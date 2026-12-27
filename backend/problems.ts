// Keeps one broken thing from stopping everyone's game.

// Somebody could cause errors on purpose, and a log that keeps growing fills the disk
const maxPerMinute = 10;
let thisMinute = 0;

setInterval(() => {
    if (thisMinute > maxPerMinute) console.error((thisMinute - maxPerMinute) + " more problems were not written down");
    thisMinute = 0;
}, 60000).unref();

export function logProblem(what: string, error: unknown): void {
    thisMinute++;
    if (thisMinute <= maxPerMinute) console.error(what, error);
}

// setTimeout for the games. An error inside a normal one stops the whole server, and with it everybody's game
export function later(work: () => void, ms: number): NodeJS.Timeout {
    return setTimeout(() => {
        try {
            work();
        } catch (error) {
            logProblem("Problem in a timer:", error);
        }
    }, ms);
}

// Does the work, or gives back `fallback` when it fails.
// A database that is full or locked may cost us a saved result, but never a running game.
export function orElse<T>(fallback: T, work: () => T): T {
    try {
        return work();
    } catch (error) {
        logProblem("Database problem:", error);
        return fallback;
    }
}
