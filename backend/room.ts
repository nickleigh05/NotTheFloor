// One game, from lobby to winner. The server decides everything: clocks, answers, who owns what.
//
// The game is always in one phase. Each phase has a timer, so a player who walks away can never freeze it:
//
//   lobby -> randomizer -> challenge -> intro -> duel -> duelOver -> decision -> challenge ...   (continue)
//                                                                             -> randomizer ...  (return)
//   after a duel that earned a prize, see twists.ts:  duelOver -> prize -> (swapped ->) decision
//   when two players are left:  finalPick -> intro -> duel -> duelOver -> intro ... -> gameOver
//   1 against 1 (quickDuel.ts):  lobby -> intro -> duel -> gameOver

import { createDuel, getWinner, isLocked, otherSide, pass, switchTurn, tickDown, unlock, type Side } from "./gameLogic.ts";
import { checkGuesses, checkSpeech, saidPass, type GuessResult } from "./answers.ts";
import { botAnswer, nextBot, slowestAnswerMs, thinkingMs } from "./bots.ts";
import { isRude } from "./names.ts";
import { later } from "./problems.ts";
import { categories, otherAnswers, type Question } from "./questions.ts";
import { QuestionDeck } from "./questionDeck.ts";
import { finishQuickDuel, giveUp, startQuickDuel } from "./quickDuel.ts";
import { createFloor, getNeighbors, takeTerritory, type Floor } from "./floor.ts";
import { phaseMsLeft, viewRoom, type Duel, type Final, type Player } from "./roomState.ts";
import { pickRandom, shuffle } from "./shuffle.ts";
import { normalTiming, type Timing } from "./timing.ts";
import { countWin, hideGoldenSquare, pickBotSwap, swapCategories } from "./twists.ts";
import { duelSize, figureColors, type Phase, type ServerMessage, type SwapView } from "../shared/protocol.ts";

const boostMs = 5000;           // a time boost adds 5 seconds
const winsForFinal = 2;         // the final is best of three

export type RoomEvents = {
    send: (playerId: string, message: ServerMessage) => void;
    duelFinished: (winnerId: string, loserId: string) => void;
    gameFinished: (size: number, playerIds: string[], winnerId: string, winnerName: string, winnerIsBot: boolean) => void;
    questionShown: (playerIds: string[], questionKey: string) => void;
    getSeen: (playerIds: string[]) => Map<string, number>;
    getBotLevel: (playerId: string, easy: boolean) => number;
    changeBotLevel: (playerId: string, easy: boolean, change: number) => void;
};

function newPlayer(id: string, name: string, isBot: boolean, color: number): Player {
    return {
        id: id, name: name, color: color, isBot: isBot, botSkill: Math.random(), connected: true, hasLeft: false, categoryId: null,
        eliminated: false, hasDueled: false, streak: 0, hasBoost: false, duelsWon: 0, place: null,
        crowdPoints: 0, crowdQuestionId: 0, wantsRematch: false,
    };
}

export class Room {

    code: string;
    size: number;
    isPublic: boolean;
    waitsForPeople = false;     // public room somebody opened: no countdown while they are alone
    openedBy = "";              // the visitor who opened it, see limits.ts
    tvs: string[] = [];         // screens that only show this room, see tv.ts
    timing: Timing;
    events: RoomEvents;

    hostId = "";
    phase: Phase = "lobby";
    players: Player[] = [];
    floor: Floor | null = null;
    challengerId: string | null = null;
    duel: Duel | null = null;
    final: Final | null = null;
    goldenCategoryId: string | null = null;     // hidden, see twists.ts. null = found, or this game has none
    swap: SwapView | null = null;
    winnerId: string | null = null;

    phaseTimer: NodeJS.Timeout | undefined;
    phaseEndsMs: number | null = null;
    countdownFromMs: number | null = null;      // when the lobby of a public room began to count down
    duelTimer: NodeJS.Timeout | undefined;      // fires when the active clock hits zero
    unlockTimer: NodeJS.Timeout | undefined;    // fires 3 seconds after a pass
    botTimer: NodeJS.Timeout | undefined;

