import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { SoundButton } from "./SoundButton.tsx";
import { playSound } from "./sound.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import { forgetHeard, startListening, stopListening, useVoice } from "./voice.ts";
import { categoryName, findPlayer, formatClock, useElapsed } from "./helpers.ts";
import type { DuelistView, DuelView, QuestionView, RoomView } from "../../shared/protocol.ts";

type Props = { game: Game; room: RoomView; duel: DuelView };

// Text with ____ in it gets a real blank to look at
function Clue({ text }: { text: string }) {
    const parts = text.split("____");
    if (parts.length === 1) return <>{text}</>;
    return <>{parts[0]}<span className="blank"><span className="visually-hidden">blank</span></span>{parts[1]}</>;
}

function Question({ question, isAlbum }: { question: QuestionView; isAlbum: boolean }) {
    if (question.imageUrl && question.kind === "closeup") {
        return <div key={question.id} className="closeup"><img className="photo" src={question.imageUrl} alt={question.prompt} /></div>;
    }
    if (question.imageUrl) {
        return <img key={question.id} className="photo" src={question.imageUrl} alt={question.prompt} />;
    }
    const clue = question.clue ?? "";
    if (isAlbum) {
        const cut = clue.indexOf(" - ");
        return (
            <div className={"record record-" + (question.id % 4)}>
                <p className="record-title"><Clue text={clue.slice(cut + 3)} /></p>
                <p className="record-artist">{clue.slice(0, cut)}</p>
            </div>
        );
    }
    if (question.kind === "emoji") return <p className="clue emoji">{clue}</p>;
    if (question.kind === "scramble" || question.kind === "vowels") return <p className="clue letters">{clue}</p>;
    return <p className={clue.length <= 3 ? "clue symbol" : "clue"}><Clue text={clue} /></p>;
}

