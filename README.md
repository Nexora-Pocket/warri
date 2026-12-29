# Warri by Saltgrape

A free warri game for Antigua: play the computer, a friend on the same screen, or someone live online. No sign-up, no ads, not for sale.

- `js/engine.js`: the rules of play. Change local house rules here only
- `js/app.js`: the board and local games. `js/cpu.js`: the computer player
- `js/online.js`: names, matching, invites and live games. Limits are at the top: 50 people at a time, 5 minutes a move
- `js/chat.js`: the open chat. Blocked words are in `js/config.js`
- `js/backend.js`: Firebase, plus a demo that needs no account
- `database.rules.json`: who may read and write what. The 50-player limit is enforced here too, so change both together
- `vendor/`: Firebase JS SDK 13.5.1 by Google, Apache License 2.0

## Try it before Firebase is set up

Run `python3 -m http.server` in this folder and open `http://localhost:8000/?demo` in two tabs of one browser.

## Turning on online play

1. In the [Firebase console](https://console.firebase.google.com), create a project on the free Spark plan. Analytics is not needed.
2. Authentication: turn on the **Anonymous** provider. Players never see it; it gives each browser a random ID.
3. Realtime Database: create it in locked mode. In its Rules tab, paste `database.rules.json` and publish.
4. Project settings: add a web app and copy its `firebaseConfig` values into `js/config.js`. It must include `databaseURL`.

Never put a service account key in this repository.

## Looking after the chat

In the Firebase console, under Realtime Database, Data:

- Delete a message: remove it under `chat`
- Ban someone: copy the `uid` from their message and add `banned/<uid>` = `true`. They can come back with a new ID by clearing their browser
- Close the chat: add `settings/chatOff` = `true`. Games carry on

## Going public

GitHub Pages on the free plan needs a public repository. Make it public only when Shawn approves, then turn on Pages from `main`.

## Limits worth knowing

The database checks whose turn it is and that only one move is added at a time. Each player's own page checks that the move is legal and stops the game if it is not.

## Tests

`npm install`, `pip install playwright`, then `npm test`. This plays 3,000 random games, runs two players through everything, and checks every write and a list of cheats against the security rules.

## Ownership and safety

Copyright 2026 Shawn McLaren. The code is public so GitHub can host it, but no licence is given to copy or reuse it. `vendor/` belongs to Google under its own licence.

- `main` cannot be deleted or force-pushed
- The page only runs its own scripts and only talks to Firebase and Google Fonts (see the Content-Security-Policy in `index.html`)
- Found a security problem? Write to info@nexorapocket.com. Please do not post it publicly
- `noindex` keeps the test version out of search engines. Remove that tag from both pages at launch
