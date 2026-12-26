// Timing inside a phase, for the parts the server doesn't care about: the hopping light of the randomizer,
// and when the camera moves on.

import { useEffect, useState } from "react";
import { findPlayer } from "./helpers.ts";
import type { RoomView } from "../../shared/protocol.ts";

export type Show = {
    spot: string | null;        // the randomizer is on this player right now, null = it has landed
    late: boolean;              // the first part of a phase is over
};

export const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useShow(room: RoomView | null): Show {
    const [spot, setSpot] = useState<string | null>(null);
    const [lateFor, setLateFor] = useState("");
    const phase = room?.phase ?? "";
    const key = phase + "|" + room?.challengerId + "|" + room?.duel?.categoryId + "|" + room?.final?.round;

    // hops over the floor, slower and slower, and stops on the player the server picked
    useEffect(() => {
        if (phase !== "randomizer" || calm || !room) {
            setSpot(null);
            return;
        }
        const alive = Array.from(new Set(room.owners));
        const spinFor = (room.phaseMsLeft ?? 0) * 0.6;
        let timer = 0;
        let passed = 0;
        function hop(): void {
            if (passed >= spinFor) {
                setSpot(null);
                return;
            }
            setSpot(alive[Math.floor(Math.random() * alive.length)]);
            const pause = 70 + 200 * (passed / spinFor);
            passed += pause;
            timer = window.setTimeout(hop, pause);
        }
        hop();
        return () => clearTimeout(timer);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- key changes when something new starts, not on every message
    }, [key]);

    // intro: first watch them walk up, then the podium. duelOver: first the winner, then the floor
    useEffect(() => {
        const wait = phase === "intro" ? 2600 : phase === "duelOver" ? 2700 : 0;
        if (wait === 0) return;
        const timer = setTimeout(() => setLateFor(key), Math.min(wait, (room!.phaseMsLeft ?? wait) * 0.45));
        return () => clearTimeout(timer);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- key changes when something new starts, not on every message
    }, [key]);

    return { spot: spot, late: lateFor === key };
}

// Duels between two bots are decided at once, nobody walks to the podium for those
export function hasHumanDuel(room: RoomView): boolean {
    if (!room.duel) return false;
    const duelists = [findPlayer(room, room.duel.challenger.playerId), findPlayer(room, room.duel.defender.playerId)];
    return duelists.some((player) => player !== undefined && !player.isBot);
}
