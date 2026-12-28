# Pwned

A retro match-3 game. Get in from outside, over the ISDN line, and take over a PC of the nineties, all the way to its monitor. Play it at https://pwned.institut-fdh.de/

Plain JavaScript modules, no build step, no dependencies. The game is saved in the browser and works offline.

## Run locally

    python3 -m http.server

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block modules on `file://`.

## The story

Ten places with ten levels each. The bosses are the good ones: security programs, and the admin at the end.

| Levels | Place | New there |
| --- | --- | --- |
| 1 to 10 | ISDN line | the basics, first boss |
| 11 to 20 | Network card | patch cables (free swap), firewalls |
| 21 to 30 | Mainboard | worms (copy the swapped tile) |
| 31 to 40 | Sound card | virus scanners, speakers |
| 41 to 50 | Hard disk | wildcards, SCSI cable |
| 51 to 60 | Keyboard | pause keys, Esc keys |
| 61 to 70 | Mouse | log files, mice (drag a whole line), burning tiles |
| 71 to 80 | Graphics card | driver CD, frame buffers, mirrored screen, warnings |
| 81 to 90 | Printer | duplex, double locks, turning gravity |
| 91 to 100 | Monitor | vents, monitors, the admin |

Some keys in the code are older than the story: `virus` is a scanner, `mail` a log file, `isdn` duplex printing, `pipe` the vents, `tab` the Esc key.

## Mouse

Matching three mice gives a line drag, up to two can be kept. Tap the mouse below the board, then drag a whole row or column: what leaves on one side comes back on the other. It costs no move and no heat. A line with a lock, a window or anything else that is stuck does not move. Levels with mice want more and run warmer to make up for it, see `mice` in `js/levels.js`.

## Level card

Story mode is a much easier game next to the full one, arcade mode. New players pick one in front of the first board, whoever plays already is asked once by Atto at the start of the next boss fight, and the settings have a switch. In story mode the PC heats up half as much, firewalls have one layer, and none of the `HAZARDS` in `js/levels.js` come up: tilting gravity, burning tiles, padlocks, scanners, log files, warning windows, power cuts, hot swaps, quantum blocks, SCSI cables. Nothing keeps the player from swapping tiles. All bosses are there, with half the energy, and they only heat the PC and drain energy, half as strong (`MILD` in `js/engine.js`). The map stays the same, a node without its new trouble is like any other (`tuned()` in `js/map.js`). The mode is in the log (`{ story: 1 }`), so a replay is played as the level was, a link to a board carries the mode, and the statistics and Compare count the levels won in each (`wonIn()`). A level without a move changes at once, any other with the next board. Daily level, puzzles and challenges stay as they are.

Three gimmicks can be turned off in the settings under Extras (`GIMMICKS` in `js/log.js`): new tiles from below, power cuts and mini-games. The level stays the same otherwise: tiles come from above, gravity turns past the bottom, the light stays on, and instead of a bonus game there is a normal level with the same reward, which can crash like any other. Atto asks once for each, at the start of the first level that has it (`OFFERS` in `js/guide.js`), and both answers are in the log (`{ below: 0 }` or `1`), so replays and links work as in story mode. A shared board keeps the rules it was shared with. Daily level and challenges stay as they are.

Tired defense: every crash in a level takes 3 % off the heat of the next try, also in boss fights and after a fall back to the save point. Winning the level ends it. A slider in the settings goes from off to 10 %, the first level that needs a third try points it out, and the statistics count how often it helped. All of it comes from the log, see `failed` and `tired` in `js/progress.js`.

Every level is described by the same four rows: goal, heat, rules, reward. Red entries make it harder, green ones help. On the map a tap on an entry explains it. Before a level with a special rule, or with more or less heat than usual, the card opens with all explanations, but only on the way in from the map (and in the daily level), and not where Atto explains the level. The menu shows it at any time (Level card).

## Start of a level

What the cards add to a level (special tiles, wildcards, a magnet, free swaps, double moves, energy, holes in the firewall) is installed in front of the player before the first move, one card after the other. A tap skips it. `gifts()` in `js/cards.js` reads it from the new board.

## Cards

A card on every even level up to 100, and a slot for one more kind per boss. Most cards have no highest rank: after rank 2 or 3 each rank adds less, but there always is one (`grade`, `lucky` and `chill` in `js/engine.js`). Only cards with nothing left to give have a `max` in `js/cards.js`, and the game says so. One of three offers is an upgrade, two once all slots are full. A player who puts everything into one card wins less than one who spreads the ranks.

