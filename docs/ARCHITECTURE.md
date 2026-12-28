# How the backend works

One Node process does everything: serves files, holds the WebSockets, runs the games.

```
browser  --WebSocket /ws-->  server.ts  -->  lobby.ts  -->  room.ts  -->  gameLogic.ts  (clocks, turns, pass)
         --HTTP----------->     |                             |------->  answers.ts    (is this guess right?)
                                |                             |------->  questionDeck.ts  (which question is next)
                                v                             |------->  floor.ts      (grid, neighbors)
                            database.ts (SQLite)
```

| File | Job |
|---|---|
| `shared/protocol.ts` | Every message type. Backend and frontend both use it |
| `backend/server.ts` | HTTP, WebSocket connections, who is connected |
| `backend/lobby.ts` | Rooms, room codes, quick play, checking incoming messages |
| `backend/room.ts` | One game: phases, timers, duels, the final |
| `backend/quickDuel.ts` | 1 on 1: a room with two seats where one duel decides |
| `backend/tv.ts` | Screens that show a room without being a player |
| `backend/daily.ts` | The Daily Floor. Has nothing to do with rooms |
| `backend/roomState.ts` | What a room remembers, and the part of it browsers may see |
| `backend/bots.ts` | How fast bots are and how often they are wrong |
| `backend/timing.ts` | How long every phase takes |
| `backend/gameLogic.ts` | Pure duel rules |
| `backend/answers.ts` | Forgiving answer matching: typos, and two words of a long answer |
| `backend/keyWords.ts` | Finds the one rare word that is enough: "proboscis" for "Proboscis monkey". Words that prove nothing are in `neutralWords` |
| `backend/floor.ts` | Pure grid rules |
| `backend/questions.ts` | Loads the content |
| `backend/questionDeck.ts` | Deals the questions of a duel |
| `backend/content/` | The questions, the photos, and the photo downloader |
| `backend/database.ts` | Players, results, leaderboard |
| `backend/limits.ts` | How much one visitor may do, and how much may be sent per day |
| `backend/problems.ts` | Keeps one broken game from stopping the others |
| `backend/names.ts` | Makes names safe to show to strangers |

## The page

React and Vite, in `frontend/src`. The server sends the full state after every change, so the page only draws the latest one.

| File | Job |
|---|---|
| `connection.ts` | The WebSocket, reconnecting, the latest state (`useGame`) |
| `store.ts` | A value outside of React that components can listen to. The connection, the microphone and your name use it |
| `App.tsx` | Picks the screen that fits the phase |
| `HomeScreen.tsx`, `LobbyScreen.tsx`, `FloorScreen.tsx`, `DuelScreen.tsx`, `WaitingScreen.tsx` (1 on 1), `DailyScreen.tsx` | One screen each |
| `AnswerForm.tsx`, `PlayAlong.tsx` | The box to answer in, for players and for the audience |
| `JoinPages.tsx`, `RulesPage.tsx`, `CategoryPicker.tsx` | Parts of the home screen and the lobby |
| `floorTexts.ts`, `duelTexts.ts` | What the floor and duel screens say in every situation |
| `useSpokenAnswers.ts` | Connects the microphone to a duel |
| `floorLayout.ts` | Which squares light up and where the names go |
| `FloorBoard.tsx` | The flat floor, for browsers without 3D |
| `sound.ts`, `SoundButton.tsx` | Chime when it is your turn, beeps for right and wrong |
| `ToolButtons.tsx` | Sound and microphone on or off, always in the bottom right corner |
| `ShowSounds.tsx` | Announcer, crowd and music. `showLines.ts` decides what you hear, `announcer.ts` speaks, `showAudio.ts` plays what `waves.ts` calculated |
| `TvPage.tsx`, `TvScreen.tsx`, `LookAtTv.tsx`, `tv.ts` | The studio on a TV, and what the phones show meanwhile |
| `style.css` | All styling, modeled on the show's set |

The one color rule: the floor is blue, and **yellow means you are selected and have to act**. Your tile, the banner and the lights
around the board all turn yellow. A selected rival turns white, never yellow.

## Decisions

