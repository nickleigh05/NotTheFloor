import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { Question } from "./Question.tsx";
import { SoundButton } from "./SoundButton.tsx";
import { playSound } from "./sound.ts";
import { StickFigure } from "./StickFigure.tsx";
import { VoiceButton } from "./VoiceButton.tsx";
import { forgetHeard, holdToTalk, letGo, startFresh, startListening, stopListening, useVoice } from "./voice.ts";
import { categoryName, findPlayer, formatClock, useElapsed } from "./helpers.ts";
import type { DuelistView, DuelView, RoomView } from "../../shared/protocol.ts";

type Props = { game: Game; room: RoomView; duel: DuelView; flat: boolean };

export function DuelScreen({ game, room, duel, flat }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const [text, setText] = useState("");
    const input = useRef<HTMLInputElement>(null);

    const running = room.phase === "duel";
    const myTurn = running && duel.activePlayerId === game.playerId;
    const inDuel = duel.challenger.playerId === game.playerId || duel.defender.playerId === game.playerId;
    const me = findPlayer(room, game.playerId)!;
    const active = findPlayer(room, duel.activePlayerId)!;
    const question = duel.question;
    const category = categoryName(game, duel.categoryId);
    const guess = game.lastGuess;
    const reveal = game.reveal;
    const voice = useVoice();

    // the microphone stays on for the whole duel, but only your own turn is sent
    const listen = inDuel && voice.on;
    const answering = useRef(0);
    answering.current = myTurn && question ? question.id : 0;
    useEffect(() => {
        if (!listen) return;
        startListening((heard, isFinal) => {
            if (answering.current !== 0) send({ type: "speech", questionId: answering.current, heard: heard, isFinal: isFinal });
        });
        return stopListening;
    }, [listen]);
    useEffect(() => {
        if (answering.current === 0) startFresh();
        else forgetHeard();
    }, [question?.id, myTurn]);

    // a new question means a fresh box, and your turn means the cursor is already in it
    useEffect(() => { setText(""); }, [question?.id, myTurn]);
    useEffect(() => {
        // on a phone the cursor opens the keyboard, which only gets in the way when you talk
        const talkingOnPhone = voice.on && window.matchMedia("(pointer: coarse)").matches;
        if (inDuel && !talkingOnPhone) input.current?.focus();
    }, [myTurn, question?.id, inDuel]);

    // your own guess: a sound, and for a moment the screen flashes red or green
    const [flash, setFlash] = useState<"" | "correct" | "close" | "wrong">("");
    useEffect(() => {
        if (!guess || guess.playerId !== game.playerId) return setFlash("");
        playSound(guess.result === "correct" ? "correct" : "wrong");
        setFlash(guess.result);
        const timer = setTimeout(() => setFlash(""), 1500);
        return () => clearTimeout(timer);
    }, [guess?.count]);
    const gotItRight = flash === "correct" && running && !myTurn;
    const gotItWrong = (flash === "wrong" || flash === "close") && myTurn && question !== null;

    // hold the button, or the space bar while the box is empty
    const canTalk = listen && myTurn && question !== null;
    useEffect(() => {
        if (!canTalk) return;
        function press(event: KeyboardEvent): void {
            const inBox = event.target === input.current;
            if (event.code !== "Space" || (inBox ? input.current!.value !== "" : event.target !== document.body)) return;
            event.preventDefault();
            if (!event.repeat) holdToTalk();
        }
        function release(event: KeyboardEvent): void {
            if (event.code === "Space") letGo();
        }
        window.addEventListener("keydown", press);
        window.addEventListener("keyup", release);
        window.addEventListener("blur", letGo);
        return () => {
            window.removeEventListener("keydown", press);
            window.removeEventListener("keyup", release);
            window.removeEventListener("blur", letGo);
            letGo();
        };
    }, [canTalk]);

    function submit(): void {
        if (!myTurn || !question || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        setText("");
    }

    // one player's part of the graphic: name plate and clock
    function side(duelist: DuelistView, place: "left" | "right") {
        const player = findPlayer(room, duelist.playerId)!;
        const isActive = running && duel.activePlayerId === duelist.playerId;
        const ms = isActive ? duelist.remainingMs - elapsed : duelist.remainingMs;
        const isMe = duelist.playerId === game.playerId;
        return (
            <div className={"side " + place + (isActive ? (isMe ? " selected" : " lit") : "") + (isActive && ms < 10000 ? " urgent" : "")}>
                <span className="side-name"><StickFigure color={player.color} /><span>{isMe ? "You" : player.name}</span>{duelist.boosted && <small>+5 sec</small>}</span>
                <span className="side-clock" role="timer">
                    {formatClock(ms).split("").map((character, index) => (
                        <span key={index} className={character === "." ? "point" : "digit"}>{character}</span>
                    ))}
                </span>
            </div>
        );
    }

    const challengerName = findPlayer(room, duel.challenger.playerId)!.name;
    const iGoFirst = duel.challenger.playerId === game.playerId;

    let placeholder = "Get ready";
    if (running) placeholder = "Wait for your turn";
    if (myTurn && !question) placeholder = "Next one is coming";
    if (myTurn && question) {
        const missed = guess && guess.result !== "correct" && guess.playerId === game.playerId;
        placeholder = missed ? "Not \"" + guess.text + "\"" : "Type your answer";
        if (listen) placeholder = !voice.listening ? "Microphone is starting" : voice.heard !== "" ? voice.heard : voice.holding ? "Listening" : "Say it or type it";
    }

    // the last ten seconds of your own clock
    const mySide = duel.challenger.playerId === game.playerId ? duel.challenger : duel.defender;
    const myMsLeft = mySide.remainingMs - elapsed;
    const hurry = myTurn && myMsLeft < 10000;
    const tick = hurry ? Math.ceil(myMsLeft / 1000) : 0;
    useEffect(() => {
        if (tick > 0) playSound("tick");
    }, [tick]);

    // the big line above the question always says who has to answer
    let turn = active.name + (question ? " is answering" : " skipped");
    if (myTurn) turn = !question ? "You skipped" : hurry ? "Your turn! Hurry!" : "Your turn!";

    let feedback = "";
    if (running && inDuel && !myTurn && guess?.result === "correct" && guess.playerId === game.playerId) feedback = "Correct! " + active.name + " is up.";
    if (guess && guess.result !== "correct" && guess.playerId === duel.activePlayerId) {
        if (!myTurn) feedback = active.name + " guessed \"" + guess.text + "\"";
        else feedback = guess.result === "close" ? "So close! Check the spelling of \"" + guess.text + "\"" : "Not \"" + guess.text + "\". Try again, or skip";
    }
    if (!running && inDuel) feedback = "Type or say the answer, then tap Send. Don't know it? Tap Skip.";

    let title = turn;
    let detail = question ? question.prompt : reveal?.reason === "pass" ? "The answer was " + reveal.answer : "The clock is still running";
    if (gotItRight) title = "Correct!";
    if (gotItRight) detail = "Now " + active.name + " has to answer";
    if (gotItWrong) title = flash === "close" ? "So close!" : "Wrong!";
    if (gotItWrong) detail = flash === "close" ? "Check your spelling" : "Still your turn. Try again or skip";
    if (!running) {
        title = iGoFirst ? "You go first" : inDuel ? challengerName + " goes first, then you" : challengerName + " goes first";
        detail = category + (room.phaseMsLeft === null ? "" : " starts in " + Math.max(1, Math.ceil((room.phaseMsLeft - elapsed) / 1000)));
    }

    return (
        <main className={"hud duel" + (myTurn || (!running && iGoFirst) ? " mine" : "") + (hurry ? " hurry" : "") + (gotItRight ? " right-guess" : "") + (gotItWrong ? " wrong-guess" : "")}>
            <header className="turn">
                <div className="turn-text" aria-live="assertive">
                    <h1>{title}</h1>
                    <p>{detail}</p>
                </div>
                {!running && inDuel && me.hasBoost && !room.final &&
                    <div className="actions"><button className="button dark" onClick={() => send({ type: "useBoost" })}>Use your 5 second boost</button></div>}
            </header>

            <div className="view">
                {flat && question && <Question question={question} />}
                {question?.clue && <p className="visually-hidden">{question.clue.replace("____", "blank")}</p>}
            </div>

            <div className="versus">
                {side(duel.challenger, "left")}
                {side(duel.defender, "right")}
                {inDuel ? (
                    <form className={"answer" + (myTurn && question ? " open" : "") + (listen ? " talking" : "")} onSubmit={(event) => { event.preventDefault(); submit(); }}>
                        <label className="visually-hidden" htmlFor="answer">Your answer</label>
                        <input key="answer" id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                            placeholder={placeholder}
                            onChange={(event) => { if (myTurn) setText(event.target.value); }} />
                        {listen && <button className={"button talk" + (voice.holding ? " held" : "")} type="button" disabled={!canTalk} title="Or hold the space bar"
                            onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); holdToTalk(); }}
                            onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(event) => event.preventDefault()}>{voice.holding ? "Let go to answer" : "Hold to talk"}</button>}
                        {/* preventDefault keeps the keyboard of a phone open */}
                        <button className="button yellow" disabled={!myTurn || !question} onMouseDown={(event) => event.preventDefault()}>Send</button>
                        <button className="button" type="button" disabled={!myTurn || !question}
                            onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Skip</button>
                    </form>
                ) : (
                    <div className="answer watching">
                        <p>{guess && guess.playerId === duel.activePlayerId ? guess.text : me.eliminated ? "You're out, watching this duel" : "You're watching this duel"}</p>
                        {me.eliminated && <button className="button" onClick={() => send({ type: "leaveRoom" })}>Leave game</button>}
                    </div>
                )}
            </div>

            <footer className="under">
                <p key={guess?.count} className={"feedback" + (feedback !== "" && guess ? " " + guess.result : "")} role="status">
                    {feedback}
                    {feedback === "" && reveal && <>Last answer: <strong>{reveal.answer}</strong>{reveal.credit && <small> Photo: {reveal.credit}</small>}</>}
                </p>
                <div className="small-actions">
                    {inDuel && <VoiceButton className="link" />}
                    <SoundButton />
                </div>
                {inDuel && voice.problem !== "" && <p className="hint" role="status">{voice.problem}</p>}
            </footer>
        </main>
    );
}
