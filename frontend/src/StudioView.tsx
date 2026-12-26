// Keeps the 3D studio up to date with the game. Sits behind every screen and is never closed.

import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { categoryName, findPlayer, ordinal } from "./helpers.ts";
import { useMe } from "./me.ts";
import { dailyPicture, gamePicture, homePicture } from "./studioPicture.ts";
import type { Show } from "./useShow.ts";
import type { Studio } from "./studio/types.ts";

export function StudioView({ game, show, onFlat }: { game: Game; show: Show; onFlat: () => void }) {
    const holder = useRef<HTMLDivElement>(null);
    const studio = useRef<Studio | null>(null);
    const [ready, setReady] = useState(false);
    const [, setTick] = useState(0);
    const me = useMe();
    const room = game.room;

    useEffect(() => {
        if (studio.current) return;
        // three.js is big, so the page is usable before it has arrived
        import("./studio/studio.ts").then((module) => {
            if (studio.current) return;
            studio.current = module.createStudio(holder.current!);
            setReady(true);
        }).catch(onFlat);       // no 3D in this browser
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the studio is built once
    }, []);

    // counts down on the giant screen after a pass
    const waiting = room?.phase === "duel" && room.duel?.question === null;
    useEffect(() => {
        if (!waiting) return;
        const timer = setInterval(() => setTick((tick) => tick + 1), 250);
        return () => clearInterval(timer);
    }, [waiting]);

    useEffect(() => {
        if (!studio.current) return;
        const outside = game.daily && game.daily.phase !== "ready" ? dailyPicture(game, game.daily, me.color) : homePicture(me.name, me.color);
        studio.current.show(room ? gamePicture(game, room, show) : outside);
        const picking = room !== null && room.phase === "challenge" && room.challengerId === game.playerId;
        studio.current.onPick(picking ? (ownerId) => send({ type: "challenge", opponentId: ownerId }) : null);
    });

    let description = "The studio";
    if (room && room.phase !== "lobby") {
        const standing = room.players.filter((player) => !player.eliminated);
        description = "The floor. " + standing.map((player) => player.name + ", " + categoryName(game, player.categoryId) + ", squares: " + player.squares).join("; ")
            + (room.phase === "gameOver" ? ". You finished " + ordinal(findPlayer(room, game.playerId)?.place ?? 0) : "");
    }
    return <div ref={holder} className={"studio" + (ready ? " ready" : "")} role="img" aria-label={description} />;
}
