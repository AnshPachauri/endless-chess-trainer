<p align="center"><img src="docs/icon.svg" width="88" alt=""></p>
<h1 align="center">Endless Chess</h1>
<p align="center">Learn why a move is good, then prove it against a real person.</p>
<p align="center">
  <a href="https://endless-chess-trainer.vercel.app"><b>Open the site</b></a> ·
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-yourself">Run it yourself</a>
</p>

![A reviewed game: move labels, the evaluation bar, three engine lines and the reason a move is brilliant](docs/review.webp)

Endless Chess is a free training site that runs in the browser: rated puzzles, game review, opening lessons, a coached bot, endgame practice and 1v1 games. No account is needed to start. Signing in saves progress across devices and unlocks rated games.

## Features

### Game review

Paste any finished game, or pick one from your chess.com username. Every move gets a label from brilliant to blunder, with an evaluation bar, a graph of the game and three full engine lines. The coach says what each move does and, after a mistake, what went wrong and what was better. The screenshot above is move 10 of Morphy's Opera Game.

The analysis board does the same for any position you set up.

### 1v1 games

Send a link or look for an opponent. Games run from 1 to 30 minutes a side, with draw offers, resignation and rematches. The coach and engine pages are closed in that tab while you play.

![A live 1v1 game with both clocks and ratings](docs/online-game.webp)

### Puzzle battles

Both players get the same puzzles, which get harder as they go. Three wrong moves and you are out. The most solved wins.

![A puzzle battle in progress, with both scores](docs/puzzle-battle.webp)

Signed-in players have separate bullet, blitz, rapid and battle ratings, each with its own leaderboard.

### Puzzles

24,595 puzzles from the Lichess database, picked around your rating, a range or a theme. The ones you miss come back later. **Rush** is the timed version.

![A rated puzzle](docs/puzzles.webp)

### Openings

Search for an opening and see what each reply leads to, with the number of known lines behind it. Then play it as a step-by-step lesson that explains the moves.

![The Queen's Gambit page, showing the defences each black reply opens](docs/openings.webp)

### Play the coach

Play a bot at the strength you choose. Make your own move first, then compare it with the top three and the reason for each.

![The coach showing three good moves with arrows and reasons](docs/coach.webp)

### Endgames and vision

Play basic mates and pawn endings out against the engine, and drill square names until the board is second nature.

![A king and pawn ending with the best move shown](docs/endgames.webp)

### A coach that talks

Turn on the coach voice to hear the reasons spoken in Review, Openings, Puzzles, Endgames and coach games. The speech is made on your own device. It is off by default, and the first use downloads about 100 MB.

### On a phone

<p>
  <img src="docs/mobile-review.webp" width="300" alt="Game review on a phone">
  &nbsp;&nbsp;
  <img src="docs/mobile-puzzles.webp" width="300" alt="A puzzle on a phone">
</p>

## How it works

```mermaid
flowchart LR
  subgraph Browser
    UI[Plain JavaScript app]
    SF[Stockfish 19 lite<br>WebAssembly worker]
    TTS[Kokoro voice<br>WebAssembly worker]
    UI <--> SF
    UI <--> TTS
  end
  UI <--> ACC[api/account.js<br>accounts, progress]
  UI <--> MATCH[api/match.js<br>games, clocks, ratings]
  UI --> CC[chess.com public data]
  ACC <--> DB[(Postgres)]
  MATCH <--> DB
```

- **No AI API calls.** Analysis is Stockfish and the explanations are rules written over the board position, so there is no per-use cost.
- **The server is the referee.** It checks every move and keeps the clocks. Browsers poll about once a second for the other side's move.
- **Two requests cannot overwrite each other.** Each match carries a version number, and a write goes through only if that number has not changed. Whoever loses the race reads again and retries.
- **A result counts once.** The result and both Elo updates are saved in one database transaction.
- **Fair clocks on slow networks.** Your clock starts when your browser receives the move, at most two seconds after it was played.
- **Builds are pinned.** The build downloads the engine and voice files at fixed versions and stops if a checksum differs.

**Known limits:** there is no cheat detection, and puzzle battle scores are reported by the player's browser, so ratings suit friendly play.

## Run it yourself

You need Node.js 20 or newer, Python 3, a Postgres database and the Vercel CLI.

```sh
git clone https://github.com/AnshPachauri/endless-chess-trainer.git
cd endless-chess-trainer
npm install
export DATABASE_URL="postgres://..."   # tables are created on first use
npx vercel dev
```

Without `DATABASE_URL`, everything except accounts and online play still works. Keep that address out of the repository.

After changing a file in `web/`, run `python3 sums.py` and then `npm run build`. The finished site is written to `dist/`.

| Path | What is in it |
| --- | --- |
| `web/` | The app, one file per area |
| `api/` | The two server functions |
| `build.mjs` | Joins the areas and fetches the puzzles, engine and voice files |
| `online.mjs`, `icon.mjs` | Add online play and the site icon |
| `sums.py` | Refreshes the checksums after an edit |

## Credits

Designed and developed by **Ansh Pachauri**.

Built with [Stockfish 19 lite](https://github.com/nmrugg/stockfish.js) (GPL v3), [chess.js](https://github.com/jhlywa/chess.js) (BSD 2-Clause), [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) and eSpeak NG (GPL v3). Puzzles and opening names come from [Lichess](https://lichess.org) (CC0). Pieces are by Cburnett ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)).

Not made or endorsed by chess.com. Names in the screenshots are test accounts.