    constructor(code: string, size: number, isPublic: boolean, events: RoomEvents, timing: Timing = normalTiming) {
        this.code = code;
        this.size = size;
        this.isPublic = isPublic;
        this.events = events;
        this.timing = timing;
    }


    // ======================================= helpers =======================================

    getPlayer(id: string | null): Player | undefined {
        return this.players.find((player) => player.id === id);
    }

    alive(): Player[] {
        return this.players.filter((player) => !player.eliminated);
    }

    hasConnectedHumans(): boolean {
        return this.players.some((player) => !player.isBot && player.connected);
    }

    broadcast(message: ServerMessage): void {
        for (const player of this.players) {
            if (!player.isBot && player.connected) {
                this.events.send(player.id, message);
            }
        }
        for (const id of this.tvs) this.events.send(id, message);
    }

    sendState(): void {
        this.broadcast({ type: "state", room: viewRoom(this, performance.now()) });
    }

    // For somebody who asks again. Nothing changed, so the others don't need it
    sendStateTo(playerId: string): void {
        this.events.send(playerId, { type: "state", room: viewRoom(this, performance.now()) });
    }

    fail(playerId: string, message: string): void {
        this.events.send(playerId, { type: "error", message: message });
    }

    clearTimers(): void {
        clearTimeout(this.phaseTimer);
        clearTimeout(this.duelTimer);
        clearTimeout(this.unlockTimer);
        clearTimeout(this.botTimer);
    }

    // Enter a phase. After `ms` the server runs `next` by itself.
    setPhase(phase: Phase, ms: number | null, next: () => void): void {
        this.clearTimers();
        this.phase = phase;
        this.phaseEndsMs = ms === null ? null : performance.now() + ms;
        if (ms !== null) {
            this.phaseTimer = later(next, ms);
        }
        this.sendState();
    }

    // Bots and disconnected players should not make everybody wait
    waitFor(player: Player, ms: number): number {
        return player.isBot || !player.connected ? Math.min(ms, this.timing.absent) : ms;
    }


    // ======================================= lobby =======================================

    canJoin(): boolean {
        return this.phase === "lobby" && this.players.length < this.size;
    }

    // The color you asked for if nobody has it, otherwise any free one
    pickColor(wanted: number): number {
        const taken = this.players.map((player) => player.color);
        const free = figureColors.map((_, index) => index).filter((color) => !taken.includes(color));
        if (free.includes(wanted)) return wanted;
        const easyToTellApart = free.filter((color) => color < 10);
        const choices = easyToTellApart.length > 0 ? easyToTellApart : free;
        return pickRandom(choices);
    }

    addPlayer(id: string, name: string, isBot: boolean, wantedColor: number = -1): void {
        this.players.push(newPlayer(id, name, isBot, this.pickColor(wantedColor)));
        if (isBot) {
            return;
        }
        this.replaceLostHost(id);
        if (this.isPublic && this.size === duelSize && this.players.length === duelSize) {
            this.startGame();
        } else if (this.isPublic && this.players.length === this.size) {
            this.setCountdown(this.timing.publicLobby);
        } else if (this.isPublic && this.phaseEndsMs === null) {
            this.openLobby();
        } else if (this.isPublic && this.msLeft()! < this.timing.joinLobby) {
            this.setCountdown(this.timing.joinLobby);
        } else {
            this.sendState();
        }
    }

    // Public rooms start by themselves, private rooms wait for the host
    openLobby(): void {
        const waits = !this.isPublic || (this.waitsForPeople && this.players.length < 2);
        const wait = this.size === duelSize ? this.timing.rival : this.timing.publicLobby;
        this.countdownFromMs = waits ? null : performance.now();
        this.setPhase("lobby", waits ? null : wait, () => this.startGame());
    }

    // The most a public room can still count down, or people who join and leave could keep the others waiting forever
    longestCountdown(): number {
        const from = this.countdownFromMs ?? performance.now();
        return Math.max(0, from + this.timing.longestLobby - performance.now());
    }

    setCountdown(ms: number): void {
        this.countdownFromMs = this.countdownFromMs ?? performance.now();
        this.setPhase("lobby", Math.min(ms, this.longestCountdown()), () => this.startGame());
    }

