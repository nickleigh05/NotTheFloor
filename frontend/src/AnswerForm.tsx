// The box to answer in, for a duel and for the Daily Floor: type it, or say it.

import { useEffect, useRef, useState } from "react";
import { send } from "./connection.ts";
import { useHints } from "./useHints.ts";
import { useSpaceToTalk, useSpokenAnswers } from "./useSpokenAnswers.ts";
import { holdToTalk, letGo, useVoice } from "./voice.ts";

type Props = {
    questionId: number | undefined;     // the question on the screen
    myTurn: boolean;
    placeholder: string;                // what the empty box says while you can't talk
    rightText: string;                  // explains what happens after your first right answer
    passText: string;                   // and what passing costs
};

const isTouch = window.matchMedia("(pointer: coarse)").matches;

export function AnswerForm({ questionId, myTurn, placeholder, rightText, passText }: Props) {
    const voice = useVoice();
    const [text, setText] = useState("");
    const [focused, setFocused] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const canAnswer = myTurn && questionId !== undefined;
    const canTalk = voice.on && canAnswer;
    useSpokenAnswers(voice.on, canAnswer ? questionId : null, questionId, myTurn);
    useSpaceToTalk(canTalk, input);
    const { hint, sent } = useHints({ questionId: questionId, myTurn: myTurn, canAnswer: canAnswer, isEmpty: text === "", talking: voice.on });

    // a new question means a fresh box, and your turn means the cursor is already in it
    useEffect(() => { setText(""); }, [questionId, myTurn]);
    useEffect(() => {
        // a phone only opens its keyboard after a real tap, so there the box asks for one. After that it stays open the whole duel
        if (!isTouch) input.current?.focus();
    }, [questionId, myTurn]);

    function submit(): void {
        if (!canAnswer || text.trim() === "") return;
        send({ type: "guess", guesses: [text.trim()] });
        sent();
        setText("");
    }

    const needsTap = isTouch && !focused && !voice.on;
    let boxText = placeholder;
    if (needsTap) boxText = canAnswer ? "Tap to answer" : "Tap here to get ready";
    if (canTalk) boxText = !voice.listening ? "Microphone is starting" : voice.heard !== "" ? voice.heard : voice.holding ? "Listening" : "Say it or type it";

    let hintText = "";
    if (hint === "box") hintText = voice.on ? "Say your answer out loud, or type it here" : isTouch ? "Tap this box and type your answer" : "Type your answer here";
    if (hint === "send") hintText = "Now send your answer";
    if (hint === "right") hintText = rightText;
    if (hint === "pass") hintText = passText;

    let formClass = "answer" + (canAnswer ? " open" : "") + (voice.on ? " talking" : "");
    if (needsTap || hint === "box") formClass += " tap-me";

    return (
        <form className={formClass} onSubmit={(event) => { event.preventDefault(); submit(); }}>
            {hintText !== "" && <p key={hint} className={"hint-line for-" + hint} role="status">{hintText}</p>}
            <label className="visually-hidden" htmlFor="answer">Your answer</label>
            <input id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                placeholder={boxText} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                onChange={(event) => { if (myTurn) setText(event.target.value); }} />
            {voice.on && <button className={"button talk" + (voice.holding ? " held" : "")} type="button" disabled={!canTalk} title="Or hold the space bar"
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); holdToTalk(); }}
                onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(event) => event.preventDefault()}>{voice.holding ? "Let go to answer" : "Hold to talk"}</button>}
            {/* preventDefault keeps the keyboard of a phone open */}
            <button className={"button yellow" + (hint === "send" ? " pointed" : "")} disabled={!canAnswer} onMouseDown={(event) => event.preventDefault()}>Send</button>
            <button className={"button" + (hint === "pass" ? " pointed" : "")} type="button" disabled={!canAnswer}
                onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Pass</button>
        </form>
    );
}
