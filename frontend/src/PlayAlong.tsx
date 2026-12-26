// For everybody who is not at the podium: answer the same questions, for points.

import { useEffect, useRef, useState } from "react";
import { send, type Game } from "./connection.ts";
import { playSound } from "./sound.ts";
import { useSpokenAnswers } from "./useSpokenAnswers.ts";
import { useVoice } from "./voice.ts";
import { findPlayer } from "./helpers.ts";
import type { QuestionView, RoomView } from "../../shared/protocol.ts";

export function PlayAlong({ game, room, question }: { game: Game; room: RoomView; question: QuestionView | null }) {
    const voice = useVoice();
    const [text, setText] = useState("");
    const input = useRef<HTMLInputElement>(null);

    const last = game.along && game.along.questionId === question?.id ? game.along : null;      // what you said about this question
    const gotIt = last?.result === "correct";
    const canAnswer = question !== null && !gotIt;
    const points = Math.max(game.along?.points ?? 0, findPlayer(room, game.playerId)!.crowdPoints);

    useSpokenAnswers(voice.on, canAnswer ? question.id : null, question?.id, true);
    useEffect(() => { setText(""); }, [question?.id]);
    useEffect(() => {
        if (game.along) playSound(game.along.result === "correct" ? "correct" : "wrong");
    }, [game.along]);

    // on a phone the cursor opens the keyboard, and somebody who only wants to watch doesn't need that
    useEffect(() => {
        if (canAnswer && !window.matchMedia("(pointer: coarse)").matches) input.current?.focus();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new question moves the cursor
    }, [question?.id]);

    let placeholder = "Play along";
    if (canAnswer && voice.on && voice.listening) placeholder = voice.heard !== "" ? voice.heard : "Play along, say it";
    if (last && !gotIt) placeholder = (last.result === "close" ? "So close, not \"" : "Not \"") + last.text + "\"";
    if (!question) placeholder = room.phase === "duel" ? "Next one is coming" : "Get ready to play along";

    function submit(): void {
        if (!canAnswer || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        setText("");
    }

    return (
        <form className={"answer along" + (canAnswer ? " ready" : "") + (gotIt ? " got-it" : "")} onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <label className="visually-hidden" htmlFor="answer">Your answer from the audience</label>
            {gotIt
                ? <p role="status">Right! It's {last.text}. One point for you</p>
                : <input id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                    placeholder={placeholder} onChange={(event) => { if (canAnswer) setText(event.target.value); }} />}
            {/* preventDefault keeps the keyboard of a phone open */}
            {!gotIt && <button className="button" disabled={!canAnswer} onMouseDown={(event) => event.preventDefault()}>Send</button>}
            <p className="crowd-points"><b>{points}</b> {points === 1 ? "point" : "points"}</p>
        </form>
    );
}