    canAddTime(): boolean {
        if (this.phase !== "lobby" || !this.isPublic || this.size === duelSize || this.phaseEndsMs === null) return false;
        return this.longestCountdown() - this.msLeft()! > 1000;
    }

    addTime(playerId: string): void {
        if (this.hostId !== playerId) return this.fail(playerId, "Only the host can add time");
        if (!this.canAddTime()) return this.fail(playerId, "There is no more time to add");
        this.setCountdown(this.msLeft()! + this.timing.joinLobby);
    }

    // Nothing left to wait for in a public room: no free squares, and everybody picked
    everybodyIsReady(): boolean {
        return this.isPublic && this.players.length === this.size && this.players.every((player) => player.categoryId !== null);
    }

    chooseColor(playerId: string, color: number): void {
        const player = this.getPlayer(playerId)!;
        if (this.phase !== "lobby" || player.color === color) return;
        if (this.pickColor(color) !== color) return this.fail(playerId, "Someone already has that color");
        player.color = color;
        this.sendState();
    }

    chooseCategory(playerId: string, categoryId: string): void {
        if (this.phase !== "lobby") return this.fail(playerId, "The game already started");
        if (!categories.has(categoryId)) return this.fail(playerId, "Unknown category");
        const owner = this.players.find((player) => player.categoryId === categoryId);
        if (owner && owner.id !== playerId) return this.fail(playerId, "Someone already took that category");
        this.getPlayer(playerId)!.categoryId = categoryId;
        if (this.everybodyIsReady() && this.msLeft()! > this.timing.allReady) return this.setCountdown(this.timing.allReady);
        this.sendState();
    }

    startGame(): void {
        while (this.players.length < this.size) {
            const bot = nextBot();
            this.addPlayer(bot.id, bot.name, true);
        }

        const taken = this.players.map((player) => player.categoryId);
        const free = shuffle(Array.from(categories.keys()).filter((id) => !taken.includes(id)));
        for (const player of this.players) {
            if (player.categoryId === null) {
                player.categoryId = free.pop()!;
            }
        }

        if (this.size === duelSize) return startQuickDuel(this);
        this.goldenCategoryId = hideGoldenSquare(this.players, this.size);
        this.floor = createFloor(shuffle(this.players.map((player) => player.id)));
        this.runRandomizer();
    }

    playAgain(): void {
        this.players = this.players.filter((player) => !player.isBot && player.connected)
            .map((player) => newPlayer(player.id, player.name, false, player.color));
        this.clearGame();
        this.openLobby();
    }

    // 1 against 1: the same two again in new categories, and the score goes on
    rematch(): void {
        this.players = this.players.map((player) => {
            const again = newPlayer(player.id, player.name, player.isBot, player.color);
            again.duelsWon = player.duelsWon;
            return again;
        });
        this.clearGame();
        this.startGame();
    }

    clearGame(): void {
        this.floor = null;
        this.challengerId = null;
        this.duel = null;
        this.final = null;
        this.swap = null;
        this.winnerId = null;
    }


    // ======================================= choosing a duel =======================================

    // Picks someone who has not played yet. Once everyone has, anybody can be picked.
    runRandomizer(): void {
        const fresh = this.alive().filter((player) => !player.hasDueled);
        const pool = fresh.length > 0 ? fresh : this.alive();
        const picked = pickRandom(pool);
        this.challengerId = picked.id;
        this.duel = null;
        this.setPhase("randomizer", picked.isBot ? this.timing.randomizer / 2 : this.timing.randomizer, () => this.askForChallenge());
    }

    askForChallenge(): void {
        const challenger = this.getPlayer(this.challengerId)!;
        this.duel = null;
        this.setPhase("challenge", this.waitFor(challenger, this.timing.challenge), () => {
            this.startIntro(challenger.id, pickRandom(getNeighbors(this.floor!, challenger.id)));
        });
    }

    challenge(playerId: string, opponentId: string): void {
        if (this.phase !== "challenge" || playerId !== this.challengerId) return this.fail(playerId, "It is not your pick");
        if (!getNeighbors(this.floor!, playerId).includes(opponentId)) return this.fail(playerId, "You can only challenge a neighbor");
        this.startIntro(playerId, opponentId);
    }

