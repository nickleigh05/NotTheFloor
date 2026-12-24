// Shows the 3D floor. Browsers that can't draw 3D get the flat FloorBoard instead.

import { useEffect, useRef, useState } from "react";
import { biggestBlock, FloorBoard, lookOf, type FloorProps } from "./FloorBoard.tsx";
import { categoryName, findPlayer, isMyMove } from "./helpers.ts";
import type { FloorPicture, FloorScene, Label } from "./floorScene.ts";

// three.js is big, so it is loaded separately and the lobby already starts fetching it
export function loadFloorScene() {
    return import("./floorScene.ts");
}

let flat = false;       // remembered, so we only try once

export function Floor3D(props: FloorProps) {
    const { game, room, onPick } = props;
    const holder = useRef<HTMLDivElement>(null);
    const scene = useRef<FloorScene | null>(null);
    const pick = useRef(onPick);
    const [ready, setReady] = useState(false);
    const [useFlat, setUseFlat] = useState(flat);
    pick.current = onPick;

    useEffect(() => {
        if (useFlat) return;
        let gone = false;
        loadFloorScene().then((module) => {
            if (gone) return;
            scene.current = module.createFloorScene(holder.current!, (ownerId) => pick.current?.(ownerId));
            setReady(true);
        }).catch(() => {
            flat = true;
            if (!gone) setUseFlat(true);
        });
        return () => {
            gone = true;
            scene.current?.close();
            scene.current = null;
        };
    }, [useFlat]);

    useEffect(() => {
        if (!ready || !scene.current) return;
        const size = Math.sqrt(room.owners.length);
        const labels: Label[] = Array.from(new Set(room.owners)).map((ownerId) => {
            const player = findPlayer(room, ownerId)!;
            const isMe = ownerId === game.playerId;
            return {
                ownerId: ownerId, category: categoryName(game, player.categoryId), player: isMe ? "You" : player.name,
                isMe: isMe, look: lookOf(ownerId, props), block: biggestBlock(room.owners, size, ownerId),
            };
        });
        const picture: FloorPicture = {
            roomCode: room.code, owners: room.owners, looks: room.owners.map((ownerId) => lookOf(ownerId, props)),
            labels: labels, myMove: isMyMove(room, game.playerId),
        };
        scene.current.show(picture);
    }, [ready, room, props.lit, onPick !== null]);

    if (useFlat) return <FloorBoard {...props} />;

    const territories = Array.from(new Set(room.owners)).map((id) => {
        const player = findPlayer(room, id)!;
        return player.name + ", " + categoryName(game, player.categoryId) + ", " + player.squares;
    });
    return <div ref={holder} className="floor-3d" role="img" aria-label={"The floor. Player, category, squares: " + territories.join("; ")} />;
}
