# Warri by Saltgrape

A free warri game for Antigua: play the computer, a friend on the same screen, or someone live online. Not for sale, no ads, no chat.

- `js/engine.js`: the rules of play. Change local house rules here only
- `js/app.js`: the board and local games. `js/cpu.js`: the computer player
- `js/online.js`: sign-in, matching, invites and live games. Limits are at the top: 50 players, 5 minutes a move
- `js/backend.js`: Firebase, plus a demo that needs no account
- `database.rules.json`: who may read and write what. The 50-player limit is enforced here too, so change both together
- `vendor/`: Firebase JS SDK 13.5.1 by Google, Apache License 2.0

## Try it before Firebase is set up

Run `python3 -m http.server` in this folder and open `http://localhost:8000/?demo` in two tabs of one browser.

## Turning on online play

1. In the [Firebase console](https://console.firebase.google.com), create a project on the free Spark plan. Analytics is not needed.
2. Authentication: turn on Google sign-in.
3. Realtime Database: create it in locked mode. In its Rules tab, paste `database.rules.json` and publish.
4. Project settings: add a web app and copy its `firebaseConfig` values into `js/config.js`. It must include `databaseURL`.
5. Authentication, Settings, Authorized domains: add `nexora-pocket.github.io`.

Never put a service account key in this repository.

## Going public

GitHub Pages on the free plan needs a public repository. Make it public only when Shawn approves, then turn on Pages from `main`.

## Limits worth knowing

The database checks whose turn it is and that only one move is added at a time. Each player's own page checks that the move is legal and stops the game if it is not.

## Tests

`npm install`, `pip install playwright`, then `npm test`. This plays 3,000 random games, runs two players through everything, and checks every write and a list of cheats against the security rules.
