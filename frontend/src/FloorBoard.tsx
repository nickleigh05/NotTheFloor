// Draws the floor: blue lit squares with a white line around every territory. Taking a square moves the line,
// and the category name is written across the biggest open part of the slab.

import type { CSSProperties } from "react";
import type { Game } from "./connection.ts";
import { categoryName, findPlayer } from "./helpers.ts";
import type { RoomView } from "../../shared/protocol.ts";

type Props = {
    game: Game;
    room: RoomView;
    lit: string | null;                 // this player is selected: yellow if it is you, white for others
    options: string[];                  // when choosing: only these slabs stay bright
    onPick: ((playerId: string) => void) | null;
};

type Block = { row: number; column: number; width: number; height: number };

// The biggest rectangle inside a slab, so the name sits in the middle of it. Of two equal ones the wider wins.
function biggestBlock(owners: string[], size: number, playerId: string): Block {
    let best: Block = { row: 0, column: 0, width: 0, height: 0 };
    for (let start = 0; start < owners.length; start++) {
        const row = Math.floor(start / size);
        const column = start % size;
        let width = size - column;
        for (let height = 1; row + height <= size; height++) {
            let free = 0;
            while (free < width && owners[(row + height - 1) * size + column + free] === playerId) free++;
            width = free;       // each extra row can only make the rectangle narrower
            if (width === 0) break;
            const area = width * height;
            const bestArea = best.width * best.height;
            if (area > bestArea || (area === bestArea && width > best.width)) {
                best = { row: row, column: column, width: width, height: height };
            }
        }
    }
    return best;
}

export function FloorBoard({ game, room, lit, options, onPick }: Props) {
    const owners = room.owners;
    const width = Math.sqrt(owners.length);
    const choosing = options.length > 0;

    function look(playerId: string): string {
        if (lit === playerId) return playerId === game.playerId ? "selected" : "lit";
        if (!choosing) return "";
        if (options.includes(playerId)) return onPick ? "pickable" : "option";
        return onPick ? "faded" : "";      // only dim the rest when it is you who has to choose
    }

    const squares = owners.map((owner, square) => {
        const column = square % width;
        const lineLeft = column > 0 && owners[square - 1] !== owner;
        const lineTop = square >= width && owners[square - width] !== owner;
        const style: CSSProperties = {
            gridColumn: column + 1,
            gridRow: Math.floor(square / width) + 1,
            borderLeft: lineLeft ? "var(--line-width) solid var(--line)" : undefined,
            borderTop: lineTop ? "var(--line-width) solid var(--line)" : undefined,
        };
        const canPick = onPick !== null && options.includes(owner);
        return <div key={square} className={"square " + look(owner)} style={style} onClick={canPick ? () => onPick(owner) : undefined} />;
    });

    const labels = Array.from(new Set(owners)).map((owner) => {
        const block = biggestBlock(owners, width, owner);
        const player = findPlayer(room, owner)!;
        const name = owner === game.playerId ? "You" : player.name;
        const style: CSSProperties = {
            gridRow: block.row + 1 + " / span " + block.height,
            gridColumn: block.column + 1 + " / span " + block.width,
            fontSize: "calc(var(--label) * " + (1 + (block.width - 1) * 0.35) + ")",
        };
        const text = (
            <>
                <span className="label-category">{categoryName(game, player.categoryId)}</span>
                <span className={owner === game.playerId ? "label-player me" : "label-player"}>{name}</span>
            </>
        );
        const names = "label on-" + (look(owner) || "blue");
        if (onPick && options.includes(owner)) {
            return <button key={owner} className={names} style={style} onClick={() => onPick(owner)}>{text}</button>;
        }
        return <div key={owner} className={names} style={style}>{text}</div>;
    });

    return (
        <div className="floor-frame"><div className={"floor size-" + width} style={{ gridTemplateColumns: "repeat(" + width + ", 1fr)", gridTemplateRows: "repeat(" + width + ", 1fr)" }}>
            {squares}
            {labels}
        </div></div>
    );
}
