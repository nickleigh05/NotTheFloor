// Connects the microphone to a duel: sends what you say, and lets you hold a key to talk.

import { useEffect, useRef, type RefObject } from "react";
import { send } from "./connection.ts";
import { forgetHeard, holdToTalk, letGo, startFresh, startListening, stopListening } from "./voice.ts";

// The microphone stays on for the whole duel, but only your own turn is sent.
// answeringId = the question you have to answer now, null when it is not your turn
export function useSpokenAnswers(listen: boolean, answeringId: number | null, questionId: number | undefined, myTurn: boolean): void {
    const answering = useRef(answeringId);
    answering.current = answeringId;

    useEffect(() => {
        if (!listen) return;
        startListening((heard, isFinal) => {
            if (answering.current !== null) send({ type: "speech", questionId: answering.current, heard: heard, isFinal: isFinal });
        });
        return stopListening;
    }, [listen]);

    useEffect(() => {
        if (answering.current === null) startFresh();
        else forgetHeard();
    }, [questionId, myTurn]);
}

// Hold the space bar to talk, while the answer box is empty
export function useSpaceToTalk(canTalk: boolean, input: RefObject<HTMLInputElement | null>): void {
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
    }, [canTalk, input]);
}