Energy stops at 20. Only the Battery pack makes room for more, 5 with each of its first three ranks (`capacity()` in `js/engine.js`). Without that end, a player with nothing but battery packs won level 50 as often as one who spreads the ranks.

## The map

From level 6 on, a map of the office shows between two levels. Each world is a place in it, a small maze with ten numbers. One main way leads to the boss. From level 11 on it has branches, but only where a level brings nothing new. Bosses, bonus games and new features have no way around them.

- Long way and shortcut, two per world: the main way becomes three levels of the same difficulty (14a, 14b, 14c). A single, clearly hotter level (14) leads around them. The shortcut saves time, the long way brings more points and code. The card of the number comes on both.
- Dead ends, up to two per world: one extra level with something special in it, then back to where it branched off. A crash there costs no backup, so it never leads back to the save point: the player stands before the dead end again and can go another way (`back` in the log).

| Node | Level | Reward |
| --- | --- | --- |
| Normal | as usual | card on even levels, points, coins |
| Shortcut | clearly hotter and more to do, instead of three | like the last level of the long way |
| Overclocked | dead end, a bit harder | pick from 3 cards or extra coins |
| Repair shop | dead end | one backup back, but no coins and no cooling bonus |
| Trader | dead end | one deal for points: card rank, tool charge or coins |
| Mystery | dead end, unknown | cards, coins, tool charge, a backup or a trainer module |
| Bonus game | from level 7 on, every tenth, not in the world | tool charge, the first one a backup |

The map follows from the seed of the game, the way from the log. The log stores the choices, `leg` for the first two levels of a long way and `side` for a dead end, see `js/log.js`.

The Map button (or M) opens the map at any time. The level that runs stays as it is, Continue goes on with it. M or Escape closes the map. From the office and from another area Back first leads back to the area you are in. Every level that was won can be replayed from there: same board, cards and node as back then. A node beside the way, one that was not taken, can be played like any other level, with the rig of today and a best result of its own. Once it is won it can be replayed, too. The first win pays like any other level: points, coins and what lies in it (`late` in the log, `owing()` in `js/replay.js`). There is no tool charge then, coins or a card take its place. After that it brings coins only. Each level of a long way can be replayed on its own, also while the player is still on that way. After a replay the player can go on with the next level that was won, play the same or a random one, or return to the own game. Nodes ahead stay closed. A replay comes in two ways: as back then, or with the rig of today (`rigOn()` in `js/replay.js`): all cards, ranks and parts on the same node and goals, with Rewind in every level that has tools, and the AGI from level 19 on, where coins charge it. Each way keeps its own best results. The page after a replay compares all wins of the level since V2.125 (`noteRun()` in `js/data.js`), on this device only. During a replay the button at the bottom right of the map leads to the level of the real game. Going on with the real game parks the replay (`park()` in `js/replay.js`): it waits in `game.parked`, and Random replay in the game modes shows that it runs and leads back to it. There is room for one, so another replay asks first (`leaving()` in `js/main.js`). Score Maxxing is not parked, leaving it asks as well. A replay costs no backup and gives no points, cards or achievements. But the coins of a won replay go home once the workshop is open, so time spent in earlier levels makes the player stronger (`sentHome()` in `js/replay.js`). Only the best result per level is kept: fewest moves and lowest final heat. Below 30° is a clean win and gets a tick on the map. The running level waits meanwhile. Best results are part of the save code and are cleared by a new game. Levels won before this existed show no result, and their boards can differ from back then.

## Trainer modules

A module turns on one cheat for one level (`CHEATS` in `js/trainer.js`): IDDQD (no heat), IDKFA (free tools), IDCLIP (any swap is allowed, one that does not match blows up 3 by 3 tiles) or a boss that sleeps. They come from the attic, one for each boss from level 50 on, and from some mystery nodes. A win with one pays no cooling bonus and leaves no best result.

IDCLIP is about as strong as the free tools and weaker than no heat, measured with `test/human.js`. A blast around both tiles was too much against bosses.

From level 101 on there are no more cards to pick. The bosses still leave their modules, and the PC runs a tenth hotter for all the ranks in it.

## Act two: the server

Levels 101 to 115 (`SERVER` in `js/engine.js`) are one area with a map of its own: the front of a rack with 15 slots, from the bottom up. No choices on the way. What each level is about is fixed in `PLAN` in `js/levels.js`, the board still follows from the seed.

