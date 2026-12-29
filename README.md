# Endless Chess

A chess training site: https://endless-chess-trainer.vercel.app

## What it does

- **Puzzles and Rush:** 24,595 rated puzzles from the Lichess database, picked around your rating
- **Play online:** 1v1 games with a clock and 1v1 puzzle battles, by invite link or quick match, with ratings and a leaderboard for signed-in players
- **Play coach:** a bot that can show the top three moves and the reasons behind them
- **Review:** move labels, evaluation bar and full engine lines for any finished game, plus an analysis board
- **Openings, Endgames, Vision:** a searchable opening tree with lessons, endgame practice and board drills
- **Coach voice:** optional spoken commentary made on the user's own device
- **Accounts:** progress saved across devices, and live ratings from a chess.com username

## How it is built

- Plain JavaScript modules in the browser, with no framework
- Stockfish 19 lite (WebAssembly) and the Kokoro voice model run in the browser, so there are no AI API calls
- Two serverless functions on Vercel with a Postgres database: `api/account.js` (accounts and saved progress) and `api/match.js` (online games, clocks and ratings)
- The server checks every move and keeps the clocks. Browsers ask for news about once a second, and version numbers on each match stop two requests from overwriting each other

| Path | What is in it |
| --- | --- |
| `web/` | The app's own code, one file per area |
| `api/` | Server functions |
| `build.mjs` | Puts the areas together, downloads the puzzles, engine and voice parts, and checks them by hash |
| `online.mjs`, `icon.mjs` | Add the Play online page and the site icon |
| `sums.py` | Updates the hashes in the build files after a change in `web/` |

## Run it

Needs Node.js 20 or newer, Python 3 and the Vercel CLI.

```sh
npm install
export DATABASE_URL="postgres://..."   # any Postgres database; tables are created on first use
npx vercel dev
```

After changing a file in `web/`, run `python3 sums.py`, then `npm run build`. The site is written to `dist/`.

Without `DATABASE_URL` everything works except accounts and online play. Never commit the database address.

## Credits

Designed and developed by Ansh Pachauri.

Stockfish 19 lite (GPL v3), chess.js (BSD 2-Clause), puzzles and opening names from Lichess (CC0), pieces by Cburnett (CC BY-SA 3.0), Kokoro (Apache 2.0), eSpeak NG (GPL v3). Not made or endorsed by chess.com.
