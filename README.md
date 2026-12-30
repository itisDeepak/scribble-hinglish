# scribble.in: drawing and guessing game with Hinglish

A real-time multiplayer drawing and guessing game modeled on skribbl.io. One player draws a word while everyone else races to guess it in the chat. This version adds a language that the original game doesn't have: **Hinglish**, which is Hindi words written in English letters, such as *chai*, *jugaad*, *golgappa*, *rickshaw*, and *mehendi*.

## Features

* Home screen with a name field, language picker, and avatar customizer (color, eyes, mouth, and randomize).
* **Play!** puts you in a public room for the language you picked. The game starts automatically once two players are in.
* **Create Private Room** opens a lobby with settings for players (2-20), language, draw time, rounds, word count, hints, and custom words. You can also turn on "custom words only." Share the **Invite** link so friends can join.
* Choose 1 of N words. If you don't pick within 15 seconds, a word is chosen for you.
* Drawing tools: a 26-color palette, 5 brush sizes, brush, flood fill, undo, and clear. Hotkeys are `B`, `F`, `U`/`Ctrl+Z`, and `C`.
* A live hint shows `_ _ _ _` with word lengths, and letters are revealed over time.
* Players who guess the word turn green. Messages from players who already guessed are only shown to the drawer and other guessers. A "'xyz' is close!" message appears for near misses.
* Points are based on how fast you guess, and the drawer earns points for each correct guess. Each turn ends with a results screen, and the game ends with a podium.
* Like or dislike the current drawing, votekick a player, let the owner kick a player, and mute players locally.
* Sound effects, a volume setting, and a responsive layout for mobile.

### Hinglish

* The list has 430+ Hinglish words and phrases covering food, household items, animals, festivals, games, places, and desi phrases. See [words/hinglish.js](words/hinglish.js).
* Spelling is flexible. `paani`, `pani`, and `panni` all match, as do `cheeni` and `chini`, and `kabootar` and `kabutar`. Doubled letters, `ee`/`i`, `oo`/`u`, `w`/`v`, `z`/`j`, and `ph`/`f` are treated as the same.
* A word can list alternate answers with `|`, for example `golgappa|pani puri|puchka`. Custom words support this too, for example `chai|chay`.

## Run it

Requires Node.js 18 or later.

```powershell
npm install
npm start
```

Open <http://localhost:3000>. To play with friends on the same network, share `http://<your-ip>:3000`. Set the `PORT` environment variable to use a different port.

## Deploy on Render

The repository includes a [render.yaml](render.yaml) blueprint.

1. In the [Render dashboard](https://dashboard.render.com), select **New** > **Blueprint**.
2. Connect this GitHub repository and select **Apply**.

Render builds with `npm ci --omit=dev`, starts with `npm start`, and redeploys on every push to `main`. On the free plan the service sleeps after about 15 minutes without traffic, so the first visit after that takes 30-60 seconds to load. Game rooms are held in memory and reset when the service restarts.

## Test

```powershell
npm test
```

## Project layout

| Path | Purpose |
|------|---------|
| `server.js` | Express and Socket.IO server with room matchmaking |
| `lib/room.js` | Game state machine for the lobby, rounds, turns, hints, scoring, and kicks |
| `lib/guess.js` | Guess matching, Hinglish spelling normalization, and close-guess detection |
| `words/` | English and Hinglish word lists |
| `public/` | Client UI: HTML, CSS, canvas drawing, and procedurally drawn avatars |

> This is a fan-made game modeled on skribbl.io's gameplay. All artwork, avatars, and branding are original. No assets from skribbl.io are used.
