// One game, from lobby to winner. The server decides everything: clocks, answers, who owns what.
//
// The game is always in one phase. Each phase has a timer, so a player who walks away can never freeze it:
//
//   lobby -> randomizer -> challenge -> intro -> duel -> duelOver -> decision -> challenge ...   (continue)
//                                                                             -> randomizer ...  (return)
//   when two players are left:  finalPick -> intro -> duel -> duelOver -> intro ... -> gameOver

import {
    clock, createDuel, getWinner, isLocked, pass, submitAnswer, tickDown,
    type DuelState, type whichPlayer,
} from "./gameLogic.ts";
import { checkGuesses, checkSpeech, saidPass, type GuessResult } from "./answers.ts";
import { categories, otherAnswers, QuestionDeck, shuffle, type Question } from "./questions.ts";
import { countSquares, createFloor, getNeighbors, takeTerritory, type Floor } from "./floor.ts";
import { figureColors, type DuelView, type Phase, type RoomView, type ServerMessage } from "../shared/protocol.ts";

const botMissChance = 0.4;      // how often a bot doesn't know the answer. Then it passes or says something wrong
const easyBotMissChance = 0.1;  // the same for the super easy categories, where everybody knows nearly everything
const easyBotSpeed = 0.65;      // bots need less time there too. Together this is about 50/50 against an average player
const botLevelStep = 1.25;      // one level up = bots think 1.25 times faster
const boostMs = 5000;           // a time boost adds 5 seconds
const winsForBoost = 3;         // three duels in a row without returning to the floor

export type Timing = {
    duelClock: number;
    publicLobby: number;
    randomizer: number;
    challenge: number;
    intro: number;
    duelOver: number;
    decision: number;
    absent: number;             // how long to wait for bots and disconnected players
    botThink: number;           // slowest bot answer at level 0, see bot_levels in schema.sql
};

export const normalTiming: Timing = {
    duelClock: clock,
    publicLobby: 45000,
    randomizer: 4000,
    challenge: 25000,
    intro: 6500,                // time to walk up to the podium
    duelOver: 6500,
    decision: 15000,
    absent: 1200,
    botThink: 12000,            // easy at first, the bots get faster when you win
};

type Player = {
    id: string;
    name: string;
    color: number;
    isBot: boolean;
    botSkill: number;           // 0 = slow, 1 = fast
    connected: boolean;
    categoryId: string | null;
    eliminated: boolean;
    hasDueled: boolean;
    streak: number;
    hasBoost: boolean;
    duelsWon: number;
    place: number | null;
};

type Duel = {
    state: DuelState;           // side A is the challenger, side B the defender
    ids: Record<whichPlayer, string>;
    boosted: Record<whichPlayer, boolean>;
    categoryId: string;
    deck: QuestionDeck;
    question: Question | null;
    botThink: number;           // slowest answer of a bot in this duel
    lastTickMs: number;
    winnerId: string | null;
};

type Final = {
    round: number;
    wins: Record<string, number>;
    unplayed: string[];         // the finalists' two categories, removed once played
};

export type RoomEvents = {
    send: (playerId: string, message: ServerMessage) => void;
    duelFinished: (winnerId: string, loserId: string) => void;
    gameFinished: (size: number, playerIds: string[], winnerId: string, winnerName: string, winnerIsBot: boolean) => void;
    questionShown: (playerIds: string[], questionKey: string) => void;
    getSeen: (playerIds: string[]) => Map<string, number>;
    getBotLevel: (playerId: string, easy: boolean) => number;
    changeBotLevel: (playerId: string, easy: boolean, change: number) => void;
};

const botNames = shuffle([
    "Robo Lowe", "Trivia Tina", "Buzzer Bob", "Quick Quinn", "Fact Fiona", "Clock Carl", "Know-It-Noel", "Guess Gus",
    "Brainy Bea", "Tile Tyler", "Passing Pat", "Speedy Sam", "Last Second Lou", "Clever Cleo", "Doubtful Dan", "Hint Hannah",
    "Wild Guess Wes", "Smart Marge", "Floor Flo", "Puzzle Pete", "Category Cat", "Random Randy", "Encyclo Pia", "Countdown Cora",
]);

let nextBotNumber = 1;

function other(side: whichPlayer): whichPlayer {
    return side === "A" ? "B" : "A";
}

export class Room {

    code: string;
    size: number;
    isPublic: boolean;
    waitsForPeople = false;     // public room somebody opened: no countdown while they are alone
    openedBy = "";              // the visitor who opened it, see limits.ts
    timing: Timing;
    events: RoomEvents;