    // Normal duels are always played in the category of the player who got challenged
    startIntro(challengerId: string, defenderId: string, categoryId: string = this.getPlayer(defenderId)!.categoryId!): void {
        const challenger = this.getPlayer(challengerId)!;
        const defender = this.getPlayer(defenderId)!;
        const easy = categories.get(categoryId)!.easy;
        const onlyBots = challenger.isBot && defender.isBot;
        const isGolden = !this.final && !onlyBots && categoryId === this.goldenCategoryId;
        const botLevel = this.events.getBotLevel(challenger.isBot ? defenderId : challengerId, easy);
        this.challengerId = challengerId;
        this.duel = {
            state: createDuel(this.timing.duelClock, this.timing.duelClock),
            ids: { A: challengerId, B: defenderId },
            boosted: { A: false, B: false },
            categoryId: categoryId,
            isGolden: isGolden,
            deck: new QuestionDeck(categoryId, this.events.getSeen([challengerId, defenderId])),
            question: null,
            slowestBotMs: slowestAnswerMs(this.timing.botThink, botLevel, easy),
            lastTickMs: 0,
            winnerId: null,
        };

        // nobody wants to watch two bots play for a minute, so that is decided on the spot
        if (onlyBots) {
            // the golden square is for people, so it moves on in secret
            if (categoryId === this.goldenCategoryId) this.goldenCategoryId = hideGoldenSquare(this.alive().filter((player) => player !== defender), this.size);
            const challengerWins = Math.random() * (challenger.botSkill + defender.botSkill) < challenger.botSkill;
            this.setPhase("intro", this.timing.absent, () => this.finishDuel(challengerWins ? "A" : "B"));
            return;
        }
        if (isGolden) this.goldenCategoryId = null;
        this.setPhase("intro", isGolden ? this.timing.intro + this.timing.twist / 2 : this.timing.intro, () => this.startDuel());
    }

    useBoost(playerId: string): void {
        const player = this.getPlayer(playerId)!;
        const duel = this.duel;
        if (this.phase !== "intro" || !duel) return this.fail(playerId, "Boosts are used right before a duel");
        if (this.final) return this.fail(playerId, "No boosts in the final");
        if (!player.hasBoost) return this.fail(playerId, "You have no time boost");
        if (duel.ids.A !== playerId && duel.ids.B !== playerId) return this.fail(playerId, "You are not in this duel");

        player.hasBoost = false;
        duel.boosted[duel.ids.A === playerId ? "A" : "B"] = true;
        const time = this.timing.duelClock;
        duel.state = createDuel(duel.boosted.A ? time + boostMs : time, duel.boosted.B ? time + boostMs : time);
        this.sendState();
    }


    // ======================================= the duel =======================================

    startDuel(): void {
        const duel = this.duel!;
        if (this.getPlayer(duel.ids.A)!.hasLeft) return this.finishDuel("B");
        if (this.getPlayer(duel.ids.B)!.hasLeft) return this.finishDuel("A");
        duel.lastTickMs = performance.now();
        duel.question = this.nextQuestion();
        this.setPhase("duel", null, () => {});
        this.scheduleDuelTimers();
    }

    // Everyone in the room sees the question, so it counts as seen for the people watching too
    nextQuestion(): Question {
        const question = this.duel!.deck.next();
        const people = this.players.filter((player) => !player.isBot && player.connected);
        this.events.questionShown(people.map((player) => player.id), question.key);
        return question;
    }

    // Takes the time since the last call off the active player's clock. Returns true if that ended the duel.
    advanceClock(): boolean {
        const duel = this.duel!;
        const now = performance.now();
        duel.state = tickDown(duel.state, now - duel.lastTickMs);
        duel.lastTickMs = now;
        const winner = getWinner(duel.state);
        if (winner === null) {
            return false;
        }
        if (duel.question) {
            this.reveal(duel.question, "timeout");
        }
        this.finishDuel(winner);
        return true;
    }

