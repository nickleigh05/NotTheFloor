// Walking into the studio. One question at a time: who are you, then how do you want to play.

import { useEffect, useState } from "react";
import { enter, type Game } from "./connection.ts";
import { FriendsPage, RoomsPage } from "./JoinPages.tsx";
import { setMe, useMe } from "./me.ts";
import { RulesPage } from "./RulesPage.tsx";
import { Swatches } from "./StickFigure.tsx";
import { TvPage } from "./TvPage.tsx";
import type { ClientMessage, PublicRoom } from "../../shared/protocol.ts";

type Page = "start" | "rooms" | "friends" | "rules" | "tv";

const address = new URLSearchParams(location.search);
const roomInLink = (address.get("room") ?? "").toUpperCase();
const invitedTo = /^[A-HJ-NP-Z]{4}$/.test(roomInLink) ? roomInLink : "";      // anybody can make a link with any text in it. Codes have no I and O
const cameForDaily = address.has("daily");       // from a result somebody shared

// The open rooms change all the time, so keep asking while somebody is looking
function usePublicRooms(): PublicRoom[] {
    const [rooms, setRooms] = useState<PublicRoom[]>([]);
    useEffect(() => {
        function load(): void {
            if (document.hidden) return;
            fetch("/api/rooms").then(async (response) => {
                if (response.ok) setRooms(await response.json());       // a busy server sends an error instead of a list
            }).catch(() => {});
        }
        load();
        const timer = setInterval(load, 2500);
        return () => clearInterval(timer);
    }, []);
    return rooms;
}

export function HomeScreen({ game }: { game: Game }) {
    const me = useMe();
    const rooms = usePublicRooms();
    const [page, setPage] = useState<Page>("start");
    const [nameMissing, setNameMissing] = useState(false);
    const [size, setSize] = useState(9);
    const busy = game.status === "connecting";
    const goBack = () => setPage("start");

    function hasName(): boolean {
        if (me.name.trim() !== "") return true;
        setNameMissing(true);
        document.getElementById("name")?.focus();
        return false;
    }

    function go(message: ClientMessage): void {
        if (hasName()) enter(me.name.trim(), me.color, message);
    }

    function openPage(next: Page): void {
        if (hasName()) setPage(next);
    }

    // the yellow button does what you came for
    let first: { title: string; button: string; message: ClientMessage } = { title: "Step onto the floor", button: "Play now", message: { type: "quickPlay" } };
    if (cameForDaily) first = { title: "Can you beat today's floor?", button: "Play the Daily Floor", message: { type: "openDaily" } };
    if (invitedTo) first = { title: "You're invited to room " + invitedTo, button: "Join room " + invitedTo, message: { type: "joinRoom", code: invitedTo } };

    return (
        <main className="hud home">
            <h1 className="visually-hidden">Not the Floor</h1>
            <div className="view" />
            <div className="home-panel">
                {page === "start" && (
                    <form className="panel-page" onSubmit={(event) => { event.preventDefault(); go(first.message); }}>
                        <h2>{first.title}</h2>
                        <div className="field">
                            <label htmlFor="name">Your name</label>
                            <input id="name" value={me.name} maxLength={20} autoComplete="nickname" aria-invalid={nameMissing} aria-describedby="name-hint"
                                onChange={(event) => { setMe(event.target.value, me.color); setNameMissing(false); }} />
                            {nameMissing && <p id="name-hint" className="problem">Type a name first, so rivals know who beat them.</p>}
                        </div>
                        <div className="field">
                            <p>Your color</p>
                            <Swatches chosen={me.color} taken={[]} onChoose={(color) => setMe(me.name, color)} />
                        </div>
                        <button className="button yellow big" disabled={busy}>{busy ? "Connecting" : first.button}</button>
                        <div className="button-pair">
                            <button type="button" className="button big" disabled={busy} onClick={() => go({ type: "quickDuel" })}>1 on 1 <small>one quick duel</small></button>
                            {!cameForDaily && <button type="button" className="button big" disabled={busy} onClick={() => go({ type: "openDaily" })}>Daily Floor <small>one try a day</small></button>}
                        </div>
                        <button type="button" className="button big" disabled={busy} onClick={() => openPage("rooms")}>
                            Public rooms{rooms.length > 0 && <small> {rooms.length} open</small>}
                        </button>
                        <button type="button" className="button big" disabled={busy} onClick={() => openPage("friends")}>Play with friends</button>
                        <div className="small-actions">
                            <button type="button" className="link" onClick={() => setPage("rules")}>How to play</button>
                            <button type="button" className="link" onClick={() => setPage("tv")}>Play on a TV</button>
                        </div>
                    </form>
                )}
                {page === "rooms" && <RoomsPage rooms={rooms} busy={busy} size={size} onSize={setSize} onGo={go} onBack={goBack} />}
                {page === "friends" && <FriendsPage busy={busy} size={size} onSize={setSize} onGo={go} onBack={goBack} onTv={() => setPage("tv")} />}
                {page === "tv" && <TvPage busy={busy} size={size} onSize={setSize} onBack={goBack} />}
                {page === "rules" && <RulesPage color={me.color} onBack={goBack} />}
            </div>
        </main>
    );
}
