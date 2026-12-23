# Pfotentrubel

A match-3 game in German for children from about 7: dogs, cats and rabbits walk to an animal party. This branch (`tiere`) is a sister of Disk Fever on `main` with the same rules, but its own world. The concept and the full mapping are in [KONZEPT.md](KONZEPT.md) (German).

Plain JavaScript modules, no build step, no dependencies. The game is saved in the browser and works offline. It collects no data and links to nothing.

## Run locally

    python3 -m http.server

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block modules on `file://`.

## Hidden pages

`#daily` level of the day, `#puzzles` puzzle book, `#god` test mode with any level, `#god-puzzles` puzzle book with everything open.

## Rules from main

File names, ids and `FROM` keys are the same as on `main`, so `git merge main` brings rule fixes over. What differs: texts, pictures, sounds, colours, `GENTLE`, `RELIEF` and `BACKUPS`. Code names such as `heat`, `FAN` or `boss` are the ones from `main`; KONZEPT.md says what they are here.

## Saves

`localStorage` keys start with `pfotentrubel.`, save codes with `PFOTEN1.`, caches with `pfotentrubel-`. Nothing is shared with Disk Fever.

## Tests

    for t in test/*.js; do node $t; done

`node test/human.js 5,10,20` measures tries per level, `KIND=1` in front plays like a younger child. `node test/bot.js 20 40` plays whole runs.
