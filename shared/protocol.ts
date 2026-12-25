// Every message between browser and server, as JSON over the WebSocket at /ws.
// The frontend should import its types from this file.

export type QuestionKind = "picture" | "closeup" | "blank" | "clue" | "emoji" | "scramble" | "vowels" | "link" | "number";

export type CategoryInfo = { id: string; name: string; kind: QuestionKind };

export const boardSizes = [4, 9, 16, 25];


// ===================================== browser -> server =====================================

export type ClientMessage =
    | { type: "hello"; name: string; token?: string }           // must be first. Send the saved token to come back as the same player
    | { type: "createRoom"; size: number; isPublic: boolean }
    | { type: "joinRoom"; code: string }
    | { type: "quickPlay" }                                     // join any open public room, or make one
    | { type: "leaveRoom" }
    | { type: "chooseCategory"; categoryId: string }            // lobby
    | { type: "startGame" }                                     // lobby, host only. Empty squares become bots
    | { type: "challenge"; opponentId: string }                 // phase "challenge", challenger only
    | { type: "useBoost" }                                      // phase "intro", if you hold a time boost
    | { type: "guess"; guesses: string[] }                      // phase "duel", typed
    | { type: "speech"; questionId: number; heard: string[]; isFinal: boolean }
                                                                // phase "duel", spoken. `heard` = what it may have been, best first.
                                                                // Sent while the player is still talking, isFinal = they paused
    | { type: "pass" }                                          // phase "duel"
    | { type: "decide"; choice: "continue" | "return" }         // phase "decision", last winner only
    | { type: "chooseFinalCategory"; categoryId: string }       // phase "finalPick"
    | { type: "playAgain" };                                    // phase "gameOver", host only


// ===================================== server -> browser =====================================

export type ServerMessage =
    | { type: "welcome"; playerId: string; token: string; name: string; categories: CategoryInfo[] }
    | { type: "state"; room: RoomView }                         // the full picture, sent after every change
    | { type: "guessed"; playerId: string; text: string; result: "correct" | "close" | "wrong" }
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
    | "decision"        // winner chooses: keep challenging, or return to the floor
    | "finalPick"       // two players left: one chooses which category is played first
    | "gameOver";

export type PlayerView = {
    id: string;
    name: string;
    isBot: boolean;
    connected: boolean;
    categoryId: string | null;
    eliminated: boolean;
    squares: number;
    streak: number;             // duels won in a row without returning to the floor
    hasBoost: boolean;
    duelsWon: number;
    place: number | null;       // 1 = winner, null while still on the floor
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
    challenger: DuelistView;
    defender: DuelistView;
    activePlayerId: string;     // only this player's clock runs (and only in phase "duel")
    question: QuestionView | null;      // null during the 3 seconds after a pass
    lockedMs: number;           // how much of those 3 seconds is left
    winnerId: string | null;
};

export type FinalView = {
    round: number;              // 1, 2 or 3
    wins: Record<string, number>;       // player id -> rounds won. First to 2 wins
};

export type RoomView = {
    code: string;
    isPublic: boolean;
    size: number;
    hostId: string;
    phase: Phase;
    phaseMsLeft: number | null;         // time until the server moves on by itself, null = no limit
    players: PlayerView[];
    owners: string[];                   // owners[square] = player id, left to right, top to bottom. Empty in the lobby
    challengerId: string | null;        // whose move it is outside of duels
    options: string[];                  // phase "challenge": player ids that can be challenged.
                                        // phase "finalPick": category ids to choose from
    duel: DuelView | null;
    final: FinalView | null;
    winnerId: string | null;
};
