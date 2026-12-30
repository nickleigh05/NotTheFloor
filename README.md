# NotTheFloor

A browser game based on the TV show The Floor. Pick your expert category, duel your neighbors, take over the floor.

![Two players at the podium in a duel, with the question on the giant screen](docs/screenshots/duel.png)

- Play against bots, friends, or strangers in a public room, on a floor of 4, 9, 16 or 25 squares
- 1 on 1: one quick duel against whoever is waiting, with a rematch
- The Daily Floor: nine questions a day, the same for everybody, with a result to share
- Party mode: the studio on your TV, and everybody plays on their phone
- A hidden Golden Square, category swaps, an announcer and a crowd, like on the show
- Out of the game? Answer along with the next duels for points
- 220 categories: photos, close-ups, emojis, missing words, connections and more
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

**On the same wifi:** share the "On your own network" address that `npm start` prints. You can only type there,
because browsers don't allow the microphone without `https`.

**Over the internet, for a test:** until the game has its own address, a free [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
gives it a temporary one with `https`, so the microphone works too. Install `cloudflared`, then use two terminals, both in the project folder.

Terminal 1, the game:

```
npm install
npm run images
npm run build
HOST=127.0.0.1 npm start
```

Leave it running. When it says "NotTheFloor is running", open terminal 2, the tunnel:

```
cloudflared tunnel --url http://localhost:3000
```

Leave that running too. It prints a `https://....trycloudflare.com` address, that is the one to share.

- **Wait about 30 seconds before you open the address.** Too early, and your browser may remember for a few minutes that it doesn't exist. A private window helps then.
- Next time you only need the last command of terminal 1, and terminal 2. The first three are for the first time and after an update.
- You get a new address every time you start the tunnel, and the old one stops working.
- It is made for testing and stops at 200 connections. To show the game to the world, see [Putting the game online](docs/HOSTING.md).
- Restarting only the game keeps the address, but ends the games that are being played.

To play on the same wifi as well, leave out `HOST=127.0.0.1`.

### After an update

Stop the server with Ctrl+C, then:

```
git pull
npm install
npm run images    # only downloads photos that are new
npm run build
npm start
```

### Settings

Put them in front of `npm start`, like `PORT=4000 npm start`.

| Setting | What it does |
|---|---|
| `PORT` | The port, normally 3000. Use the same one for the tunnel |
| `HOST` | `127.0.0.1` = only this computer and the tunnel can reach the game |
| `DAILY_TRAFFIC_GB` | The game pauses until midnight UTC after sending this much in a day, normally 50 |

## Work on it

While working on the page, run `npm run dev` and `npm run dev:web` in two terminals and open the address the second one prints.

- `npm test` checks the rules and plays whole games against the real server, `npm run check` checks the types. Both work without the photos
- `npm run lint` looks for sloppy code and common mistakes

Built with TypeScript, React, three.js, WebSockets and SQLite.

- [Putting the game online](docs/HOSTING.md)
- [How the backend works](docs/ARCHITECTURE.md)
- [Building the frontend](docs/FRONTEND.md)
