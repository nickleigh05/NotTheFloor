// The box to answer in, for a duel and for the Daily Floor: type it, or say it.

import { useEffect, useRef, useState } from "react";
import { send } from "./connection.ts";
import { useSpaceToTalk, useSpokenAnswers } from "./useSpokenAnswers.ts";
import { holdToTalk, letGo, useVoice } from "./voice.ts";

type Props = {
    questionId: number | undefined;     // the question on the screen
    myTurn: boolean;
    placeholder: string;                // what the empty box says while you can't talk
};

export function AnswerForm({ questionId, myTurn, placeholder }: Props) {
    const voice = useVoice();
    const [text, setText] = useState("");
    const input = useRef<HTMLInputElement>(null);
    const canAnswer = myTurn && questionId !== undefined;
    const canTalk = voice.on && canAnswer;
    useSpokenAnswers(voice.on, canAnswer ? questionId : null, questionId, myTurn);
    useSpaceToTalk(canTalk, input);

    // a new question means a fresh box, and your turn means the cursor is already in it
    useEffect(() => { setText(""); }, [questionId, myTurn]);
    useEffect(() => {
        // on a phone the cursor opens the keyboard, which only gets in the way when you talk
        const talkingOnPhone = voice.on && window.matchMedia("(pointer: coarse)").matches;
        if (!talkingOnPhone) input.current?.focus();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- turning the microphone on should not move the cursor
    }, [questionId, myTurn]);

    function submit(): void {
        if (!canAnswer || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        setText("");
    }

    let hint = placeholder;
    if (canTalk) hint = !voice.listening ? "Microphone is starting" : voice.heard !== "" ? voice.heard : voice.holding ? "Listening" : "Say it or type it";

    return (
        <form className={"answer" + (canAnswer ? " open" : "") + (voice.on ? " talking" : "")} onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <label className="visually-hidden" htmlFor="answer">Your answer</label>
            <input id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                placeholder={hint}
                onChange={(event) => { if (myTurn) setText(event.target.value); }} />
            {voice.on && <button className={"button talk" + (voice.holding ? " held" : "")} type="button" disabled={!canTalk} title="Or hold the space bar"
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); holdToTalk(); }}
                onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(event) => event.preventDefault()}>{voice.holding ? "Let go to answer" : "Hold to talk"}</button>}
            {/* preventDefault keeps the keyboard of a phone open */}
            <button className="button yellow" disabled={!canAnswer} onMouseDown={(event) => event.preventDefault()}>Send</button>
            <button className="button" type="button" disabled={!canAnswer}
                onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Pass</button>
        </form>
    );
}