- Every level won is a CPU that mines 10 coins with every later win (`mining()` in `js/workshop.js`). Nothing is stored, it follows from the number of wins.
- The coins buy three more versions of the AGI: AGI 95 (420) runs twice per level, AGI 2000 (520) starts charged, AGI XP (650) runs as often as it is charged and cools 25° each time. They only show up from level 101 on. An average player has them all at about the end of the act.
- Power cut (from 102): only what the last two moves have lit is in the light, and a tap on a tile lights its surroundings (`S.lit`). The rules are the same in the dark. The mark of the AI only shows moves in the light.
- Quantum computer (from 108): five blocks stand in the way (`QUBIT` in `js/engine.js`). Nothing moves or breaks them and tiles fall past them, but a line can jump over one: two floppies, a block, one floppy are three in a row, across or down. No goal needs a block. It counts as a hazard and comes back in act three, never on mirrored boards. Measured on the same boards, five blocks cost the player of `test/human.js` about ten points of wins at the first try (49 % to 39 %). Blocks that break when a line jumps over them cost nothing.
- Hot swap (from 104): every four moves the marked row slides out and comes back with new tiles (`S.bay`). Log files, scanners and other special things in it stay.
- Level 115 is a boss, The BOFH. Then comes the closing scene in `js/hall.js`: an open-plan office drawn like the rooms of the old adventures. 50 PCs fall one after the other, each PC and each printer has a pace of its own, one printer jams, and the night watchman comes by. Only the printer in front can be heard.

## Act three: the world

From level 116 on (`WORLD` in `js/engine.js`) the map is the world with 30 regions (`js/world.js`). They can be taken in any order, one level each. Which level comes next only depends on the number of regions taken: bosses and mirrored boards keep their places, there are no bonus games any more, the region decides what the level is about.

- Every region is guarded with 1 to 3 points: a harder level, and more help afterwards. Its PCs then work for the player for good: less heat, more energy at the start or less to do (`WORTH`). The map shows it beforehand.
- The order follows from the log (`conquered()` in `js/map.js`): `{ node: k }` is the region. A save without a choice gets the first free one.
- No region is ever lost: every one is a save point. Without backups the player picks another region.
- Level 145 is a boss, The WOPR. The closing scene in `js/planet.js` shows the globe, where the regions fall in the order they were taken.
- After that every region can be infiltrated again, without an end. The levels keep getting harder.
- The coast lines come from Natural Earth (public domain), turned into 132 by 74 cells, minus six rows of empty sea.

## The screen

As soon as a level is won, Continue lies at the bottom right (`#onward`), also while a chain or a zip bomb still plays out. It ends the animation and goes on at once. The move is worked out before it is shown, so nothing is lost.

In the main game a window lies there instead (`#won`): the points, the coins on their way to the workshop, and two buttons, Score Maxxing on the left and Go on on the right. It comes with every level Score Maxxing is possible with, so not before the map and not after a bonus game or a mystery. A won replay ends with the same window, also of the levels before the map, only a shared board does not. One line explains Score Maxxing. After a win in the settings turns the window off and on.

In Sector scan a tap marks a sector and holding it opens it (`dig()` in `js/main.js`). Open and Mark swap the two, the right mouse button does the same as holding.

Screen time reminder (`js/agents.js`): a slider in the settings says after how many minutes of screen time it comes, 5 to 120, or never. A second one says how long a break has to be to start over. Both are 30 by default. A shorter break stops the clock once it lasts longer than five minutes, and closing the game changes nothing: the shift is in the storage. It looks different each time. Its left button closes the game, as far as the browser allows it: the installed app closes, a tab shows a last page. It waits for a quiet moment on the board, a clock stands still meanwhile, and it stays out of duels.

`#bonus` (Solder), `#defrag`, `#scan` and `#chain` play the mini-games on their own. Each has a button of its own under Game modes, once the main game has shown it, and a saved game of its own. Sector scan takes 5 to 10 columns and rows, three amounts of bad sectors, 1 to 5 tries, and upgrades that the main game does not have (`UPGRADES` in `js/scan.js`), to try them out. The other three offer the five sizes of the main game. Nothing goes back to the main game.