export function DuelScreen({ game, room, duel }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const [text, setText] = useState("");
    const input = useRef<HTMLInputElement>(null);

    const running = room.phase === "duel";
    const myTurn = running && duel.activePlayerId === game.playerId;
    const inDuel = duel.challenger.playerId === game.playerId || duel.defender.playerId === game.playerId;
    const me = findPlayer(room, game.playerId)!;
    const active = findPlayer(room, duel.activePlayerId)!;
    const lockedMs = Math.max(0, duel.lockedMs - elapsed);
    const question = duel.question;
    const category = categoryName(game, duel.categoryId);
    // showing an emoji before the duel gets the emoji font ready in time
    const isEmoji = game.categories.find((entry) => entry.id === duel.categoryId)?.kind === "emoji";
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
    useEffect(() => { forgetHeard(); }, [question?.id, myTurn]);

    // a new question means a fresh box, and your turn means the cursor is already in it
    useEffect(() => { setText(""); }, [question?.id, myTurn]);
    useEffect(() => {
        // on a phone the cursor opens the keyboard, which only gets in the way when you talk
        const talkingOnPhone = voice.on && window.matchMedia("(pointer: coarse)").matches;
        if (inDuel && !talkingOnPhone) input.current?.focus();
    }, [myTurn, question?.id, inDuel]);

    useEffect(() => {
        if (guess && guess.playerId === game.playerId) playSound(guess.result === "correct" ? "correct" : "wrong");
    }, [guess?.count]);

    function submit(): void {
        if (!myTurn || !question || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        setText("");
    }

    function side(duelist: DuelistView) {
        const isActive = running && duel.activePlayerId === duelist.playerId;
        const ms = isActive ? duelist.remainingMs - elapsed : duelist.remainingMs;
        const isMe = duelist.playerId === game.playerId;
        return (
            <div className={"side" + (isActive ? (isMe ? " selected" : " lit") : "") + (isActive && ms < 10000 ? " urgent" : "")}
                style={{ flexGrow: Math.max(1, ms) }}>
                <span className="side-name">{isMe ? "You" : findPlayer(room, duelist.playerId)!.name}</span>
                <span className="side-clock" role="timer">
                    {formatClock(ms).split("").map((character, index) => (
                        <span key={index} className={character === "." ? "point" : "digit"}>{character}</span>
                    ))}
                </span>
                {duelist.boosted && <span className="side-boost">+5 seconds</span>}
            </div>
        );
    }

    const challengerName = findPlayer(room, duel.challenger.playerId)!.name;
    const iGoFirst = duel.challenger.playerId === game.playerId;

    let placeholder = "Get ready";
    if (running) placeholder = "Wait for your turn";
    if (myTurn && !question) placeholder = "Next one is coming";
    if (myTurn && question) {
        placeholder = !voice.listening ? "Type your answer" : voice.heard === "" ? "Say it or type it" : "Heard: " + voice.heard;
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
    let turn = active.name + " is answering";
    if (myTurn) turn = !question ? "You passed" : hurry ? "Your turn! Hurry!" : "Your turn!";

    let feedback = "";
    if (running && inDuel && !myTurn && guess?.result === "correct" && guess.playerId === game.playerId) feedback = "Correct! " + active.name + " is up.";
    if (guess && guess.result !== "correct" && guess.playerId === duel.activePlayerId) {
        if (!myTurn) feedback = active.name + " guessed \"" + guess.text + "\"";
        else feedback = guess.result === "close" ? "So close! Check the spelling of \"" + guess.text + "\"" : "Not \"" + guess.text + "\". Try again";
    }

    return (
        <main className={"duel" + (myTurn ? " mine" : "") + (hurry ? " hurry" : "")}>
            <div className="sides">
                {side(duel.challenger)}
                {side(duel.defender)}
            </div>

            <div className="stage">
                {!running && (
                    <div className="intro">
                        <p>{room.final ? "Final, round " + room.final.round : inDuel ? "Your duel" : "Next duel"}</p>
                        <h1>{category}</h1>
                        {isEmoji && <p className="emoji" aria-hidden="true">🤔</p>}
                        <p className={"first" + (iGoFirst ? " yellow" : "")}>{iGoFirst ? "You go first" : inDuel ? challengerName + " goes first, then you" : challengerName + " goes first"}</p>
                        <p className="intro-count" role="timer">{Math.max(1, Math.ceil(((room.phaseMsLeft ?? 0) - elapsed) / 1000))}</p>
                        {inDuel && me.hasBoost && !room.final &&
                            <button className="button yellow" onClick={() => send({ type: "useBoost" })}>Use your 5 second boost</button>}
                    </div>
                )}
                {running && (
                    <>
                        <div className="turn-line" aria-live="assertive">
                            <h1>{turn}</h1>
                            <p>{question ? question.prompt : "Your clock is still running"}</p>
                        </div>
                        <div className="screen">
                            {question
                                ? <Question question={question} isAlbum={duel.categoryId === "album-covers"} />
                                : <p className="clue">Next one in {Math.max(1, Math.ceil(lockedMs / 1000))}</p>}
                        </div>
                    </>
                )}
            </div>

            <div className="answer-area">
                {inDuel ? (
                    <form className={"answer" + (myTurn && question ? " open" : "")} onSubmit={(event) => { event.preventDefault(); submit(); }}>
                        <label className="visually-hidden" htmlFor="answer">Your answer</label>
                        <input key="answer" id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                            placeholder={placeholder}
                            onChange={(event) => { if (myTurn) setText(event.target.value); }} />
                        <button className="button yellow" disabled={!myTurn || !question}>Guess</button>
                        <button className="button quiet" type="button" disabled={!myTurn || !question}
                            onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Pass</button>
                    </form>
                ) : (
                    <div className="watching">
                        <p>{me.eliminated ? "You're out, watching this duel" : "You're watching this duel"}</p>
                        {me.eliminated && <button className="button" onClick={() => send({ type: "leaveRoom" })}>Leave game</button>}
                    </div>
                )}
                <p key={guess?.count} className={"feedback" + (feedback !== "" && guess ? " " + guess.result : "")} role="status">{feedback}</p>
                <div className="under">
                    {reveal && (
                        <div className="reveal">
                            {reveal.imageUrl && <img src={reveal.imageUrl} alt="" />}
                            <p>
                                <span>Last answer: <strong>{reveal.answer}</strong></span>
                                {reveal.credit && <small>Photo: {reveal.credit}</small>}
                            </p>
                        </div>
                    )}
                    <div className="small-actions">
                        {inDuel && <VoiceButton className="sound" />}
                        <SoundButton />
                    </div>
                </div>
                {inDuel && voice.problem !== "" && <p className="hint" role="status">{voice.problem}</p>}
            </div>
        </main>
    );
}
