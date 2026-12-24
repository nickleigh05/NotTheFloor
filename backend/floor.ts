// The grid of squares. owners[i] is the id of the player who owns square i.
// Squares are numbered left to right, top to bottom.

export type Floor = {
    width: number;
    owners: string[];
};

export function createFloor(playerIds: string[]): Floor {

    return { width: Math.sqrt(playerIds.length), owners: playerIds.slice() };
}

// Everyone whose territory touches this player's territory (up, down, left, right)
export function getNeighbors(floor: Floor, playerId: string): string[] {

    const neighbors = new Set<string>();

    for (let square = 0; square < floor.owners.length; square++) {
        if (floor.owners[square] !== playerId) continue;

        const column = square % floor.width;
        const touching: number[] = [];
        if (column > 0) touching.push(square - 1);
        if (column < floor.width - 1) touching.push(square + 1);
        if (square >= floor.width) touching.push(square - floor.width);
        if (square + floor.width < floor.owners.length) touching.push(square + floor.width);

        for (const next of touching) {
            if (floor.owners[next] !== playerId) {
                neighbors.add(floor.owners[next]);
            }
        }
    }

    return Array.from(neighbors);
}

export function takeTerritory(floor: Floor, winnerId: string, loserId: string): Floor {

    return {
        width: floor.width,
        owners: floor.owners.map((owner) => (owner === loserId ? winnerId : owner)),
    };
}

export function countSquares(floor: Floor, playerId: string): number {

    return floor.owners.filter((owner) => owner === playerId).length;
}