    // Call after every change of turn or question
    scheduleDuelTimers(): void {
        const duel = this.duel!;
        clearTimeout(this.duelTimer);
        clearTimeout(this.botTimer);
        const msLeft = duel.state.remainingMs[duel.state.activeSide];
        this.duelTimer = later(() => {
            if (!this.advanceClock()) this.scheduleDuelTimers();    // the timer fired a hair early
        }, Math.ceil(msLeft));

        const active = this.getPlayer(duel.ids[duel.state.activeSide])!;
        if (active.isBot && duel.question) {
            this.botTimer = later(() => this.botMove(active), thinkingMs(duel.slowestBotMs, active.botSkill));
        }
    }

    botMove(bot: Player): void {
        const duel = this.duel!;
        const question = duel.question!;
        const answer = botAnswer(question, duel.deck.questions, categories.get(duel.categoryId)!.easy);
        if (answer === null) return this.pass(bot.id);
        this.guess(bot.id, [answer]);
        // wrong, so it is still the same question and the bot has to think again
        if (this.isActive(bot.id) && duel.question === question) this.scheduleDuelTimers();
    }

    reveal(question: Question, reason: "correct" | "pass" | "timeout"): void {
        this.broadcast({ type: "answer", answer: question.answers[0], reason: reason, credit: question.credit });
    }

    isActive(playerId: string): boolean {
        return this.phase === "duel" && this.duel!.ids[this.duel!.state.activeSide] === playerId;
    }

    isInAudience(playerId: string): boolean {
        return this.phase === "duel" && this.duel!.ids.A !== playerId && this.duel!.ids.B !== playerId;
    }

    // What this player may answer right now: on your turn at the podium, or along with the others from the audience.
    // A guess that arrives just after the turn changed is normal, so then it is quietly null
    questionFor(playerId: string): Question | null {
        const inAudience = this.isInAudience(playerId);
        if (!inAudience && !this.isActive(playerId)) return null;
        if (this.advanceClock()) return null;
        const duel = this.duel!;
        if (!duel.question || isLocked(duel.state, performance.now())) return null;
        const hadItRight = inAudience && this.getPlayer(playerId)!.crowdQuestionId === duel.question.id;
        return hadItRight ? null : duel.question;
    }

    guess(playerId: string, guesses: string[]): void {
        const question = this.questionFor(playerId);
        if (!question) return;
        const result = checkGuesses(guesses, question.answers, otherAnswers(this.duel!.categoryId, question));
        this.finishGuess(playerId, guesses[0], result);
    }

    // The browser sends what it hears while the player is still talking. A right answer counts at once,
    // a wrong one only when they pause, otherwise every half sentence would be a wrong guess.
    speak(playerId: string, questionId: number, heard: string[], isFinal: boolean): void {
        // half sentences only matter when a clock is running, for a whole audience they are too much work
        if (!isFinal && this.isInAudience(playerId)) return;
        const question = this.questionFor(playerId);
        if (!question || question.id !== questionId) return;

        const speech = checkSpeech(heard, question.answers, otherAnswers(this.duel!.categoryId, question));
        if (speech.result === "correct") return this.finishGuess(playerId, speech.text, "correct");
        if (!isFinal) return;
        if (saidPass(heard)) return this.pass(playerId);
        this.finishGuess(playerId, speech.text, speech.result);
    }

    // Only you hear if you were right, so nobody at the podium gets help
    playAlong(playerId: string, text: string, result: GuessResult): void {
        const player = this.getPlayer(playerId)!;
        const questionId = this.duel!.question!.id;
        if (result === "correct") {
            player.crowdPoints++;
            player.crowdQuestionId = questionId;
        }
        this.events.send(playerId, { type: "playedAlong", questionId: questionId, text: text, result: result, points: player.crowdPoints });
    }

    finishGuess(playerId: string, text: string, result: GuessResult): void {
        if (this.isInAudience(playerId)) return this.playAlong(playerId, text, result);
        // everybody in the room reads this. A right or close answer is never hidden, some answers only look rude
        const shown = result === "wrong" && isRude(text) ? "****" : text;
        this.broadcast({ type: "guessed", playerId: playerId, text: shown, result: result });
        if (result !== "correct") return;

        const duel = this.duel!;
        this.reveal(duel.question!, "correct");
        duel.state = switchTurn(duel.state);
        duel.question = this.nextQuestion();
        this.scheduleDuelTimers();
        this.sendState();
    }

