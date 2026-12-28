// Every message between browser and server, as JSON over the WebSocket at /ws.
// The backend and the frontend both import their types from this file.

export type QuestionKind = "picture" | "closeup" | "blank" | "clue" | "emoji" | "scramble" | "vowels" | "link" | "number";

// "mixed" = the category has several kinds of questions. One duel only uses one of them
export type CategoryInfo = { id: string; name: string; kind: QuestionKind | "mixed" };

export const boardSizes = [4, 9, 16, 25];
export const duelSize = 2;             // 1 against 1: no floor to cross, one duel decides

// Every player is a neon figure in their own color, a room never has the same one twice.
// No yellow: that color means "you are selected".
export const figureColors = [
    "#ff3355", "#ff7a1a", "#8dff2e", "#19f0ff", "#ff4dd8", "#b06bff", "#ffffff", "#1fff8f", "#ffb38a", "#ff9ede",
    "#00c2a0", "#c8b6ff", "#ff5e3a", "#5cf2c8", "#d63bff", "#a8f0ff", "#e0ffb0", "#ff7088", "#9aa9ff", "#d9905a",
    "#00d95a", "#e8407f", "#b9c4d6", "#7fd1c7", "#ffd9c7",
];


// ===================================== browser -> server =====================================

export type ClientMessage =
    | { type: "hello"; name: string; token?: string }           // must be first. Send the saved token to come back as the same player
    | { type: "createRoom"; size: number; isPublic: boolean }   // one of boardSizes, or duelSize when it is not public
    | { type: "joinRoom"; code: string }
    | { type: "quickPlay" }                                     // join any open public room, or make one
    | { type: "quickDuel" }                                     // 1 against 1 with whoever is waiting, or with a bot if nobody comes
    | { type: "openTv"; size: number }                          // opens a room with friends and shows it here, for a TV. A TV is not a player
    | { type: "watchRoom"; code: string }                       // the same for a room that is already open
    | { type: "leaveRoom" }
    | { type: "chooseColor"; color: number }                    // place in figureColors. Before joining a room, or in the lobby
    | { type: "chooseCategory"; categoryId: string }            // lobby
    | { type: "addTime" }                                       // lobby of a public room, host only. 30 seconds more to pick a category
    | { type: "startGame" }                                     // lobby, host only. Empty squares become bots
    | { type: "challenge"; opponentId: string }                 // phase "challenge", challenger only
    | { type: "useBoost" }                                      // phase "intro", if you hold a time boost
    | { type: "guess"; guesses: string[] }                      // phase "duel", typed. Not in this duel? Then you play along for a point
    | { type: "speech"; questionId: number; heard: string[]; isFinal: boolean }
                                                                // phase "duel", spoken. `heard` = what it may have been, best first.
                                                                // Sent while the player is still talking, isFinal = they paused
    | { type: "pass" }                                          // phase "duel"
    | { type: "decide"; choice: "continue" | "return" }         // phase "decision", last winner only
    | { type: "choosePrize"; swapWith: string | null }          // phase "prize", last winner only. Swap categories with this player,
                                                                // null = keep yours and take the time boost
    | { type: "chooseFinalCategory"; categoryId: string }       // phase "finalPick"
    | { type: "playAgain" }                                     // phase "gameOver", host only. In a duel room both have to ask
    | { type: "openDaily" }                                     // not in a room. Shows the Daily Floor: ready, still running, or your result
    | { type: "startDaily" };                                   // starts your one try of today. Then answer with guess, speech and pass


// ===================================== server -> browser =====================================

export type ServerMessage =
    | { type: "welcome"; playerId: string; token: string; name: string; categories: CategoryInfo[] }
    | { type: "state"; room: RoomView }                         // the full picture, sent after every change
    | { type: "daily"; daily: DailyView }                       // the Daily Floor, sent after every change
    | { type: "guessed"; playerId: string; text: string; result: "correct" | "close" | "wrong" }
    | { type: "playedAlong"; questionId: number; text: string; result: "correct" | "close" | "wrong"; points: number }
                                                                // your own answer from the audience. Nobody else gets to see it
    | { type: "answer"; answer: string; reason: "correct" | "pass" | "timeout"; credit: string | null }
    | { type: "leftRoom" }
    | { type: "error"; message: string };

