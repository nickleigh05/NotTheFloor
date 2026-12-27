// The question as a normal web page part, only for browsers that can't draw the 3D studio. Otherwise it is on the giant screen.

import { emojiFont } from "./emoji.ts";
import type { QuestionView } from "../../shared/protocol.ts";

// Text with ____ in it gets a real blank to look at
function Clue({ text }: { text: string }) {
    const parts = text.split("____");
    if (parts.length === 1) return <>{text}</>;
    return <>{parts[0]}<span className="blank" />{parts[1]}</>;
}

export function Question({ question }: { question: QuestionView }) {
    const clue = question.clue ?? "";
    let content = <p className="clue"><Clue text={clue} /></p>;
    if (question.kind === "emoji") content = <p className="clue emoji" style={{ fontFamily: emojiFont(clue) }}>{clue}</p>;
    if (question.imageUrl) {
        content = <img key={question.id} className={question.kind === "closeup" ? "photo closeup" : "photo"} src={question.imageUrl} alt={question.prompt} />;
    }
    return <div className="flat-screen">{content}</div>;
}