    pass(playerId: string): void {
        if (!this.isActive(playerId) || this.advanceClock()) return;
        const duel = this.duel!;
        if (!duel.question) return;     // already passing

        this.reveal(duel.question, "pass");
        duel.question = null;
        duel.state = pass(duel.state, performance.now());
        this.scheduleDuelTimers();
        this.unlockTimer = later(() => {
            if (this.advanceClock()) return;
            duel.state = unlock(duel.state);
            duel.question = this.nextQuestion();
            this.scheduleDuelTimers();
            this.sendState();
        }, duel.state.lockedUntilMs - performance.now());
        this.sendState();
    }


    // ======================================= after the duel =======================================

    finishDuel(side: Side): void {
        const duel = this.duel!;
        const winner = this.getPlayer(duel.ids[side])!;
        const loser = this.getPlayer(duel.ids[otherSide(side)])!;
        duel.winnerId = winner.id;
        duel.question = null;
        winner.duelsWon++;
        this.events.duelFinished(winner.id, loser.id);
        // walking away doesn't count, or the bots would get easier for nothing
        const easy = categories.get(duel.categoryId)!.easy;
        if (loser.isBot && !winner.isBot && winner.connected) this.events.changeBotLevel(winner.id, easy, 1);
        if (winner.isBot && !loser.isBot && loser.connected) this.events.changeBotLevel(loser.id, easy, -1);

        if (this.size === duelSize) return finishQuickDuel(this, winner, loser);
        if (this.final) {
            this.finishFinalRound(winner, loser);
            return;
        }

        // The category just played is gone. The winner ends up with the one that was not played,
        // which is always the challenger's.
        winner.categoryId = this.getPlayer(duel.ids.A)!.categoryId;
        loser.categoryId = null;
        loser.place = this.alive().length;      // counted before they leave: last of 9 is place 9
        loser.eliminated = true;
        winner.hasDueled = true;
        this.floor = takeTerritory(this.floor!, winner.id, loser.id);
        this.challengerId = winner.id;

        const threeInARow = countWin(winner);
        const onlyBots = winner.isBot && loser.isBot;
        this.setPhase("duelOver", onlyBots ? this.timing.duelOver / 2 : this.timing.duelOver, () => {
            if (this.alive().length === 2) {
                this.startFinal(winner);        // extra seconds are not allowed there, so no prize either
            } else if (threeInARow || duel.isGolden) {
                this.askForPrize(winner);
            } else {
                this.askToContinue(winner);
            }
        });
    }

    askForPrize(winner: Player): void {
        this.setPhase("prize", this.waitFor(winner, this.timing.challenge), () => {
            this.givePrize(winner, winner.isBot ? pickBotSwap(this.alive().filter((player) => player !== winner)) : null);
        });
    }

    choosePrize(playerId: string, swapWith: string | null): void {
        if (this.phase !== "prize" || playerId !== this.challengerId) return this.fail(playerId, "It is not your prize");
        const rival = this.alive().find((player) => player.id === swapWith && player.id !== playerId);
        if (swapWith !== null && !rival) return this.fail(playerId, "You can only swap with somebody on the floor");
        this.givePrize(this.getPlayer(playerId)!, swapWith);
    }

    givePrize(winner: Player, swapWith: string | null): void {
        if (swapWith === null) {
            winner.hasBoost = true;     // you can only hold one
            return this.askToContinue(winner);
        }
        swapCategories(winner, this.getPlayer(swapWith)!);
        this.swap = { byId: winner.id, withId: swapWith };
        this.setPhase("swapped", this.timing.twist, () => this.askToContinue(winner));
    }

    askToContinue(winner: Player): void {
        this.setPhase("decision", this.waitFor(winner, this.timing.decision), () => {
            const botContinues = winner.isBot && Math.random() < 0.4;
            this.applyDecision(winner, botContinues);
        });
    }

    decide(playerId: string, choice: "continue" | "return"): void {
        if (this.phase !== "decision" || playerId !== this.challengerId) return this.fail(playerId, "It is not your decision");
        this.applyDecision(this.getPlayer(playerId)!, choice === "continue");
    }