During play only what decides the next move is visible: goals or boss, heat, energy, board and tools. A long press on a tile (or a right click, or resting the mouse on an unusual tile) tells what it is and what lies on that cell. The workshop and the map are at the top right, music, menu and hint at the bottom. Next to the energy lies what waits to be used, and a tap explains it. A tip that does not fit beside these counters covers them for four seconds, then a paper clip brings it back. Everything else opens as a full screen (`#over`), and two rows are the same on each (`frame()` in `js/main.js`), dark like the first and the last row on the board. At the top, as on the board: the level, the points in the middle, and on the right at most one action of the page (Help, Compare, Share), the workshop with a bar for the next part (before level 19 the cards), and the map, or on the map the office. At the bottom: Back, on the start page to the board or to what comes before the next level, and at the right the button that goes on with the level (`going()`). The start page (`menu()` in `js/main.js`) and the page of every mode and every replay (`modePage()`) are of the same kind: what it is and what can be set on top, and the same lower part (`base()`) in which every button has its place: in the middle what only this game has (level card, restart, on the start page the game modes), below them statistics, help, settings. Then the bar. Lists of numbers get a minus and a plus (`steppers()`). Save code, new game, news and version are at the end of the settings, the achievements in the statistics. The list of game modes marks those with a game that still runs. At its top, Surprise me starts a random mode with random settings (`js/surprise.js`): not the daily level, which has only one try, not a duel, and not a mode with a game that still runs, unless all do: then it opens one of these. Random replay plays any level that was won again. Free play and the mini-games have a Surprise me of their own, which starts a new board at once; for a duel it only fills in the rules. Compare and Replay are explained once, at the button (`tell()`).

In the bar going on is always at the bottom right, also where there is no way back, and anything else lies above these two. Back is always at the bottom left and leads one view back: from the board to the menu, from a mode to the list of modes, from a replay to the start page. The start page is where everything leads back to, so it has no Back itself. The back gesture of the phone and Escape do the same (`goBack()`), and lead from the start page to the board if one is running. Only on the start page in a browser the gesture leaves the game, the installed app stays open. Where something has to be picked first nothing happens. Chrome reports both through a `CloseWatcher`, other browsers through an entry in the history.

The settings have five groups on one page: sound, display, game, time and extras. Music, effects, the speed of the animations (25 to 200 %) and how much shakes and sparks (motion, 0 to 100 %) are in the settings, which endless, time attack and free play open too. So are the margin between the tiles and the color, 75 % each. In front of the first board a small dialog asks for these two once (`chooseLook()` in `js/main.js`). The messages on the board that tell what a move did can be turned off there, too. A tap on one makes the rest of the move quiet (`hush()` in `js/view.js`), and after the third time the game asks once whether to turn them off (`offerSilence()` in `js/main.js`). A found 0day and what is no part of a move, like the name of a level, always shows. The clock in the header is always there: its MHz rise during chain reactions, and they follow the speed.

The workshop page shows the cards and the parts, each in a box of its own. The cards are slots as in the window after a win (`rackOf()` in `js/main.js`), a tap shows the details below them. Parts are bought on their own, and ranks only come with the card picked every second level. Below them are the NFTs.

## Music

Eight tracks, each with a name, generated live. Every level starts its own one. The player (next to the menu, on wide screens always open) turns the music off and on and skips to the next track. A click on the title opens the list of all tracks: pick one, or hide it with the eye, then it never starts by itself again (`opts.hidden`).

## Workshop

It opens at level 19. From then on code (`</>`) takes the place of the chips: a normal tile from the same family. Code mines coins: a match of three gives one, every further tile in it one more, and so do monitors. A blast gives none. When a level is won, the coins are sent home and pay for the next part. A part is bought as soon as there are enough coins. Another thing to spend them on is Shuffle where you pick a card: three other cards for 10 coins, twice as much each further time in the same pick (`{ shuffle: coins }` in the log). Only the server comes in two versions, there the player picks one. In the source and in the log coins are still called `code`. From V2.76 to V2.92 coins also bought ranks for cards (`{ card: id, coins: n }` in the log), and those stay. Levels and recordings from before V2.20 keep their old code tiles (`OLD_CODE`), mined by a match next to them.

| Part | Coins | What it does | Typical level |
| --- | --- | --- | --- |
| Microcontroller | 0 | solder iron: one short circuit | 19 |
| Processor | 45 | first use per level: two tiles | 23 |
| Graphics card | 70 | first use: a block of four | 28 |
| Server rack or Mini server | 90 | first use: a whole row, or every use for 6 energy | 34 |
| Data centre | 110 | first use: row and column (Mini server: a row) | 42 |
| AI | 330 | marks a strong move for 0.5 energy per move, can be turned off | 66 |
| AGI | 415 | three programs, charged by the coins of the level | 95 |

Level 100 stays closed without the AGI (`sealed()` in `js/workshop.js`): only it can outsmart the admin. Replays of won levels send their coins home as well (`{ mine: n }` in the log), so nobody gets stuck.