    hostId = "";
    phase: Phase = "lobby";
    players: Player[] = [];
    floor: Floor | null = null;
    challengerId: string | null = null;
    duel: Duel | null = null;
    final: Final | null = null;
    winnerId: string | null = null;

    phaseTimer: NodeJS.Timeout | undefined;
    phaseEndsMs: number | null = null;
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
    }

    sendState(): void {
        this.broadcast({ type: "state", room: this.view() });
    }

    // For somebody who asks again. Nothing changed, so the others don't need it
    sendStateTo(playerId: string): void {
        this.events.send(playerId, { type: "state", room: this.view() });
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
            this.phaseTimer = setTimeout(next, ms);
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
        return choices[Math.floor(Math.random() * choices.length)];
    }

    addPlayer(id: string, name: string, isBot: boolean, wantedColor: number = -1): void {
        this.players.push({
            id: id, name: name, color: this.pickColor(wantedColor), isBot: isBot, botSkill: Math.random(), connected: true, categoryId: null,
            eliminated: false, hasDueled: false, streak: 0, hasBoost: false, duelsWon: 0, place: null,
        });
        if (this.hostId === "") {
            this.hostId = id;
        }
        if (isBot) {
            return;
        }
        if (this.isPublic && this.players.length === this.size) {
            this.setPhase("lobby", Math.min(10000, this.timing.publicLobby), () => this.startGame());
        } else if (this.isPublic && this.phaseEndsMs === null) {
            this.openLobby();
        } else {
            this.sendState();
        }
    }

    // Public rooms start by themselves, private rooms wait for the host
    openLobby(): void {
        const waits = !this.isPublic || (this.waitsForPeople && this.players.length < 2);
        this.setPhase("lobby", waits ? null : this.timing.publicLobby, () => this.startGame());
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
        this.sendState();
    }

    startGame(): void {
        while (this.players.length < this.size) {
            const name = botNames[nextBotNumber % botNames.length];
            this.addPlayer("bot-" + nextBotNumber, name, true);
            nextBotNumber++;
        }

        const taken = this.players.map((player) => player.categoryId);
        const free = shuffle(Array.from(categories.keys()).filter((id) => !taken.includes(id)));
        for (const player of this.players) {
            if (player.categoryId === null) {
                player.categoryId = free.pop()!;
            }
        }

        this.floor = createFloor(shuffle(this.players.map((player) => player.id)));
        this.runRandomizer();
    }

    playAgain(): void {
        this.players = this.players.filter((player) => !player.isBot && player.connected);
        for (const player of this.players) {
            player.categoryId = null;
            player.eliminated = false;
            player.hasDueled = false;
            player.streak = 0;
            player.hasBoost = false;
            player.duelsWon = 0;
            player.place = null;
        }
        this.floor = null;
        this.challengerId = null;
        this.duel = null;
        this.final = null;
        this.winnerId = null;
        this.openLobby();
    }


    // ======================================= choosing a duel =======================================

    // Picks someone who has not played yet. Once everyone has, anybody can be picked.
    runRandomizer(): void {
        const fresh = this.alive().filter((player) => !player.hasDueled);
        const pool = fresh.length > 0 ? fresh : this.alive();
        this.challengerId = pool[Math.floor(Math.random() * pool.length)].id;
        this.duel = null;
        const picked = this.getPlayer(this.challengerId)!;
        this.setPhase("randomizer", picked.isBot ? this.timing.randomizer / 2 : this.timing.randomizer, () => this.askForChallenge());
    }

    askForChallenge(): void {
        const challenger = this.getPlayer(this.challengerId)!;
        this.duel = null;
        this.setPhase("challenge", this.waitFor(challenger, this.timing.challenge), () => {
            const options = getNeighbors(this.floor!, challenger.id);
            this.startIntro(challenger.id, options[Math.floor(Math.random() * options.length)]);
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
        const botLevel = this.events.getBotLevel(challenger.isBot ? defenderId : challengerId, easy);
        const slowestBot = easy ? this.timing.botThink * easyBotSpeed : this.timing.botThink;
        this.challengerId = challengerId;
        this.duel = {
            state: createDuel(challenger.name, defender.name, this.timing.duelClock, this.timing.duelClock),
            ids: { A: challengerId, B: defenderId },
            boosted: { A: false, B: false },
            categoryId: categoryId,
            deck: new QuestionDeck(categoryId, this.events.getSeen([challengerId, defenderId])),
            question: null,
            botThink: slowestBot / Math.pow(botLevelStep, botLevel),
            lastTickMs: 0,
            winnerId: null,
        };

        // nobody wants to watch two bots play for a minute, so that is decided on the spot
        if (challenger.isBot && defender.isBot) {
            const challengerWins = Math.random() * (challenger.botSkill + defender.botSkill) < challenger.botSkill;
            this.setPhase("intro", this.timing.absent, () => this.finishDuel(challengerWins ? "A" : "B"));
            return;
        }
        this.setPhase("intro", this.timing.intro, () => this.startDuel());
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
        duel.state = createDuel(
            duel.state.players.A.name, duel.state.players.B.name,
            duel.boosted.A ? time + boostMs : time, duel.boosted.B ? time + boostMs : time,
        );
        this.sendState();
    }


    // ======================================= the duel =======================================

    startDuel(): void {
        const duel = this.duel!;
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
        const msLeft = duel.state.players[duel.state.activePlayer].remainingMs;
        this.duelTimer = setTimeout(() => {
            if (!this.advanceClock()) this.scheduleDuelTimers();    // the timer fired a hair early
        }, Math.ceil(msLeft));

        const active = this.getPlayer(duel.ids[duel.state.activePlayer])!;
        if (active.isBot && duel.question) {
            const fastest = duel.botThink / 4;
            const slowest = duel.botThink * (1 - active.botSkill / 2);
            this.botTimer = setTimeout(() => this.botMove(active), fastest + Math.random() * (slowest - fastest));
        }
    }

    botMove(bot: Player): void {
        const duel = this.duel!;
        const question = duel.question!;
        const missChance = categories.get(duel.categoryId)!.easy ? easyBotMissChance : botMissChance;
        if (Math.random() >= missChance) {
            this.guess(bot.id, [question.answers[0]]);
        } else if (Math.random() < 0.5) {
            this.pass(bot.id);
        } else {
            const wrong = shuffle(duel.deck.questions).find((other) => other.answers[0] !== question.answers[0])!;
            this.guess(bot.id, [wrong.answers[0]]);
            // still the same question, so the bot has to think again
            if (this.isActive(bot.id) && duel.question === question) this.scheduleDuelTimers();
        }
    }

    reveal(question: Question, reason: "correct" | "pass" | "timeout"): void {
        this.broadcast({ type: "answer", answer: question.answers[0], reason: reason, credit: question.credit });
    }

    isActive(playerId: string): boolean {
        return this.phase === "duel" && this.duel!.ids[this.duel!.state.activePlayer] === playerId;
    }

    guess(playerId: string, guesses: string[]): void {
        // a guess that arrives just after the turn changed is normal, so ignore it quietly
        if (!this.isActive(playerId) || this.advanceClock()) return;
        const duel = this.duel!;
        const question = duel.question;
        const now = performance.now();
        if (!question || isLocked(duel.state, now)) return;

        const result = checkGuesses(guesses, question.answers, otherAnswers(duel.categoryId, question));
        this.finishGuess(playerId, guesses[0], result);
    }

    // The browser sends what it hears while the player is still talking. A right answer counts at once,
    // a wrong one only when they pause, otherwise every half sentence would be a wrong guess.
    speak(playerId: string, questionId: number, heard: string[], isFinal: boolean): void {
        if (!this.isActive(playerId) || this.advanceClock()) return;
        const duel = this.duel!;
        const question = duel.question;
        if (!question || question.id !== questionId || isLocked(duel.state, performance.now())) return;

        const speech = checkSpeech(heard, question.answers, otherAnswers(duel.categoryId, question));
        if (speech.result === "correct") return this.finishGuess(playerId, speech.text, "correct");
        if (!isFinal) return;
        if (saidPass(heard)) return this.pass(playerId);
        this.finishGuess(playerId, speech.text, speech.result);
    }

    finishGuess(playerId: string, text: string, result: GuessResult): void {
        this.broadcast({ type: "guessed", playerId: playerId, text: text, result: result });
        if (result !== "correct") return;

        const duel = this.duel!;
        this.reveal(duel.question!, "correct");
        duel.state = submitAnswer(duel.state, true, performance.now());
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
        this.unlockTimer = setTimeout(() => {
            if (this.advanceClock()) return;
            duel.state.lockedUntilMs = 0;
            duel.question = this.nextQuestion();
            this.scheduleDuelTimers();
            this.sendState();
        }, duel.state.lockedUntilMs - performance.now());
        this.sendState();
    }


    // ======================================= after the duel =======================================

    finishDuel(side: whichPlayer): void {
        const duel = this.duel!;
        const winner = this.getPlayer(duel.ids[side])!;
        const loser = this.getPlayer(duel.ids[other(side)])!;
        duel.winnerId = winner.id;
        duel.question = null;
        winner.duelsWon++;
        this.events.duelFinished(winner.id, loser.id);
        // walking away doesn't count, or the bots would get easier for nothing
        const easy = categories.get(duel.categoryId)!.easy;
        if (loser.isBot && !winner.isBot && winner.connected) this.events.changeBotLevel(winner.id, easy, 1);
        if (winner.isBot && !loser.isBot && loser.connected) this.events.changeBotLevel(loser.id, easy, -1);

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

        winner.streak++;
        if (winner.streak === winsForBoost) {
            winner.streak = 0;
            winner.hasBoost = true;     // you can only hold one, so a second one is lost
        }

        const onlyBots = winner.isBot && loser.isBot;
        this.setPhase("duelOver", onlyBots ? this.timing.duelOver / 2 : this.timing.duelOver, () => {
            if (this.alive().length === 2) {
                this.startFinal(winner);
            } else {
                this.askToContinue(winner);
            }
        });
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

        if (final.wins[winner.id] === 2) {
            winner.place = 1;
            loser.place = 2;
            loser.eliminated = true;
            this.floor = takeTerritory(this.floor!, winner.id, loser.id);
        }

        this.setPhase("duelOver", this.timing.duelOver, () => {
            if (final.wins[winner.id] === 2) {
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
            const mystery = shuffle(Array.from(categories.keys()).filter((id) => !owned.includes(id)));
            this.startFinalRound(mystery[0]);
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
        }
        this.sendState();
    }

    // In the lobby you are removed. Mid-game you stay on the floor as "disconnected" and time out.
    leave(playerId: string): void {
        if (this.phase === "lobby") {
            this.players = this.players.filter((player) => player.id !== playerId);
            if (this.waitsForPeople && this.players.length === 1) {
                this.passHostOn(playerId);
                return this.openLobby();        // alone again, so stop the countdown
            }
        } else {
            this.getPlayer(playerId)!.connected = false;
        }
        this.passHostOn(playerId);
        this.sendState();
    }

    passHostOn(playerId: string): void {
        if (this.hostId !== playerId) return;
        const next = this.players.find((player) => !player.isBot && player.connected && player.id !== playerId);
        if (next) {
            this.hostId = next.id;
        }
    }


    // ======================================= what the browser sees =======================================

    // Time until the phase ends by itself, null = no limit
    msLeft(): number | null {
        return this.phaseEndsMs === null ? null : Math.max(0, Math.round(this.phaseEndsMs - performance.now()));
    }

    // Never put an answer in here
    view(): RoomView {
        const now = performance.now();
        let options: string[] = [];
        if (this.phase === "challenge") options = getNeighbors(this.floor!, this.challengerId!);
        if (this.phase === "finalPick") options = this.final!.unplayed;

        return {
            code: this.code,
            isPublic: this.isPublic,
            size: this.size,
            hostId: this.hostId,
            phase: this.phase,
            phaseMsLeft: this.msLeft(),
            players: this.players.map((player) => ({
                id: player.id,
                name: player.name,
                color: player.color,
                isBot: player.isBot,
                connected: player.connected,
                categoryId: player.categoryId,
                eliminated: player.eliminated,
                squares: this.floor ? countSquares(this.floor, player.id) : 0,
                streak: player.streak,
                hasBoost: player.hasBoost,
                duelsWon: player.duelsWon,
                place: player.place,
            })),
            owners: this.floor ? this.floor.owners : [],
            challengerId: this.challengerId,
            options: options,
            duel: this.duel ? this.duelView(this.duel, now) : null,
            final: this.final ? { round: this.final.round, wins: this.final.wins } : null,
            winnerId: this.winnerId,
        };
    }

    duelView(duel: Duel, now: number): DuelView {
        // the active clock is only updated on events, so subtract what passed since then
        const live = this.phase === "duel" ? tickDown(duel.state, now - duel.lastTickMs) : duel.state;
        const question = duel.question;
        return {
            categoryId: duel.categoryId,
            challenger: { playerId: duel.ids.A, remainingMs: Math.round(live.players.A.remainingMs), boosted: duel.boosted.A },
            defender: { playerId: duel.ids.B, remainingMs: Math.round(live.players.B.remainingMs), boosted: duel.boosted.B },
            activePlayerId: duel.ids[duel.state.activePlayer],
            question: question
                ? { id: question.id, kind: question.kind, prompt: question.prompt, clue: question.clue, imageUrl: question.imageUrl }
                : null,
            lockedMs: Math.max(0, Math.round(duel.state.lockedUntilMs - now)),
            winnerId: duel.winnerId,
        };
    }
}
