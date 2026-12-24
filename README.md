# NotTheFloor

A browser game based on the TV show The Floor. Pick your expert category, duel your neighbors, take over the floor.

Needs Node 24 or newer.

```
npm install
npm run images    # only if backend/content/images is empty
npm run build     # builds the page
npm start         # play at http://localhost:3000
```

To play with friends on the same network, share the "On your own network" address that `npm start` prints. Playing over the
internet needs a server with `https`, which browsers also require for the microphone.

While working on the page, run `npm run dev` and `npm run dev:web` in two terminals and open the address the second one prints.

- `npm test` plays whole games against the real server, `npm run check` checks the types
- [How the backend works](docs/ARCHITECTURE.md)
- [Building the frontend](docs/FRONTEND.md)
