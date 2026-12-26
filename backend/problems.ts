// Keeps one broken thing from stopping everyone's game.

export function logProblem(what: string, error: unknown): void {
    console.error(what, error);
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
