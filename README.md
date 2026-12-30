# scribble.in: drawing and guessing game with Hinglish

[![Play now](https://img.shields.io/badge/%E2%96%B6%20Play%20now-scribble--hinglish.onrender.com-53e237?style=for-the-badge)](https://scribble-hinglish.onrender.com)

[![CI](https://github.com/itisDeepak/scribble-hinglish/actions/workflows/ci.yml/badge.svg)](https://github.com/itisDeepak/scribble-hinglish/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/website?url=https%3A%2F%2Fscribble-hinglish.onrender.com%2Fapi%2Flanguages&label=live%20site)](https://scribble-hinglish.onrender.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)

A free, real-time multiplayer drawing and guessing game modeled on skribbl.io. One player draws a word while everyone else races to guess it in the chat. This version adds a language that the original game doesn't have: **Hinglish**, which is Hindi words written in English letters, such as *chai*, *jugaad*, *golgappa*, *rickshaw*, and *mehendi*.

## 🎮 Play

Open **<https://scribble-hinglish.onrender.com>** in any browser on desktop or mobile. There's nothing to install or sign up for.

* **Quick game:** enter a name, pick **English** or **Hinglish**, and select **Play!** You join a public room for that language, and the game starts as soon as a second player arrives.
* **With friends:** select **Create Private Room**, choose your settings, select **🔗 Invite** to copy the link, send it to your friends, and then select **Start!**

> [!NOTE]
> The game runs on Render's free plan. If nobody has played for a while, the first visit can take up to a minute to load while the server wakes up.

![Home screen](docs/screenshots/home.png)

## 📸 Screenshots

| Private room settings | Choosing a word |
|---|---|
| ![Lobby with game settings](docs/screenshots/lobby.png) | ![Word choices for the drawer](docs/screenshots/choose-word.png) |
| **Drawing** | **Guessing with hints** |
| ![Drawer view with tools](docs/screenshots/drawing.png) | ![Guesser view with a hint and chat](docs/screenshots/guessing.png) |
| **End of a turn** | **On mobile** |
| ![Turn results with points](docs/screenshots/turn-result.png) | <img src="docs/screenshots/mobile.png" alt="Mobile layout" width="260"> |

## ✨ Features

* Home screen with a name field, language picker, and avatar customizer (color, eyes, mouth, and randomize).
* **Public rooms** grouped by language that start automatically once two players are in.
* **Private rooms** with settings for players (2-20), language, draw time, rounds, word count, hints, and custom words. You can also turn on "custom words only." Friends join through the invite link.
* Choose 1 of N words. If you don't pick within 15 seconds, a word is chosen for you.
* Drawing tools: a 26-color palette, 5 brush sizes, brush, flood fill, undo, and clear. Hotkeys are `B`, `F`, `U`/`Ctrl+Z`, and `C`.
* A live hint shows `_ _ _ _` with word lengths, and letters are revealed over time.
* Players who guess the word turn green. Messages from players who already guessed are only shown to the drawer and other guessers. A "'xyz' is close!" message appears for near misses.
* Points are based on how fast you guess, and the drawer earns points for each correct guess. Each turn ends with a results screen, and the game ends with a podium.
* Like or dislike the current drawing, votekick a player, let the owner kick a player, and mute players locally.
* Sound effects, a volume setting, and a responsive layout for mobile.

### ☕ Hinglish

* The list has 430+ Hinglish words and phrases covering food, household items, animals, festivals, games, places, and desi phrases. See [words/hinglish.js](words/hinglish.js).
* Each word uses its most common spelling, and **guesses must match it exactly**, the same as in English. `chai` is correct but `chay` isn't. Only letter case and extra spaces are ignored. A guess that's one letter off shows a private "'chay' is close!" hint but scores nothing.

To add words, edit [words/hinglish.js](words/hinglish.js) and open a pull request.

### 🏆 Scoring

Scoring follows skribbl.io:

* **Guessers** score more for guessing early. The faster and earlier you guess, the more points you get, from about 500 down to a minimum of 50.
* **The drawer** gets a small share of every correct guess: 15% of the guesser's points plus 25. A single guess is worth much more to the guesser than to the drawer, but the drawer's total grows with the number of players who guess.
* If nobody guesses the word, nobody scores.

## 💻 Run locally

Requires Node.js 20 or later.

```powershell
git clone https://github.com/itisDeepak/scribble-hinglish.git
cd scribble-hinglish
npm install
npm start
```

Open <http://localhost:3000>. To play with friends on the same network, share `http://<your-ip>:3000`. Set the `PORT` environment variable to use a different port.

Run the tests with:

```powershell
npm test
```

The same tests run on GitHub Actions for every push and pull request. When they pass on `main`, the workflow also redeploys the live site.

## 🚀 Deployment

The live site runs on [Render](https://render.com) from the [render.yaml](render.yaml) blueprint. Render installs dependencies with `npm ci --omit=dev`, starts the app with `npm start`, and checks `/api/languages` to confirm it's healthy.

To deploy your own copy:

1. Fork this repository.
2. In the [Render dashboard](https://dashboard.render.com), select **New** > **Blueprint** and connect your fork.
3. Select **Deploy Blueprint**.

When Render is connected through its GitHub integration, it redeploys automatically on every push to `main`. If the service was created from a public repository URL instead, the [CI workflow](.github/workflows/ci.yml) redeploys it after the tests pass:

1. In Render, open the service and go to **Settings** > **Deploy Hook**, then copy the URL.
2. In GitHub, go to **Settings** > **Secrets and variables** > **Actions** and add a repository secret named `RENDER_DEPLOY_HOOK` with that URL.

Without the secret, the deploy step is skipped and you can redeploy from Render with **Manual Deploy** > **Deploy latest commit**.

**Keeping it awake:** a free Render service sleeps after 15 minutes without traffic. The live site is kept awake by a [cron-job.org](https://cron-job.org) job that requests `https://scribble-hinglish.onrender.com/api/languages` every 10 minutes. Game rooms are held in memory, so they're cleared whenever the service restarts or redeploys.

## 🗂️ Project layout

| Path | Purpose |
|------|---------|
| `server.js` | Express and Socket.IO server with room matchmaking |
| `lib/room.js` | Game state machine for the lobby, rounds, turns, hints, scoring, and kicks |
| `lib/guess.js` | Exact guess matching and close-guess detection |
| `words/` | English and Hinglish word lists |
| `public/` | Client UI: HTML, CSS, canvas drawing, and procedurally drawn avatars |
| `tests/` | Unit tests and end-to-end multiplayer tests |
| `render.yaml` | Render deployment blueprint |

## 📄 License

[MIT](LICENSE)

> This is a fan-made game modeled on skribbl.io's gameplay. All artwork, avatars, and branding are original. No assets from skribbl.io are used.