The second fan has a thermostat from rank 3 and level 81 on (`hasAuto()` in `js/engine.js`): when the next move would overheat the PC, it uses the ice spray, for 3 more energy than by hand. Without energy it does nothing. Its switch is at the card in the workshop, its position in the log (`{ auto: 0 }` or `{ auto: 1 }`) and in the level (`S.auto`). The game modes do without it.

The AI has a switch among the tools. Its position is in the log (`{ ai: 0 }` or `{ ai: 1 }`), and a level knows it by its parts: `ai off` in `built` keeps the place of an AI that is off (`flipAI()` in `js/workshop.js`). Without energy it marks nothing.

The log keeps `{ build: id }` for each finished part. The ids are older than the names. Parts and coins survive a fall back to the save point, and so does the card picked for the level of the save point.

At the end of the workshop hang ten NFTs (`js/memes.js`), jokes that do nothing. They are on sale from the fourth part on (`MARKET` in `js/workshop.js`), and coins spent on them are missing for the next part. The prices change every second, from a few coins to a fortune. Now and then one stands at a well-known number for five seconds, from 42 to a googolplex. They follow from the clock (`quote()`), so they are the same for everybody and nothing is stored. A buyer pays what is on the screen and gets a certificate (`{ nft: id, coins: price }` in the log). Selling (`{ sell: id, coins: offer }`) is meant to be a bad deal: the offer follows the price paid, not the market, or waiting for a high price would be enough to get rich. Every level won brings a new one (`offer()`). About one in eight first offers pays more than the picture was, 40% more at best, and each level it is kept costs 4% of the price paid. `node test/workshop.js` checks that even the best moment to sell loses on average. Pictures and sales stay after a fall back to the save point.

## Zip bomb

A chain of 5 leaves a zip bomb on a tile where the chain ended. Only what the player's match builds by itself counts: the count stops at the first step that clears more than its lines (`helped()` in `js/engine.js`), and a chain started by special tiles does not count at all. On mirrored boards the copy of the match belongs to it. Boards carry `S.unaided`, recordings from before V2.113 do not and play by the old rule. The bomb unpacks only when the tile is part of a match, or when a blast or tool clears it. A swap alone does nothing to it. Then the tiles that fell in this move fit together three times. While one lies on the board, an icon next to the energy says so, and a tap on it points at the tile.

## Compiler

An expansion card from level 12 on. It adds a tool that takes one kind of tile out until the level ends: its tiles turn into the other kinds, and no new ones come. Each rank is one more use per level, for 10 and 15 energy. Four kinds always stay, because with three the chains hardly end. A kind that a goal still needs cannot go. No new zip bombs appear after the first use.

## Score Maxxing

The button in the window after a win goes on with the level won last, in virtual reality: same board and score, no goals, no boss, no cards and no coins. Every ten moves it gets hotter, and the crash at the end costs nothing. The best score per level is kept. See `startMax()` in `js/replay.js`. That window is the only chance, but a replay of the level brings it back. The map in there, and in every replay, can start the next level as well (`ready` in `js/main.js`). On the way in the tiles grow into a city and the camera flies through it (`js/city.js`). As long as nobody has scored in there, Atto explains it. 100,000 points in there earn an achievement, the only one with `vr`.

## 0days

Share level in the menu makes a link to the board on the screen, also as a QR code. `#level=83` opens the player's own board of level 83 as a replay, `#level=83.fill.plan.tilt` a certain board, played with the own cards and workshop of that time (`shareLevel()`, `linkedLevel()` and `startShared()` in `js/replay.js`). Links open only levels the player has won, or the current one once a move was made in it (`knows()`), so nobody can skip a level with them. A shared board brings no coins, no points, no best result and no 0days.

On mirrored boards (`S.raid`, twice in every ten levels from 76 on) a match of the player's own clears both halves. Chain reactions stay on their side: mirrored as well they fed themselves, 16 % of the moves in level 83 cleared eight times or more and there were three zip bombs per game. `MIRRORED` in `js/levels.js` says how much more there is to do and how much hotter it gets. Shortcuts and overclocked levels add only 10 % per step of tilt to that (`goalTilt()`).

