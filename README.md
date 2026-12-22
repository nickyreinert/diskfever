# Disk Fever

A retro match-3 game inside an overheating PC from 1992. Play it at https://diskfever.nickyreinert.de/

Plain JavaScript modules, no build step, no dependencies. The game is saved in the browser and works offline.

## Run locally

    python3 -m http.server

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block modules on `file://`.

## Daily level

`#daily` opens the level of the day. Board and cards come from the date, so everybody plays the same one. It has its own saved game.

## Puzzle book

`#puzzles` opens the puzzle book: numbered puzzles, the same for everybody, without an end. It is in the menu from level 27 on and has its own saved game. `#god-puzzles` opens it for testing with all puzzles unlocked.

Every tenth puzzle is a harder master puzzle. New twists start at 11 (bolted blocks), 21 (tilted), 31 (locks), 41 (off switches) and 51 (read heads). The number decides the puzzle, so changes to `js/book.js` or `js/puzzle.js` give everybody other puzzles.

## God mode

Add `#god` to the address to test: jump to any level or feature, win, crash, set heat and energy. It has its own saved game, so real progress is never touched.

## Check the difficulty

    sh test/curve.sh 30 0.4

A bot plays the generated levels and prints its success rate per level. The second number is how often it makes a random move. It also builds in the workshop; `SHOP=0` in front of the command closes the workshop for comparison.

With `ONLY=65,75` in front it plays just these levels and counts all others as won.

`node test/combos.js` checks every card combo, `node test/cable.js` the coax cable. `node test/late.js` checks everything new from level 61 on, including the three parts of the last boss.

`node test/tiles.js` checks the tiles of every world, the first level of each new one and all abilities.

`node test/workshop.js` checks the workshop: sand, costs, every stage, old saves and save codes.

`node test/awards.js` checks the achievements, the save codes and when the closing scene shows.

`node test/puzzle.js` proves that the generated puzzles can be solved, compares solver and engine, and prints a difficulty table of the puzzle book and how long the puzzles take to build. `node test/minis.js` does the same for the mini-games.

## Files

- `js/engine.js`: rules. No display, no sound. `FROM` sets the level where each feature unlocks.
- `js/levels.js`: level generator
- `js/worlds.js`: the worlds: name of the place, its tiles, and which ones are new there. `js/themes.js` passes this table on.
- `js/defrag.js`, `js/scan.js`, `js/chain.js`: rules, generators and solvers of the mini-games Defrag, Sector scan and Daisy Chain, collected in `js/minis.js`. `js/table.js` draws them, `js/minigame.js` handles input.
- `js/puzzle.js`: builds and solves the boards of the puzzle bonus game and the puzzle book
- `js/book.js`: puzzle book: plan for each number, twists, notes of the player
- `js/cards.js`: expansion cards (perks)
- `js/progress.js`: saved game and save codes
- `js/workshop.js`: the workshop, from sand to robot: stages, costs, stock
- `js/awards.js`: achievements
- `js/guide.js`: Atto, the helper
- `js/themes.js`: colours, border and jingle of each sector
- `js/view.js`, `js/boom.js`, `js/duel.js`, `js/sprites.js`, `js/audio.js`: board, explosions, pixel art, sound
- `sw.js`: offline mode. Add new game files to its list.

Fonts: Jersey 10 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
