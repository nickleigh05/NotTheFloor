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
| `lobby` | code, players, category picker (taken ones disabled) | `chooseCategory`; host: `startGame` |
| `randomizer` | animation landing on `challengerId` | |
| `challenge` | the floor, with `options` (player ids) highlighted | challenger: `challenge` |
| `intro` | "A vs B", the category, countdown | duelist with `hasBoost`: `useBoost` |
| `duel` | question, two clocks, text box, pass button | active player: `guess`, `pass` |
| `duelOver` | `duel.winnerId`, squares changing hands | |
| `decision` | choice for `challengerId` | `decide` |
| `finalPick` | `options` (category ids) | challenger: `chooseFinalCategory` |
| `gameOver` | `winnerId` | host: `playAgain`; anyone: `leaveRoom` |

People who are not in the duel receive everything too, so they can watch.

## Clocks

Times are "milliseconds left at the moment of sending". Remember `performance.now()` when a `state` arrives and count down from there:

- `phaseMsLeft`: until the phase ends by itself (`null` = no limit, also during a duel)
- `duel.challenger.remainingMs` / `duel.defender.remainingMs`: only the one of `activePlayerId` runs, and only in phase `duel`
- `duel.lockedMs`: after a pass, `question` is `null` until this is over. The clock keeps running

Do not decide anything when a clock hits zero. Wait for the server.

## Questions

- `picture`: show `imageUrl`. Some photos are transparent, so put them on a white background. Never crop, use `object-fit: contain`.
- `blank`: `clue` is text with `____` where the missing word goes. For the category `album-covers` it reads `Artist - Album ____`: draw it as a record cover.
- `clue`: `clue` is plain text, such as a slogan or a country.

Always show `prompt` ("Name this animal").

## Guessing

- Send on Enter: `{ "type": "guess", "guesses": ["golden retriever"] }`, then empty the box. Wrong guesses cost nothing.
- Everybody receives `guessed` with `correct`, `close` or `wrong`. `close` is a good moment for a "so close!" shake.
- When a question ends everybody receives `answer` with the right answer. Show its `credit` in small text next to the photo:
  most photos have a Creative Commons license that requires naming the photographer.
- Voice works without backend changes: send all alternatives of the Web Speech API as `guesses` (up to 5).
- More than 20 messages per second are ignored, so do not send on every key press.

## HTTP

- `GET /api/leaderboard`: top 20, `{ name, gamesWon, gamesPlayed, duelsWon, duelsLost }`
- `GET /api/categories`: the same list as in `welcome`
- `GET /api/health`

Names and guesses come from other people: insert them as text, never as HTML.
