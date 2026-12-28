// The flat floor, for browsers that can't draw the 3D one: blue lit squares with a white line around every territory.
// Taking a square moves the line, and the category name is written across the biggest open part of the territory.

import type { CSSProperties } from "react";
import type { Game } from "./connection.ts";
import { biggestBlock, lookOf } from "./floorLayout.ts";
import { categoryName, findPlayer } from "./helpers.ts";
import { figureColors, type RoomView } from "../../shared/protocol.ts";

type Props = {
    game: Game;
    room: RoomView;
    lit: string | null;                 // see Lighting in floorLayout.ts
    options: string[];
    onPick: ((playerId: string) => void) | null;
};

export function FloorBoard({ game, room, lit, options, onPick }: Props) {
    const lighting = { myId: game.playerId, lit: lit, options: options, iChoose: onPick !== null, golden: null };     // that one is only shown in 3D
    const owners = room.owners;
    const width = Math.sqrt(owners.length);

    const squares = owners.map((owner, square) => {
        const column = square % width;
        const lineLeft = column > 0 && owners[square - 1] !== owner;
        const lineTop = square >= width && owners[square - width] !== owner;
        // your own territory has a line in your color along its edges
        const edges: string[] = [];
        if (owner === game.playerId) {
            const color = " 0 " + figureColors[findPlayer(room, owner)!.color];
            if (column === 0 || lineLeft) edges.push("inset 5px 0" + color);
            if (square < width || lineTop) edges.push("inset 0 5px" + color);
            if (column === width - 1 || owners[square + 1] !== owner) edges.push("inset -5px 0" + color);
            if (square + width >= owners.length || owners[square + width] !== owner) edges.push("inset 0 -5px" + color);
        }
        const style: CSSProperties = {
            boxShadow: edges.length > 0 ? edges.join(", ") : undefined,
            gridColumn: column + 1,
            gridRow: Math.floor(square / width) + 1,
            borderLeft: lineLeft ? "var(--line-width) solid var(--line)" : undefined,
            borderTop: lineTop ? "var(--line-width) solid var(--line)" : undefined,
        };
        const canPick = onPick !== null && options.includes(owner);
        return <div key={square} className={"square " + lookOf(owner, lighting)} style={style} onClick={canPick ? () => onPick(owner) : undefined} />;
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
        const isMe = owner === game.playerId;
        const color = figureColors[player.color];
        const text = (
            <>
                <span className="label-category">{categoryName(game, player.categoryId)}</span>
                <span className={isMe ? "label-player me" : "label-player"} style={isMe ? { background: color } : { color: color }}>{name}</span>
            </>
        );
        const names = "label on-" + lookOf(owner, lighting);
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
