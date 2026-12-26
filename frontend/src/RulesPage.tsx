// How to play, and who is best at it.

import { useEffect, useState } from "react";
import { StickFigure } from "./StickFigure.tsx";
import type { LeaderboardRow } from "../../shared/protocol.ts";

export function RulesPage({ color, onBack }: { color: number; onBack: () => void }) {
    const [leaders, setLeaders] = useState<LeaderboardRow[]>([]);

    useEffect(() => {
        fetch("/api/leaderboard")
            .then((response) => response.json())
            .then((rows: LeaderboardRow[]) => setLeaders(rows.filter((row) => row.duelsWon > 0).slice(0, 5)))
            .catch(() => {});       // the page works fine without it
    }, []);

    return (
        <div className="panel-page">
            <button type="button" className="back" onClick={onBack}>Back</button>
            <h2>How to play</h2>
            <ol className="rules">
                <li><StickFigure color={color} /><p><strong>You stand on the floor</strong> with the category you know best. So does everybody else.</p></li>
                <li><i className="rule-square" /><p><strong>Your square turns yellow?</strong> You're up. Challenge a neighbor and duel in their category.</p></li>
                <li><b className="rule-clock">45</b><p><strong>Each of you gets 45 seconds.</strong> Say or type the answer, and your rival's clock runs instead of yours. Don't know it? Pass, and the next one comes after 3 seconds.</p></li>
                <li><i className="rule-square blue" /><p><strong>Out of time means out of the game.</strong> The winner takes your squares. Own the whole floor to win.</p></li>
                <li><i className="rule-square golden">★</i><p><strong>Win three in a row, or win on the hidden Golden Square,</strong> and you pick a prize: swap categories with anybody, or save 5 extra seconds. From 9 players.</p></li>
            </ol>
            {leaders.length > 0 && (
                <>
                    <h2>Top players</h2>
                    <table className="leaders">
                        <thead><tr><th>Name</th><th>Floors won</th><th>Duels won</th></tr></thead>
                        <tbody>
                            {leaders.map((row, index) => (
                                <tr key={index}><td>{row.name}</td><td>{row.gamesWon}</td><td>{row.duelsWon}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </div>
    );
}
