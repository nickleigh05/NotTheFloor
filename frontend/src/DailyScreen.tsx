// The Daily Floor: what it is, playing it, and the result you can share. The question is on the giant screen, like in a duel.

import { useEffect, useState } from "react";
import { AnswerForm } from "./AnswerForm.tsx";
import { closeDaily, send, type Game } from "./connection.ts";
import { categoryName, formatClock, useElapsed } from "./helpers.ts";
import { Question } from "./Question.tsx";
import { canShare, shareText } from "./share.ts";
import { SoundButton } from "./SoundButton.tsx";
import { playSound } from "./sound.ts";
import { StickFigure } from "./StickFigure.tsx";
import { TopBar } from "./TopBar.tsx";
import { useMe } from "./me.ts";
import { useFlash } from "./useFlash.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import type { DailyView } from "../../shared/protocol.ts";

const hurryMs = 10000;

type Props = { game: Game; daily: DailyView; flat: boolean };

export function DailyScreen({ game, daily, flat }: Props) {
    if (daily.phase === "ready") return <Ready daily={daily} />;
    if (daily.phase === "done") return <Result game={game} daily={daily} />;
    return <Playing game={game} daily={daily} flat={flat} />;
}

function wonSquares(daily: DailyView): number {
    return daily.squares.filter((square) => square.result === "won").length;
}

function days(count: number): string {
    return count + (count === 1 ? " day" : " days");
}

function Ready({ daily }: { daily: DailyView }) {
    return (
        <main className="hud home">
            <div className="view" />
            <div className="home-panel">
                <div className="panel-page">
                    <button type="button" className="back" onClick={closeDaily}>Back</button>
                    <h2>Daily Floor {daily.number}</h2>
                    <p>Nine squares, one question each, {daily.clockMs / 1000} seconds for all of them. Everybody gets the same questions today, and you have one try.</p>
                    <p className="hint">Don't know it? Pass, and you lose that square. A wrong guess only costs time.</p>
                    {daily.streak > 0 && <p><strong>{days(daily.streak)} in a row.</strong> Play today to keep it going.</p>}
                    <button className="button yellow big" autoFocus onClick={() => send({ type: "startDaily" })}>Start the clock</button>
                    <VoiceButton className="link" />
                </div>
            </div>
        </main>
    );
}

function Playing({ game, daily, flat }: Props) {
    const me = useMe();
    const flash = useFlash(game);
    const elapsed = useElapsed(game.receivedAt);
    const running = daily.phase === "running";
    const msLeft = daily.msLeft - elapsed;
    const hurry = running && msLeft < hurryMs;
    const tick = hurry ? Math.ceil(msLeft / 1000) : 0;
    useEffect(() => {
        if (tick > 0) playSound("tick");
    }, [tick]);

    const { question } = daily;
    const { lastGuess: guess, reveal } = game;
    const square = daily.squares.findIndex((candidate) => candidate.result === "open");
    const missed = running && guess !== null && guess.result !== "correct";

    const category = running ? categoryName(game, daily.squares[square].categoryId) : "";
    let title = running ? "Square " + (square + 1) + " of " + daily.squares.length : "Get ready";
    let detail = question ? question.prompt : "Starts in " + Math.max(1, Math.ceil(msLeft / 1000));
    if (flash === "wrong") title = "Wrong!";
    if (flash === "close") title = "So close!";
    if (flash === "wrong" || flash === "close") detail = "Try again or pass";

    let screenClass = "hud duel mine";
    if (hurry) screenClass += " hurry";
    if (flash === "correct") screenClass += " right-guess";
    if (flash === "wrong" || flash === "close") screenClass += " wrong-guess";

    return (
        <main className={screenClass}>
            <div className="top">
                <TopBar label={running ? "Category" : "Daily Floor"} text={running ? category : String(daily.number)} question="Your clock keeps running." onLeave={closeDaily} />
                <header className="turn">
                    <div className="turn-text" aria-live="assertive">
                        <h1>{title}</h1>
                        <p>{detail}</p>
                    </div>
                </header>
            </div>
            <div className="view">
                {flat && question && <Question question={question} />}
                {question?.clue && <p className="visually-hidden">{question.clue.replace("____", "blank")}</p>}
            </div>
            <div className="versus">
                <div className={"side left selected" + (hurry ? " urgent" : "")}>
                    <span className="side-name"><StickFigure color={me.color} /><span>{me.name || "You"}</span></span>
                    <span className="side-clock" role="timer">
                        {formatClock(running ? msLeft : daily.clockMs).split("").map((character, index) => (
                            <span key={index} className={character === "." ? "point" : "digit"}>{character}</span>
                        ))}
                    </span>
                </div>
                <div className="side right">
                    <span className="side-name"><Squares daily={daily} /></span>
                    <span className="side-clock" aria-label="Squares won">{wonSquares(daily)}</span>
                </div>
                <AnswerForm questionId={question?.id} myTurn={running} placeholder={!running ? "Get ready" : missed ? "Not \"" + guess.text + "\"" : "Type your answer"}
                    rightText="" passText="Don't know it? Pass. You lose this square" />
            </div>
            <footer className="under">
                <p className="feedback" role="status">
                    {reveal && <>Last answer: <strong>{reveal.answer}</strong>{reveal.credit && <small> Photo: {reveal.credit}</small>}</>}
                </p>
                <div className="small-actions">
                    <VoiceButton className="link" />
                    <SoundButton />
                </div>
            </footer>
        </main>
    );
}