Ten levels whose number means something hide 0days (`js/secrets.js`: 3 pi, 8 ping, 14 goto fail, 23, 42, 51 Area 51, 63 off by one, 83 WarGames, 96 Smashing the Stack, 99 the year before 2000): one to three cells flicker for a moment when the level starts, as soon as nothing covers the board. A match of the player's own on exactly that cell finds the 0day (`S.zero`). Chain reactions, blasts, tools and the AGI do not count, and no move of the starting board can hit one by chance. All cells of a level have to be found in the same try. As long as none is found, they flicker three times and bright from level 8 on (`GIFT_FROM`), then Atto explains it and it stays marked until it is found (`present()` in `js/main.js`, `{ met: 'zero' }` in the log): the first one is a gift. After that they only show for less than half a second. Every win of the level, replays included, makes the flicker longer and brighter, and after 7 wins (`STAYS`) the cells keep a frame until the 0day is found. The wins are the third number of the best result of a level (`timesWon()` in `js/replay.js`); a node that was not taken has a board and a count of its own. The achievements have a hint for each. The list is kept with the achievements in the save, and replays can earn 0days, too. Three from before V2.102 are retired: whoever has them keeps them, but they do not count. A simulated player who remembers every spot and goes for them first finds all of them in at least eight of ten tries.

## Comparing players

Statistics, Compare shows a QR code. It holds a link with the player's own numbers (`js/versus.js`), so nothing goes to a server. Whoever opens it sees both players side by side. The shared picture (`js/shot.js`) carries the same code. The home screen app of an iPhone has a storage of its own and links open in the browser instead, so a link can also be pasted there. New numbers go to the end of `FACTS`, then older links keep working. Tiles are counted since V2.22, moves and times since there are statistics. `js/qr.js` writes the code, checked dot by dot against another writer.

## Daily level

`#daily` opens the level of the day. Board and cards come from the date, so everybody plays the same one. It has its own saved game.

## Solder

The first bonus game, from level 7 on. Put board parts down so that a trace leads from the power source below to the lamp above. Drag a part to put it down or to move it, tap it to turn it, drag it back into the tray to take it off. All of that is free. Capacitors block cells, and every needed part is really needed. It gets one step harder every twenty levels.

## Free play

One of the game modes, with the choice of the board on its page: no heat, no goals, no end, no cards or tools. Pick the shape of the board, 4 to 8 columns and rows, and which kinds of tiles are in play (at least 3); each setup keeps its own best score. An order asks for one kind: clear it with a swap within 10 seconds for 200 points, up to five times that for orders in a row. See `js/free.js`, `node test/free.js` checks it, `node test/surprise.js` the random settings.

## Duel

`#duel`: two players on two devices, without cards and workshop. One hosts, picks the board as in free play and the game, and gets a code (link, QR code or six characters). The other one joins with it. Nothing of it counts for the main game.

- Race: a board each, both start with the same one, against the clock. A crash loses, otherwise the points count. With attacks on, a chain of 5 or more locks tiles, opens a warning window or heats up the other PC. Both see the other board as a small picture.
- In turns, points: one board for both, 10 to 20 turns each.
- In turns, conquest: what a move clears belongs to the player. Clearing an own field again makes it hold one hit. The most fields win.

With actions on, both hold up to three (slide a row, bomb, lock, firewall) and can play one instead of a swap. Every swap draws a new one. In simulated games the last move is no advantage worth mentioning, and the better player wins nearly always.

`js/match.js` has the rules of the race, `js/turns.js` those of the games in turns, `js/arena.js` the screens, `js/net.js` the line. The players meet in a room of a Cloudflare Worker (`worker/`). For a race WebRTC then connects them directly. Until that works, or where a mobile network does not allow it, the worker passes the moves on, so no TURN server is needed. On a direct line both devices learn each other's IP address. 15 seconds without the other side end a race without a winner.

A game in turns is only its rules, its seed and the list of moves. The room keeps that for two weeks after the last move, so both can close the app. Whoever wants gets a notification (Web Push, without any content, `worker/push.js`) when the other player has joined or moved: once, until they come back. The room keeps the address for it for a day while waiting, or as long as the game. On an iPhone this needs the installed app. If a change to the game makes the same moves lead to another board, `node test/turns.js` fails: raise `EDITION` then, running games end.

Setting it up: `cd worker && npx wrangler deploy`, then put the address into `SERVER` in `js/net.js` (`wss://...`). As long as it is empty, the menu has no duel. The worker only answers the pages in `ORIGINS` (`worker/wrangler.toml`). Trying it out locally: `npx wrangler dev --var "ORIGINS:http://localhost:8000"` and the game on that port of localhost. `node test/match.js` and `node test/turns.js` check the rules.

## Board shapes

From level 14 on every third level has another outline, see `js/shapes.js`. Levels with a cable, log files, warnings, duplex, vents or tiles from behind stay square.

## Statistics, playback, ghost and coach

