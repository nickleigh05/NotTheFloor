// The list of categories in the lobby, with a search box and a filter for the type of play.

import { useState, type ReactNode } from "react";
import { send, type Game } from "./connection.ts";
import type { CategoryInfo, RoomView } from "../../shared/protocol.ts";

const kindsOfPlay: { kind: CategoryInfo["kind"]; name: string; how: string }[] = [
    { kind: "mixed", name: "A bit of everything", how: "Photos, emojis, clues or missing words. Each duel is one of those from start to finish." },
    { kind: "picture", name: "Pictures", how: "Name what's in the photo." },
    { kind: "closeup", name: "Close-ups", how: "The photo starts zoomed in and slowly pulls back." },
    { kind: "emoji", name: "Emoji", how: "Work out what the emojis mean." },
    { kind: "blank", name: "Fill in the blank", how: "Say the missing word." },
    { kind: "clue", name: "Clues", how: "Read the clue, give the answer." },
    { kind: "link", name: "Connections", how: "Say what three things have in common." },
    { kind: "scramble", name: "Scrambled words", how: "Put the letters in the right order." },
    { kind: "vowels", name: "Missing vowels", how: "Read the word without its vowels." },
    { kind: "number", name: "Numbers", how: "Every answer is a number." },
];

function choose(category: CategoryInfo): void {
    send({ type: "chooseCategory", categoryId: category.id });
}

// children go below the last category
export function CategoryPicker({ game, room, children }: { game: Game; room: RoomView; children: ReactNode }) {
    const [search, setSearch] = useState("");
    const [kind, setKind] = useState<CategoryInfo["kind"] | "all">("all");

    const wanted = search.trim().toLowerCase();
    const groups = kindsOfPlay.filter((play) => kind === "all" || kind === play.kind).map((play) => ({
        play: play,
        categories: game.categories.filter((category) => category.kind === play.kind && category.name.toLowerCase().includes(wanted)),
    })).filter((group) => group.categories.length > 0);

    function surprise(): void {
        const free = game.categories.filter((category) => !room.players.some((player) => player.categoryId === category.id));
        choose(free[Math.floor(Math.random() * free.length)]);
    }

    return (
        <>
            <div className="picker-top">
                <h1>What do you know best?</h1>
                <p>Your category is yours to defend. Whoever challenges you has to beat you at it.</p>
                <div className="search-row">
                    <input type="search" aria-label="Search categories" placeholder={"Search " + game.categories.length + " categories"} value={search} onChange={(event) => setSearch(event.target.value)} />
                    <button className="button" onClick={surprise}>Surprise me</button>
                </div>
                <div className="chips" role="group" aria-label="Type of play">
                    <button aria-pressed={kind === "all"} onClick={() => setKind("all")}>All</button>
                    {kindsOfPlay.map((play) => <button key={play.kind} aria-pressed={kind === play.kind} onClick={() => setKind(play.kind)}>{play.name}</button>)}
                </div>
            </div>

            <div className="picker-list">
                {groups.length === 0 && <p className="hint">No category called "{search}". Try a shorter word.</p>}
                {groups.map((group) => (
                    <div key={group.play.kind}>
                        <h2>{group.play.name}</h2>
                        <p className="hint">{group.play.how}</p>
                        <div className="categories">
                            {group.categories.map((category) => {
                                const owner = room.players.find((player) => player.categoryId === category.id);
                                const mine = owner?.id === game.playerId;
                                return (
                                    <button key={category.id} className={"category" + (mine ? " mine" : owner ? " taken" : "")} aria-pressed={mine} disabled={owner !== undefined && !mine}
                                        onClick={() => choose(category)}>
                                        {category.name}
                                        {owner && !mine && <small>{owner.name} has it</small>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
                {children}
            </div>
        </>
    );
}
