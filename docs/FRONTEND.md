# Building the frontend

Everything the browser needs. The exact types are in `shared/protocol.ts`: import them, do not copy them.

## Setup

- `npm run dev` starts the backend on http://localhost:3000 (change with `PORT`).
- Build the frontend into `frontend/dist` and the backend serves it at `/`.
- With a dev server such as Vite, proxy `/ws` (with `ws: true`), `/api` and `/images` to port 3000.

## Connection

1. Open a WebSocket to `/ws`.
2. Send `{ "type": "hello", "name": "Nick", "token": "<saved token, if any>" }`.
3. The reply `welcome` has your `playerId`, your `token` and all `categories`. Save the token in localStorage and never show it.
4. If the connection drops, reconnect and send `hello` with the token. If you were in a game you get its `state` right away.
   Close code `4000` means the game was opened in another tab: do not reconnect.

## The one idea to know

After every change the server sends `state` with the complete room. **Draw the screen from the latest `state`**, there is nothing to
add up yourself. `guessed` and `answer` are extras for animations and sounds.

| `room.phase` | Show | Send |
|---|---|---|
| `lobby` | code, players, category picker (taken ones disabled) | `chooseCategory`, `chooseColor`; host: `startGame`, and `addTime` while `canAddTime` |
| `randomizer` | animation landing on `challengerId` | |
| `challenge` | the floor, with `options` (player ids) highlighted | challenger: `challenge` |
| `intro` | "A vs B", the category, countdown. `duel.isGolden`: the Golden Square was found | duelist with `hasBoost`: `useBoost` |
| `duel` | question, two clocks, text box, pass button | active player: `guess`, `speech`, `pass` |
| `duelOver` | `duel.winnerId`, squares changing hands | |
| `prize` | `options` (player ids to swap with), or a time boost | challenger: `choosePrize` |
| `swapped` | the two players in `swap` have each other's category | |
| `decision` | choice for `challengerId` | `decide` |
| `finalPick` | `options` (category ids) | challenger: `chooseFinalCategory` |
| `gameOver` | `winnerId` | host: `playAgain`; anyone: `leaveRoom` |

People who are not in the duel receive everything too, so they can watch. When they send `guess` or `speech` they play along: only they
get `playedAlong` back, and a right answer is worth one of their `crowdPoints`.

### The countdown of a public room

It starts at 45 seconds once two people are there. Whoever joins has at least 30 seconds to pick a category, and a room that just got full 45. When
it is full and everybody picked, it starts after 5. The host adds 30 seconds with `addTime`, up to 4 minutes in total (see `timing.ts`).

### The first duel explains itself

`useHints.ts` shows one hint at a time next to the thing it is about: the box, Send, what a right answer does, Pass. What you know already is saved
in the browser under `hints`: delete that to see them again. A phone only opens its keyboard after a real tap, so the box glows and asks for one.
The box stays in the page during the whole duel, or the keyboard would close between turns.

### On a TV

`openTv` opens a room and shows it, `watchRoom` shows a room that is already open. You get every `state`, but you are not in `players`: look that up
before you use `playerId`. In a room with `hasTv` the phones are controllers: no 3D, only what that player has to do.

### 1 on 1

`quickDuel` puts you in a public room with `size` 2 (`duelSize`). It goes `lobby` (waiting, `phaseMsLeft` until a bot steps in) -> `intro` -> `duel`
-> `gameOver`. `playAgain` asks for a rematch, which starts once both players have `wantsRematch`. Friends make the same kind of room with `createRoom`.

### The Daily Floor

Without a room: send `openDaily`, then `startDaily`. The server answers with `daily` after every change (`DailyView`): draw it like a `state`.
Answer with `guess`, `speech` and `pass`. The categories are only in there once you start, and an answer once its square is over.

## Clocks

Times are "milliseconds left at the moment of sending". Remember `performance.now()` when a `state` arrives and count down from there:

- `phaseMsLeft`: until the phase ends by itself (`null` = no limit, also during a duel)
- `duel.challenger.remainingMs` / `duel.defender.remainingMs`: only the one of `activePlayerId` runs, and only in phase `duel`
- `duel.lockedMs`: after a pass, `question` is `null` until this is over. The clock keeps running

Do not decide anything when a clock hits zero. Wait for the server.

## Questions

Draw by `question.kind`, not by the category: a `mixed` category has several kinds, and each duel uses one of them.