Every game except bonus games, puzzles and the daily level is recorded: the board at the start and every action, about 13 bytes each. The state brings its own random numbers, so that is enough to play it again exactly. Statistics (in the menu) keeps the longest chain, the best single move, the most points and the longest game for each mode. All can be watched, whole games can also be played again as a race: the same board, and the clock shows how many points the ghost, the old game, had after the same time. In free play a race takes as long as the old game. A race can be kept, up to 20 games. If a later version changes the rules, playback notices it, because the points no longer match, and stops.

Big data starts with the areas of the map: wins, crashes, tiles, cooled heat and time, and the ten levels played most. Wins and crashes come from the log and the results (`visits()` in `js/progress.js`), the rest is counted by area since V2.120, crashed replays as well.

Big data, the second half of the statistics, shows what the player has cleared, made and set off, and when they play: tiles by kind, special tiles, chains, hours of the day, the last twelve weeks and the longest sitting (five minutes without a touch end it). `js/data.js` counts every move from its steps since V2.85, in every mode, and keeps it in a place of its own in the storage of this device. It goes into no save code and no link. Time counts only with an open board, and two minutes per move at most. `node test/data.js` checks the counting.

The coach (game modes and races) marks the best swap two moves ahead. It knows the board and how tiles fall, but not which new ones come: they count as unknown tiles that match nothing. See `js/record.js` and `js/coach.js`, `node test/record.js` checks both.

## Challenges

`#endless` is one board without goals that gets hotter every 10 moves. `#timed` gives three minutes. Both count points, keep their own saved game and best score, and take the cards and workshop of the main game without writing to it. The game modes offer them after the first boss.

## Puzzle book

`#puzzles` opens the puzzle book: numbered puzzles, the same for everybody, without an end. It is in the menu from level 27 on and has its own saved game. Ten puzzles are open at a time: Skip leads around in them, and the next ten open once all are solved (`notes()` in `js/book.js`). `#god-puzzles` opens it for testing with all puzzles unlocked.

Every tenth puzzle is a harder master puzzle. New twists start at 11 (bolted blocks), 21 (tilted), 31 (locks), 41 (off switches) and 51 (read heads). The number decides the puzzle, so changes to `js/book.js` or `js/puzzle.js` give everybody other puzzles.

## God mode

Tap the version at the end of the settings nine times, or add `#god` to the address. The taps start it as a copy of the current game, End god mode goes back to the real one, which stays as it was. For testing: jump to any level, feature or kind of node, open the map, watch the closing scene, win, crash, set heat, charge all tools (also Rewind and the AGI, again and again). Trainer modules: jump to the attic, open the map, choose The office and tap the hatch at the top. On wide screens the panel floats in the corner, a click on its title folds it. Later levels have more modules there. It has its own saved game, so real progress is never touched.

## Check the difficulty

    node test/human.js 14,34,50 40

prints how many tries a simple human player needs per level. This is the measure for tuning: up to level 145 about 70 % at once, bosses included, which is about 1.3 to 2 tries. A shortcut is won about 40 % at once, close to the three levels of the long way in a row. The player sees only a few matches per move and rarely thinks of the tools. `HELP=0` in front leaves all late helpers alone, a third number of 1 or -1 plays overclocked or cool nodes. `GENTLE` in `js/levels.js` sets how hot each block of ten levels gets.

`node test/pace.js` checks the pace of news: something new every two to four levels, never two in a row.

    sh test/curve.sh 30 0.4

A bot plays the generated levels, far better than people do, and prints its success rate per level. The second number is how often it makes a random move. It also builds in the workshop; `SHOP=0` in front of the command closes the workshop for comparison, `REWIND=0` and `AI=0` leave these helpers alone, `PROGRAM=chain`, `clean` or `build` fixes the program of the AGI.

`ROUTE=short`, `full` (long ways and all dead ends) or `random` in front lets the bot choose nodes on the map, without it the bot takes the long ways and no dead ends. `SUM=1` in front of `node test/bot.js` adds crashes and deals.

With `ONLY=65,75` in front it plays just these levels and counts all others as won.

`node test/combos.js` checks every card combo, `node test/cable.js` the SCSI cable. `node test/late.js` checks everything new from level 61 on, including the three parts of the last boss.

`node test/sheet.js` checks the level card: always four rows, every rule of the board on it, every entry explained.
`node test/fans.js` checks that lining up fans always cools the PC, and that the later ranks of the three cooling cards add less than the first.

`node test/agents.js` checks when the screen time reminder comes.

`node test/loop.js` checks the zip bomb and the compiler.

