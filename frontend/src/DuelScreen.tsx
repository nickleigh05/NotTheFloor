// Two people at the podium: whose turn it is, both clocks and the box to answer in. The question is on the giant screen.

import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { answerPlaceholder, duelFeedback, duelTitle, isDuelist, type Flash } from "./duelTexts.ts";
import { Question } from "./Question.tsx";
import { SoundButton } from "./SoundButton.tsx";
import { playSound } from "./sound.ts";
import { StickFigure } from "./StickFigure.tsx";
import { useSpaceToTalk, useSpokenAnswers } from "./useSpokenAnswers.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import { holdToTalk, letGo, useVoice } from "./voice.ts";
import { findPlayer, formatClock, useElapsed } from "./helpers.ts";
import type { DuelistView, DuelView, RoomView } from "../../shared/protocol.ts";

const hurryMs = 10000;          // the last ten seconds of a clock

// Your own guess: a sound, and for a moment the screen flashes red or green
function useFlash(game: Game): Flash {
    const guess = game.lastGuess;
    const [flash, setFlash] = useState<Flash>("");
    useEffect(() => {
        if (!guess || guess.playerId !== game.playerId) return setFlash("");
        playSound(guess.result === "correct" ? "correct" : "wrong");
        setFlash(guess.result);
        const timer = setTimeout(() => setFlash(""), 1500);
        return () => clearTimeout(timer);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- count goes up with every guess, also for the same text twice
    }, [guess?.count]);
    return flash;
}

type SideProps = { game: Game; room: RoomView; duelist: DuelistView; place: "left" | "right"; isActive: boolean; msLeft: number };

// One player's part of the graphic: name plate and clock
function Side({ game, room, duelist, place, isActive, msLeft }: SideProps) {
    const player = findPlayer(room, duelist.playerId)!;
    const isMe = duelist.playerId === game.playerId;
    return (
        <div className={"side " + place + (isActive ? (isMe ? " selected" : " lit") : "") + (isActive && msLeft < hurryMs ? " urgent" : "")}>
            <span className="side-name"><StickFigure color={player.color} /><span>{isMe ? "You" : player.name}</span>{duelist.boosted && <small>+5 sec</small>}</span>
            <span className="side-clock" role="timer">
                {formatClock(msLeft).split("").map((character, index) => (
                    <span key={index} className={character === "." ? "point" : "digit"}>{character}</span>
                ))}
            </span>
        </div>
    );
}

type Props = { game: Game; room: RoomView; duel: DuelView; flat: boolean };

export function DuelScreen({ game, room, duel, flat }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const voice = useVoice();
    const flash = useFlash(game);
    const [text, setText] = useState("");
    const input = useRef<HTMLInputElement>(null);

    const { question, challenger, defender } = duel;
    const { lastGuess: guess, reveal } = game;
    const me = findPlayer(room, game.playerId)!;
    const running = room.phase === "duel";
    const inDuel = isDuelist(duel, game.playerId);
    const myTurn = running && duel.activePlayerId === game.playerId;
    const canAnswer = myTurn && question !== null;
    const iGoFirst = challenger.playerId === game.playerId;

    // only the clock of the active player runs
    const isActive = (duelist: DuelistView) => running && duel.activePlayerId === duelist.playerId;
    const msLeft = (duelist: DuelistView) => isActive(duelist) ? duelist.remainingMs - elapsed : duelist.remainingMs;

    const myMsLeft = msLeft(iGoFirst ? challenger : defender);
    const hurry = myTurn && myMsLeft < hurryMs;
    const tick = hurry ? Math.ceil(myMsLeft / 1000) : 0;
    useEffect(() => {
        if (tick > 0) playSound("tick");
    }, [tick]);

    const listen = inDuel && voice.on;
    const canTalk = listen && canAnswer;
    useSpokenAnswers(listen, canAnswer ? question.id : null, question?.id, myTurn);
    useSpaceToTalk(canTalk, input);

    // a new question means a fresh box, and your turn means the cursor is already in it
    useEffect(() => { setText(""); }, [question?.id, myTurn]);
    useEffect(() => {
        // on a phone the cursor opens the keyboard, which only gets in the way when you talk
        const talkingOnPhone = voice.on && window.matchMedia("(pointer: coarse)").matches;
        if (inDuel && !talkingOnPhone) input.current?.focus();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- turning the microphone on should not move the cursor
    }, [myTurn, question?.id, inDuel]);

    function submit(): void {
        if (!canAnswer || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        setText("");
    }

    const { title, detail } = duelTitle({ game: game, room: room, duel: duel, flash: flash, elapsed: elapsed }, hurry);
    const feedback = duelFeedback(game, room, duel);
    let placeholder = answerPlaceholder(game, room, duel);
    if (canTalk) placeholder = !voice.listening ? "Microphone is starting" : voice.heard !== "" ? voice.heard : voice.holding ? "Listening" : "Say it or type it";

    let screenClass = "hud duel";
    if (myTurn || (!running && iGoFirst)) screenClass += " mine";
    if (hurry) screenClass += " hurry";
    if (flash === "correct" && running && !myTurn) screenClass += " right-guess";
    if ((flash === "wrong" || flash === "close") && canAnswer) screenClass += " wrong-guess";

    return (
        <main className={screenClass}>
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
                <Side game={game} room={room} duelist={challenger} place="left" isActive={isActive(challenger)} msLeft={msLeft(challenger)} />
                <Side game={game} room={room} duelist={defender} place="right" isActive={isActive(defender)} msLeft={msLeft(defender)} />
                {inDuel ? (
                    <form className={"answer" + (canAnswer ? " open" : "") + (listen ? " talking" : "")} onSubmit={(event) => { event.preventDefault(); submit(); }}>
                        <label className="visually-hidden" htmlFor="answer">Your answer</label>
                        <input id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                            placeholder={placeholder}
                            onChange={(event) => { if (myTurn) setText(event.target.value); }} />
                        {listen && <button className={"button talk" + (voice.holding ? " held" : "")} type="button" disabled={!canTalk} title="Or hold the space bar"
                            onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); holdToTalk(); }}
                            onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(event) => event.preventDefault()}>{voice.holding ? "Let go to answer" : "Hold to talk"}</button>}
                        {/* preventDefault keeps the keyboard of a phone open */}
                        <button className="button yellow" disabled={!canAnswer} onMouseDown={(event) => event.preventDefault()}>Send</button>
                        <button className="button" type="button" disabled={!canAnswer}
                            onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Pass</button>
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
