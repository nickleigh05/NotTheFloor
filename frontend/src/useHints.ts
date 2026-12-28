// The first duel explains itself: one hint at a time, next to the thing it is about. Every hint is only shown until you know it.

import { useEffect, useRef, useState } from "react";
import { load, save } from "./saved.ts";

export type Hint = "box" | "send" | "right" | "pass" | null;

const stuckMs = 9000;           // nothing typed for this long: tell them they can pass

type Situation = {
    questionId: number | undefined;
    myTurn: boolean;
    canAnswer: boolean;
    isEmpty: boolean;           // nothing typed yet
    talking: boolean;           // answers with the microphone, so there is nothing to send
};

function alreadyKnown(): string[] {
    return (load("hints") ?? "").split(" ");
}

export function useHints({ questionId, myTurn, canAnswer, isEmpty, talking }: Situation): { hint: Hint; sent: () => void } {
    const [known, setKnown] = useState(alreadyKnown);
    const [stuck, setStuck] = useState(false);
    const knows = (hint: string) => known.includes(hint);

    let hint: Hint = null;
    if (canAnswer && !isEmpty && !knows("send")) hint = "send";
    if (canAnswer && isEmpty && !knows("send")) hint = "box";
    if (canAnswer && isEmpty && !knows("pass") && (stuck || knows("send"))) hint = "pass";
    if (!myTurn && knows("send") && !knows("right")) hint = "right";

    const shown = useRef<Hint>(null);
    // only after the screen is drawn: the cleanup below has to see the hint of the last question, not the new one
    useEffect(() => { shown.current = hint; });

    function learn(learned: string): void {
        setKnown((before) => {
            const after = before.includes(learned) ? before : before.concat(learned);
            save("hints", after.join(" ").trim());
            return after;
        });
    }

    // the next question, or the other one's turn: what was on the screen has been read
    useEffect(() => {
        setStuck(false);
        const timer = canAnswer ? setTimeout(() => setStuck(true), stuckMs) : undefined;
        return () => {
            clearTimeout(timer);
            if (shown.current === "pass" || shown.current === "right") learn(shown.current);
            if (shown.current === "box" && talking) learn("send");
        };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new question or a new turn starts over
    }, [questionId, myTurn]);

    return { hint: hint, sent: () => learn("send") };
}
