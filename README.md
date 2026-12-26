# NotTheFloor

A browser game based on the TV show The Floor. Pick your expert category, duel your neighbors, take over the floor.

![Two players at the podium in a duel, with the question on the giant screen](docs/screenshots/duel.png)

- Play against bots, friends, or strangers in a public room, on a floor of 4, 9, 16 or 25 squares
- 1 on 1: one quick duel against whoever is waiting, with a rematch
- The Daily Floor: nine questions a day, the same for everybody, with a result to share
- Party mode: the studio on your TV, and everybody plays on their phone
- A hidden Golden Square, category swaps, an announcer and a crowd, like on the show
- Out of the game? Answer along with the next duels for points
- 200 categories: photos, close-ups, emojis, missing words, connections and more
- Say your answers out loud, like on the show, or type them
- One 3D TV studio, from the lobby to the final
- No accounts. Type a name and play

## How to play

1. **Pick a category.** You stand on the floor and defend it.
2. **Your square turns yellow? You're up.** Challenge a neighbor and duel in their category.
3. **You each get 45 seconds.** A right answer stops your clock and starts your rival's. Passing costs 3 seconds.
4. **Out of time means out of the game.** The winner takes your squares. Own the whole floor to win.

| Pick your category | Challenge a neighbor |
|---|---|
| ![The lobby, with the players on the floor and the list of categories](docs/screenshots/lobby.png) | ![Your yellow square, with the neighbors you can challenge lit up](docs/screenshots/pick.png) |

![The home screen, where you choose a name and a color](docs/screenshots/home.png)

## Run it

Needs Node 24 or newer.

```
npm install
npm run images    # downloads the photos and makes them small, only needed once
npm run build     # builds the page
npm start         # play at http://localhost:3000
```

`npm run images` uses [ImageMagick](https://imagemagick.org) to make the photos small, so they load fast and cost little traffic.
It works without, but then some photos are 4 MB. Installed it later? Run `npm run images` again and restart the server.

Answering out loud works in Chrome, Edge and Safari. In Firefox you can type.

### Play with friends

On the same network, share the "On your own network" address that `npm start` prints. Playing over the
internet needs a server with `https`, which browsers also require for the microphone.

## Work on it

While working on the page, run `npm run dev` and `npm run dev:web` in two terminals and open the address the second one prints.

- `npm test` checks the rules and plays whole games against the real server, `npm run check` checks the types. Both work without the photos
- `npm run lint` looks for sloppy code and common mistakes

Built with TypeScript, React, three.js, WebSockets and SQLite.

- [How the backend works](docs/ARCHITECTURE.md)
- [Building the frontend](docs/FRONTEND.md)