- `picture`: show `imageUrl`. Some photos are transparent, so put them on a white background. Never crop, use `object-fit: contain`.
- `blank`: `clue` is text with `____` where the missing word goes. For the category `album-covers` it reads `Artist - Album ____`: draw it as a record cover.
- `clue`: `clue` is plain text, such as a slogan or a country.
- `closeup`: a photo like `picture`, but it starts zoomed in and pulls back in 8 seconds.
- `emoji`: `clue` is a few emojis. Draw them big.
- `link`: `clue` is three things that have something in common.
- `scramble`: `clue` is the answer with its letters mixed. `vowels`: `clue` is the answer without its vowels.
- `number`: the answer is a number. Digits and words ("fifty six") both count.

Always show `prompt` ("Name this animal").

## Guessing

- Send on Enter: `{ "type": "guess", "guesses": ["golden retriever"] }`, then empty the box. Wrong guesses cost nothing.
- Everybody receives `guessed` with `correct`, `close` or `wrong`. `close` is a good moment for a "so close!" shake.
- When a question ends everybody receives `answer` with the right answer. Show its `credit` in small text next to the photo:
  most photos have a Creative Commons license that requires naming the photographer.

## Answering out loud

`frontend/src/voice.ts` uses the browser's own speech recognition (Chrome, Edge, Safari; not Firefox).

- It listens for the whole duel but only sends `speech` on your own turn, with the id of the question on screen.
- The browser reports what it hears while you talk, in pieces. We send everything since the question appeared, glued together, and a
  right answer counts at once.
- A wrong answer or "pass" (or "skip") only counts when you stop talking (`isFinal`). We decide that after 0.7 seconds without new words
  (`quietMs`), because the browser itself takes longer.
- With the microphone on, the answer form gets one big line: "Listening, say your answer", with your words in it while you talk. Nobody has to press it.
- Holding that line or the space bar is an extra for noisy rooms. It starts a clean answer, and letting go sends it without waiting for a silence.
- Browsers stop listening after a silence, so it is started again right away.
- The answer may be anywhere in the sentence: "um lion, no wait, tiger" is right for a tiger.
- Browsers only allow the microphone on `localhost` or `https`. On `http://192.168...` people can still type.

## The 3D studio

The whole game happens in one 3D TV studio that stays open behind every screen. Going from the lobby to a duel is a camera move.
The React screens only draw the TV graphics on top (`.hud`) and leave a hole called `.view`. The camera fits its shot into that hole.

| File | Does |
|---|---|
| `studioPicture.ts` | turns the latest `state` into a `StudioPicture`: who stands where, which shot, what is on the giant screen |
| `StudioView.tsx` | loads the studio and hands it a new picture after every change |
| `useShow.ts` | timing the server doesn't care about, like the hopping light |
| `studio/types.ts` | what a `StudioPicture` is |
| `studio/studio.ts` | puts everything together, draws every frame, finds the square you tapped |
| `studio/set.ts` | the stage, the ramps, the podium, the lights |
| `studio/tiles.ts` | the squares of the floor |
| `studio/figures.ts` | the neon figures: where they are, where they walk to, drawing them |
| `studio/poses.ts` | how they stand, walk and cheer |
| `studio/neon.ts` | the shaders that make them glow |
| `studio/screen.ts` | paints the giant screen, so also every kind of question |
| `studio/camera.ts` | the camera shots |

- To change a camera angle, change its line in `planShot` in `camera.ts`.
- Without 3D support the flat `FloorBoard.tsx` and `Question.tsx` are shown instead.

## Phones

- `main.tsx` measures the part of the page you can see. `--screen` is its height, `--slid` is how far an iPhone slid the page up for
  its keyboard. Everything that is `position: fixed` has to use `--slid`, otherwise it ends up above the screen.
- With less than 520 pixels of height, so with the keyboard open, the page has the class `short` and the question gets all the space.
- The footer is hidden then, so anything a player must know also has to be in the line at the top.
- The question gets the most space, so a phone shows one way to answer at a time: the line for talking with a keyboard button next to it, or,
  with the keyboard open, only the text box. That box then also shows what you say, and hints go inside it. A computer shows both.
- During a duel the camera of a phone frames only the giant screen, not the stage around it.

## Colors

Every player has a `color`, a place in `figureColors`. Send `chooseColor` before joining, or in the lobby. If somebody already has it you get
another one. Yellow is not in the list, because yellow means "you are selected". On the floor your name is in your color on a dark plate, and your own
squares have a neon line in your color around them.

## Limits

- More than 20 messages per second are ignored, so do not send on every key press.

## HTTP

- `GET /api/leaderboard`: top 20, `{ name, gamesWon, gamesPlayed, duelsWon, duelsLost }`
- `GET /api/rooms`: public rooms you can join right now (`PublicRoom`). Join one with `joinRoom` and its `code`
- `GET /api/categories`: the same list as in `welcome`
- `GET /api/health`

Names and guesses come from other people: insert them as text, never as HTML.