`node test/tiles.js` checks the tiles of every world, the first level of each new one and all abilities.

`node test/workshop.js` checks the workshop: coins, costs, every part, old saves and save codes.

`node test/helpers.js` checks the late helpers: rewind and the three programs of the AGI. `node test/trainer.js` checks the trainer modules.

`node test/replay.js` checks replays: same boards, safe return to the running level, only coins to farm, nodes that were not taken, best results.

`node test/offline.js` checks that `sw.js` has the version of the game and lists every file, and that `js/news.js` has a line for this version.

`node test/old.js` loads saves from before the workshop and the pace of news changed.

`node test/map.js` checks the map: traces, choices, rewards, trader, old saves and save codes.

`node test/world.js` checks act three: the map, any order, the help of the regions, old saves and save codes.

`node test/server.js` checks act two: power cuts, hot swaps, the coins of the CPUs and the map of the server.

`node test/secrets.js` checks the 0days: where they are, and that only a match of the player's own finds them.

`node test/story.js` checks story mode: what is left out, the switch in the log, replays and links.

`node test/gimmicks.js` checks what can be turned off in the settings: boards, the log, replays and links.

`node test/versus.js` checks the comparison: links, who is ahead, QR codes.

`node test/awards.js` checks the achievements, the save codes and when the closing scene shows.

`node test/puzzle.js` proves that the generated puzzles can be solved, compares solver and engine, and prints a difficulty table of the puzzle book and how long the puzzles take to build. `node test/minis.js` does the same for the mini-games.

## Files

- `js/engine.js`: rules. No display, no sound. `FROM` sets the level where each feature unlocks.
- `js/levels.js`: level generator
- `js/worlds.js`: the worlds: name of the place, its tiles, and which ones are new there. `js/themes.js` passes this table on.
- `js/solder.js`, `js/defrag.js`, `js/scan.js`, `js/chain.js`: rules, generators and solvers of the mini-games Solder, Defrag, Sector scan and Daisy Chain, collected in `js/minis.js`. `js/table.js` draws them, `js/minigame.js` handles input.
- `js/puzzle.js`: builds and solves the boards of the puzzle bonus game and the puzzle book
- `js/agents.js`, `js/trail.js`: the screen time reminder, when it comes, its texts and its pictures
- `js/playroom.js`: the mini-games as a game mode: which sizes and settings there are
- `js/surprise.js`: random settings for the game modes
- `js/book.js`: puzzle book: plan for each number, twists, notes of the player
- `js/cards.js`: expansion cards (perks)
- `js/progress.js`: saved game and save codes
- `js/about.js`: the small help for one cell of the board
- `js/sheet.js`: the level card with goal, heat, rules and reward, small on the map and large before a level
- `js/data.js`: big data, what is counted and when somebody played
- `js/record.js`, `js/coach.js`: recordings with records and playback, and the best move
- `js/version.js`: version at the end of the settings. Raise the number after the dot with every commit that changes the game.
- `js/news.js`: what is new, one line per version. Opens once after an update with the lines the player has missed, and from the settings.
- `js/log.js`: which events of the log end a level
- `js/map.js`: rules of the map: areas, traces, nodes, rewards, trader. `js/atlas.js` draws it, `js/mapart.js` holds its pictures.
- `js/office.js`: the office as a picture: the map of the whole way, and the closing scene
- `js/replay.js`: boards of earlier levels, best results, links to a level
- `js/memes.js`: the NFTs of the workshop: names, prices and pictures
- `js/workshop.js`: the workshop, from microcontroller to AGI: parts, costs, coins
- `js/hall.js`: the closing scene of act two
- `js/world.js`: the 30 regions of act three and what they give. `js/planet.js` draws the map and the globe
- `js/ai.js`: the AGI: charge and its three programs
- `js/trainer.js`, `js/attic.js`: trainer modules, one cheat for one level: rules, and the attic and menu
- `js/rewind.js`: the tape of the last moves
- `js/awards.js`: achievements
- `js/shot.js`: the picture of the achievements to share
- `js/guide.js`: Atto, the helper
- `js/themes.js`: colours, border and jingle of each sector
- `js/view.js`, `js/boom.js`, `js/duel.js`, `js/sprites.js`, `js/audio.js`: board, explosions, pixel art, sound
- `sw.js`: offline first. Everything comes out of the cache, a new version is fetched in the background when the game starts and when the player comes back to it. If the game is already in use then, a note offers to load it. Raise the version there together with `js/version.js`, and add new game files to its list.

Fonts: Jersey 10 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
