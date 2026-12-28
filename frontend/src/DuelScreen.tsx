// Two people at the podium: whose turn it is, both clocks and the box to answer in. The question is on the giant screen.

import { useEffect } from "react";
import { AnswerForm } from "./AnswerForm.tsx";
import { send, type Game } from "./connection.ts";
import { answerPlaceholder, duelFeedback, duelTitle, isDuelist } from "./duelTexts.ts";
import { LookAtTv } from "./LookAtTv.tsx";
import { PlayAlong } from "./PlayAlong.tsx";
import { Question } from "./Question.tsx";
import { SoundButton } from "./SoundButton.tsx";
import { playSound } from "./sound.ts";
import { StickFigure } from "./StickFigure.tsx";
import { TopBar } from "./TopBar.tsx";
import { useFlash } from "./useFlash.ts";
import { VoiceButton } from "./VoiceButton.tsx";
import { useVoice } from "./voice.ts";
import { YourTurn } from "./YourTurn.tsx";
import { categoryName, findPlayer, formatClock, useElapsed } from "./helpers.ts";
import type { DuelistView, DuelView, RoomView } from "../../shared/protocol.ts";

const hurryMs = 10000;          // the last ten seconds of a clock

type SideProps = { game: Game; room: RoomView; duelist: DuelistView; place: "left" | "right"; isActive: boolean; msLeft: number };

// One player's part of the graphic: name plate and clock
export function Side({ game, room, duelist, place, isActive, msLeft }: SideProps) {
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

// controller = this is a phone and the studio is on a TV, so it only shows the question when you have to answer
type Props = { game: Game; room: RoomView; duel: DuelView; flat: boolean; controller: boolean };

export function DuelScreen({ game, room, duel, flat, controller }: Props) {
    const elapsed = useElapsed(game.receivedAt);
    const voice = useVoice();
    const flash = useFlash(game);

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

    const { title, detail } = duelTitle({ game: game, room: room, duel: duel, flash: flash, elapsed: elapsed }, hurry);
    const feedback = duelFeedback(game, room, duel);
    const rivalName = findPlayer(room, iGoFirst ? defender.playerId : challenger.playerId)!.name;

    let screenClass = "hud duel" + (controller ? " controller" : "");
    if (!running && duel.isGolden) screenClass += " golden";
    else if (myTurn || (!running && iGoFirst)) screenClass += " mine";
    if (hurry) screenClass += " hurry";
    if (flash === "correct" && running && !myTurn) screenClass += " right-guess";
    if ((flash === "wrong" || flash === "close") && canAnswer) screenClass += " wrong-guess";

    return (
        <main className={screenClass}>
            <div className="top">
                <TopBar label="Category" text={categoryName(game, duel.categoryId)}
                    question={inDuel ? rivalName + " wins this duel then." : me.eliminated ? undefined : "You lose your squares."} />
                <header className="turn">
                    <div className="turn-text" aria-live="assertive">
                        <h1>{title}</h1>
                        <p>{detail}</p>
                    </div>
                    {!running && inDuel && me.hasBoost && !room.final &&
                        <div className="actions"><button className="button dark" onClick={() => send({ type: "useBoost" })}>Use your 5 second boost</button></div>}
                </header>
            </div>

            <div className="view">
                {myTurn && <YourTurn text="Your turn!" />}
                {controller && !myTurn && <LookAtTv />}
                {(controller ? myTurn : flat) && question && <Question question={question} />}
                {question?.clue && <p className="visually-hidden">{question.clue.replace("____", "blank")}</p>}
            </div>

            <div className="versus">
                <Side game={game} room={room} duelist={challenger} place="left" isActive={isActive(challenger)} msLeft={msLeft(challenger)} />
                <Side game={game} room={room} duelist={defender} place="right" isActive={isActive(defender)} msLeft={msLeft(defender)} />
                {inDuel ? (
                    <AnswerForm questionId={question?.id} myTurn={myTurn} placeholder={answerPlaceholder(game, room, duel)}
                        rightText={"Correct! Now " + rivalName + " has to answer"} passText="Don't know it? Pass. It costs 3 seconds" />
                ) : <PlayAlong game={game} room={room} question={running ? question : null} />}
            </div>

            <footer className="under">
                <p key={guess?.count} className={"feedback" + (feedback !== "" && guess ? " " + guess.result : "")} role="status">
                    {feedback}
                    {feedback === "" && reveal && <>Last answer: <strong>{reveal.answer}</strong>{reveal.credit && <small> Photo: {reveal.credit}</small>}</>}
                </p>
                <div className="small-actions">
                    <VoiceButton className="link" />
                    <SoundButton />
                </div>
                {voice.problem !== "" && <p className="hint" role="status">{voice.problem}</p>}
            </footer>
        </main>
    );
}