    applyDecision(winner: Player, continues: boolean): void {
        if (continues) {
            this.askForChallenge();
        } else {
            winner.streak = 0;
            this.runRandomizer();
        }
    }


    // ======================================= the final: best of three =======================================

    startFinal(chooser: Player): void {
        const wins: Record<string, number> = {};
        const unplayed: string[] = [];
        for (const player of this.alive()) {
            wins[player.id] = 0;
            unplayed.push(player.categoryId!);
        }
        this.final = { round: 1, wins: wins, unplayed: unplayed };
        this.duel = null;
        this.challengerId = chooser.id;
        this.setPhase("finalPick", this.waitFor(chooser, this.timing.challenge), () => this.startFinalRound(unplayed[0]));
    }

    chooseFinalCategory(playerId: string, categoryId: string): void {
        if (this.phase !== "finalPick" || playerId !== this.challengerId) return this.fail(playerId, "It is not your pick");
        if (!this.final!.unplayed.includes(categoryId)) return this.fail(playerId, "Pick one of the two final categories");
        this.startFinalRound(categoryId);
    }

    startFinalRound(categoryId: string): void {
        this.final!.unplayed = this.final!.unplayed.filter((id) => id !== categoryId);
        const opponent = this.alive().find((player) => player.id !== this.challengerId)!;
        this.startIntro(this.challengerId!, opponent.id, categoryId);
    }

    finishFinalRound(winner: Player, loser: Player): void {
        const final = this.final!;
        final.wins[winner.id]++;
        this.challengerId = winner.id;      // the round winner goes first in the next round

        if (final.wins[winner.id] === winsForFinal) {
            winner.place = 1;
            loser.place = 2;
            loser.eliminated = true;
            this.floor = takeTerritory(this.floor!, winner.id, loser.id);
        }

        this.setPhase("duelOver", this.timing.duelOver, () => {
            if (final.wins[winner.id] === winsForFinal) {
                this.finishGame(winner);
                return;
            }
            final.round++;
            if (final.round === 2) {
                this.startFinalRound(final.unplayed[0]);
                return;
            }
            // round 3: mystery category that nobody owns, random player goes first
            this.challengerId = Math.random() < 0.5 ? winner.id : loser.id;
            const owned = this.players.map((player) => player.categoryId);
            this.startFinalRound(pickRandom(Array.from(categories.keys()).filter((id) => !owned.includes(id))));
        });
    }

    finishGame(winner: Player): void {
        this.winnerId = winner.id;
        const humans = this.players.filter((player) => !player.isBot).map((player) => player.id);
        this.events.gameFinished(this.size, humans, winner.id, winner.name, winner.isBot);
        this.setPhase("gameOver", null, () => {});
    }


    // ======================================= coming and going =======================================

    setConnected(playerId: string, connected: boolean): void {
        this.getPlayer(playerId)!.connected = connected;
        if (!connected) {
            this.passHostOn(playerId);
        } else {
            this.replaceLostHost(playerId);
        }
        this.sendState();
    }

    // In the lobby you are removed. Mid-game your squares stay on the floor, but you lose every duel at once.
    leave(playerId: string): void {
        if (this.phase === "lobby") {
            this.players = this.players.filter((player) => player.id !== playerId);
            if (this.waitsForPeople && this.players.length === 1) {
                this.passHostOn(playerId);
                return this.openLobby();        // alone again, so stop the countdown
            }
        } else {
            const player = this.getPlayer(playerId)!;
            player.connected = false;
            player.hasLeft = true;
            giveUp(this, playerId);
        }
        this.passHostOn(playerId);
        this.sendState();
    }

    // The first one in, or the host went away while nobody else was there to take over
    replaceLostHost(playerId: string): void {
        const host = this.getPlayer(this.hostId);
        if (!host || !host.connected) this.hostId = playerId;
    }

    passHostOn(playerId: string): void {
        if (this.hostId !== playerId) return;
        const next = this.players.find((player) => !player.isBot && player.connected && player.id !== playerId);
        if (next) {
            this.hostId = next.id;
        }
    }

    // Time until the phase ends by itself, null = no limit
    msLeft(): number | null {
        return phaseMsLeft(this, performance.now());
    }
}