// Nine little squares in a row, so you see how far you are
function Squares({ daily }: { daily: DailyView }) {
    const next = daily.squares.findIndex((square) => square.result === "open");
    return (
        <span className="daily-row" role="img" aria-label={"Square " + (next + 1) + " of " + daily.squares.length}>
            {daily.squares.map((square, i) => <i key={square.categoryId} className={i === next ? "now" : square.result} />)}
        </span>
    );
}

// Three rows of squares without a single answer in them, so sharing it spoils nothing
function shareable(daily: DailyView): string {
    const squares = daily.squares.map((square) => square.result === "won" ? "🟦" : "⬛");
    const rows = [0, 3, 6].map((start) => squares.slice(start, start + 3).join(""));
    const streak = daily.streak > 1 ? ", " + days(daily.streak) + " in a row" : "";
    return "Not the Floor, Daily " + daily.number + "\n" + wonSquares(daily) + " of 9 squares in " + secondsUsed(daily) + " seconds" + streak + "\n" + rows.join("\n");
}

function secondsUsed(daily: DailyView): number {
    return Math.round((daily.clockMs - daily.msLeft) / 1000);
}

function Result({ game, daily }: { game: Game; daily: DailyView }) {
    const elapsed = useElapsed(game.receivedAt);
    const [shared, setShared] = useState<"" | "shared" | "copied" | "blocked">("");
    const won = wonSquares(daily);
    const minutesLeft = Math.ceil(Math.max(0, daily.nextInMs - elapsed) / 60000);
    const link = location.origin + "/?daily";

    let title = won + " of 9 squares";
    if (won === 9) title = "The whole floor!";
    let standing = daily.players === 1 ? "You're the first one today." : daily.players + " people played today.";
    if (daily.betterThan !== null) standing = "Better than " + daily.betterThan + "% of the " + daily.players + " people who played today.";

    return (
        <main className="hud home">
            <div className="view" />
            <div className="home-panel">
                <div className="panel-page">
                    <p className="hint">Daily Floor {daily.number}</p>
                    <h2>{title}</h2>
                    <p>{daily.msLeft > 0 ? "In " + secondsUsed(daily) + " seconds. " : "Your time ran out. "}{standing}{daily.streak > 1 && " " + days(daily.streak) + " in a row!"}</p>
                    <ol className="daily-floor">
                        {daily.squares.map((square) => (
                            <li key={square.categoryId} className={square.result}>
                                <small>{categoryName(game, square.categoryId)}</small>
                                <strong>{square.answer}</strong>
                                <span className="visually-hidden">{square.result}</span>
                            </li>
                        ))}
                    </ol>
                    <button className="button yellow big" onClick={() => { shareText(shareable(daily), link).then(setShared); }}>
                        {canShare ? "Share your result" : shared === "copied" ? "Copied, paste it anywhere" : "Copy your result"}
                    </button>
                    {shared === "blocked" && <pre className="share-text">{shareable(daily) + "\n" + link}</pre>}
                    <button className="button big" onClick={() => { closeDaily(); send({ type: "quickPlay" }); }}>Play a real game</button>
                    <button type="button" className="link" onClick={closeDaily}>Back to the start</button>
                    <p className="hint">Next floor in {Math.floor(minutesLeft / 60)} h {minutesLeft % 60} min.</p>
                </div>
            </div>
        </main>
    );
}