export type Phase =
    | "lobby"           // waiting for players, choosing categories
    | "randomizer"      // challengerId was just picked, good moment for an animation
    | "challenge"       // challenger picks one of `options`
    | "intro"           // short countdown before the duel, boosts can be used
    | "duel"
    | "duelOver"        // shows who won the duel
    | "prize"           // three wins in a row or the Golden Square: the winner swaps categories with one of `options`, or takes a time boost
    | "swapped"         // shows whose categories were swapped
    | "decision"        // winner chooses: keep challenging, or return to the floor
    | "finalPick"       // two players left: one chooses which category is played first
    | "gameOver";

export type PlayerView = {
    id: string;
    name: string;
    color: number;              // place in figureColors
    isBot: boolean;
    connected: boolean;
    categoryId: string | null;
    eliminated: boolean;
    squares: number;
    streak: number;             // duels won in a row without returning to the floor
    hasBoost: boolean;
    duelsWon: number;
    place: number | null;       // 1 = winner, null while still on the floor
    crowdPoints: number;        // right answers from the audience, during duels of others
    wantsRematch: boolean;      // duel room, phase "gameOver"
};

export type QuestionView = {
    id: number;
    kind: QuestionKind;
    prompt: string;             // "Name this animal"
    clue: string | null;        // text to show, null when there is a photo
    imageUrl: string | null;    // photo to show for "picture" and "closeup" questions
};

export type DuelistView = {
    playerId: string;
    remainingMs: number;
    boosted: boolean;
};

export type DuelView = {
    categoryId: string;
    isGolden: boolean;          // this was the hidden Golden Square, the winner picks a prize
    challenger: DuelistView;
    defender: DuelistView;
    activePlayerId: string;     // only this player's clock runs (and only in phase "duel")
    question: QuestionView | null;      // null during the 3 seconds after a pass
    lockedMs: number;           // how much of those 3 seconds is left
    winnerId: string | null;
};

// These two just swapped categories, the first one wanted it
export type SwapView = { byId: string; withId: string };

export type FinalView = {
    round: number;              // 1, 2 or 3
    wins: Record<string, number>;       // player id -> rounds won. First to 2 wins
};

export type DailySquare = {
    categoryId: string;
    result: "open" | "won" | "missed";
    answer: string | null;              // only once the square is over
};

// The Daily Floor: nine questions, the same ones for everybody, one try a day
export type DailyView = {
    phase: "ready" | "countdown" | "running" | "done";
    number: number;                     // 1 = the first one ever
    clockMs: number;                    // the time you get for all squares together
    msLeft: number;                     // countdown: until it starts. running: on your clock. done: what was left
    squares: DailySquare[];             // empty until you start, so nobody can prepare
    question: QuestionView | null;
    streak: number;                     // days in a row, today included once you played
    players: number;                    // how many people played today
    betterThan: number | null;          // percent of them, null = not done or too few to say
    nextInMs: number;                   // until there is a new one
};

// One line of the top 20, from GET /api/leaderboard
export type LeaderboardRow = {
    name: string;
    gamesWon: number;
    gamesPlayed: number;
    duelsWon: number;
    duelsLost: number;
};

// One line in the list of rooms anybody can join, from GET /api/rooms
export type PublicRoom = {
    code: string;
    hostName: string;
    players: number;
    size: number;
    startsInMs: number | null;          // null = waiting for more people, or for the host
};

export type RoomView = {
    code: string;
    isPublic: boolean;
    size: number;
    hostId: string;                     // "" = only a TV so far
    hasTv: boolean;                     // somebody shows this room on a TV, so the phones are the controllers
    phase: Phase;
    phaseMsLeft: number | null;         // time until the server moves on by itself, null = no limit
    canAddTime: boolean;                // the host may still send addTime
    players: PlayerView[];
    owners: string[];                   // owners[square] = player id, left to right, top to bottom. Empty in the lobby
    challengerId: string | null;        // whose move it is outside of duels
    options: string[];                  // phase "challenge": player ids that can be challenged.
                                        // phase "prize": player ids to swap categories with
                                        // phase "finalPick": category ids to choose from
    swap: SwapView | null;              // phase "swapped"
    duel: DuelView | null;
    final: FinalView | null;
    winnerId: string | null;
};
