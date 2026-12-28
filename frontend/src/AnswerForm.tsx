// The box to answer in, for a duel and for the Daily Floor: type it, or say it.

import { useEffect, useRef, useState } from "react";
import { send } from "./connection.ts";
import { MicIcon } from "./ToolButtons.tsx";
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
    if (canTalk) boxText = "Or type it";

    // the big line for whoever answers by talking: what they say, or whether they can talk already
    const isLive = canTalk && voice.listening;
    let talkText = placeholder;
    let talkDetail = myTurn ? "" : "You can talk when it's your turn";
    if (canTalk) {
        talkText = "Microphone is starting";
        talkDetail = "";
    }
    if (isLive) {
        talkText = voice.heard !== "" ? voice.heard : "Listening, say your answer";
        talkDetail = voice.holding ? "Let go when you're done" : "Noisy room? Hold this while you talk";
    }

    let hintText = "";
    if (hint === "box") hintText = voice.on ? "Just say your answer. You don't have to press anything" : isTouch ? "Tap this box and type your answer" : "Type your answer here";
    if (hint === "send") hintText = "Now send your answer";
    if (hint === "right") hintText = rightText;
    if (hint === "pass") hintText = passText;

    let formClass = "answer" + (canAnswer ? " open" : "") + (voice.on ? " talking" : "");
    if (needsTap || (hint === "box" && !voice.on)) formClass += " tap-me";

    return (
        <form className={formClass} onSubmit={(event) => { event.preventDefault(); submit(); }}>
            {hintText !== "" && <p key={hint} className={"hint-line for-" + hint} role="status">{hintText}</p>}
            {/* the microphone is always open on your turn. Holding this is only an extra, and then you decide when you are done */}
            {voice.on && <button className={"talk" + (isLive ? " live" : "") + (voice.holding ? " held" : "")} type="button" disabled={!canTalk} title="You can also hold the space bar"
                onMouseDown={(event) => event.preventDefault()}
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); holdToTalk(); }}
                onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(event) => event.preventDefault()}>
                <MicIcon />
                <span><strong>{talkText}</strong>{talkDetail !== "" && <small>{talkDetail}</small>}</span>
            </button>}
            <label className="visually-hidden" htmlFor="answer">Your answer</label>
            <input id="answer" ref={input} value={text} maxLength={80} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
                placeholder={boxText} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                onChange={(event) => { if (myTurn) setText(event.target.value); }} />
            {/* preventDefault keeps the keyboard of a phone open */}
            <button className={"button yellow" + (hint === "send" ? " pointed" : "")} disabled={!canAnswer} onMouseDown={(event) => event.preventDefault()}>Send</button>
            <button className={"button" + (hint === "pass" ? " pointed" : "")} type="button" disabled={!canAnswer}
                onMouseDown={(event) => event.preventDefault()} onClick={() => send({ type: "pass" })}>Pass</button>
        </form>
    );
}