- **The server decides everything.** The browser only draws and sends input. Answers are sent only once a question is over.
- **Games live in memory.** Restarting the server ends running games. Players and results are in SQLite and survive.
- **No accounts.** A browser gets a secret token on its first visit. Sending it again makes you the same player, also mid-game.
- **Nothing can freeze.** Every phase has a time limit. If a player is gone, the server moves on for them.
- **Public rooms wait for a second person.** Then a 45 second countdown starts, so an absent host can't keep strangers waiting. Quick play rooms count down right away.
- **Empty squares become bots.** Duels between two bots are decided instantly.
- **Bots adjust to you.** Beat one and bots get faster for you, lose and they get slower (`bot_levels`). So every duel against a bot ends up at 50/50. The categories marked `easy` have faster bots that miss less, and their own level (`easy_bot_levels`).
- **A TV is not a player.** It gets the same state as everybody, but has no square, can't answer and never becomes host. Two per room, and only in rooms with friends, because phones in a room with a TV turn into controllers.
- **The studio is silent while your microphone is open.** Otherwise it would hear the announcer as your answer. All sounds are made by the browser, so they cost no traffic.
- **The audience plays along in private.** Only you hear if your answer was right, so nobody at the podium gets help. It costs no message to the others.
- **The Daily Floor is picked from the date and a secret.** Everybody gets the same nine questions. The secret is made once and only lives in the database, so nobody can work out tomorrow's questions from this code. A new one starts at midnight in New York. The clock keeps running when you lose your connection, and you have one try.
- **1 on 1 doesn't count as a floor won** on the leaderboard, only as a duel won. Nobody there after 15 seconds? Then you play a bot. Leaving means losing.
- **A rude wrong guess is shown to the others as `****`.** Right and close answers are never hidden.
- **Results don't wait for the disk** (`synchronous = NORMAL`). A power cut can lose the last few results, but a full server never freezes.
- **Nobody can cause a bill.** Every byte is counted. One visitor over a limit gets no more answers, and after `DAILY_TRAFFIC_GB` the whole game pauses until midnight UTC. With IPv6 one person can have thousands of addresses, so blocks of them have a limit too.
- **A timer uses `later()`, never `setTimeout`.** An error in a plain timer stops the server, and with it every game.
- **Players who never did anything are forgotten after a week**, so nobody can fill the database with names.
- **Photos have random file names**, so the address does not give the answer away.

## Rules, from the US show

- 45 seconds each, only the active player's clock runs. The challenger goes first.
- Correct: turn switches. Wrong: nothing happens, keep guessing. Pass: 3 seconds of waiting while your clock runs.
- Out of time = you lose. The winner takes all of the loser's squares.
- The duel is played in the challenged player's category. That category is then gone, and the winner holds the one that was not played.
- You can only challenge someone whose territory touches yours, not diagonally.
- After a win: keep challenging, or return to the floor. The randomizer picks people who have not dueled yet first.
- Three wins in a row without returning: a prize. Swap categories with anybody on the floor, right away, or take a 5 second time boost for one later duel. You can hold one boost. Not usable in the final.
- The Golden Square: one random square is golden, and nobody knows which until it is challenged. Only the server knows (`goldenCategoryId`), it is never sent. From 9 squares up.
- Final: best of three. The two remaining categories, then a mystery category.

Different from the show: boards have 4 to 25 squares instead of 100, and there is no money: the winner of the Golden Square gets the same prize as for three wins in a row (`backend/twists.ts`). Two bots never find the Golden Square, then it moves on in secret, because nobody would see it.

## Why games don't repeat

- The table `seen_questions` remembers every question a player had on screen. A duel first deals questions that neither player has seen, then the ones they saw longest ago.
- A duel is one type of question from start to finish, picked at random. Types with fewer than 20 answers are skipped, they would run out. An answer comes up only once per duel.
- A question is remembered by its text or photo page (`Question.key`), so adding or moving questions is safe. Changing a clue makes it a new question.
- The memory belongs to the browser's saved token. A private window starts from zero.

## Adding questions

Edit `backend/content/pictureCategories.ts` or `textCategories.ts`, the format is explained at the top of each.
To give a category a second type of question (photos in Disneyland & Rides, emojis in Video Games), add a round to `extraRounds.ts`.
After adding picture questions run `npm run images`, then look at the new photos: Wikipedia sometimes gives a map or a logo with the answer on it. A board needs more categories than it has squares.
For a logo or a sign you need one exact picture: write `"Apple @ File:Apple logo black.svg"`, the name of a file on Wikimedia Commons.
Keep it surface level: only add a question if almost everybody knows the answer within a few seconds. No experts needed, also not in Anime or Mythology.
