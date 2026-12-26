// Returns a shuffled copy, the original stays as it is
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        const temp = result[i];
        result[i] = result[j];
        result[j] = temp;
    }
    return result;
}

export function pickRandom<T>(items: T[], random: () => number = Math.random): T {
    return items[Math.floor(random() * items.length)];
}
