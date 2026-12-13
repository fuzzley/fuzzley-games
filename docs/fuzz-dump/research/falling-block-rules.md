# Research: the rules of falling-block games

Read on 2026-12-13: the genre's community wiki for most numbers; Wikipedia;
reviews; a thread on the genre's long-running fan forum; Steam achievement
statistics; and papers or abstracts (Stickgold 2000, Keller and Bless 2008,
Ewing 2016, Demaine 2017, Wang 2026, Burgiel 1997 via Chalkdust). The Hard
Drop wiki, GameSpot and PubMed refused automated reads, so their claims
arrive second hand and say so. The web search budget ran out before every
lead was followed. No source code, repository, gist, decompilation or code
tutorial was opened. "Computed" marks my arithmetic from rules the sources
describe. Frames convert at 60 per second unless noted. "The classic game"
names the games studied; "4-row clear" names the move.

## 1. Lineage

| Year    | Game                    | What a designer needs from it                                                                                                                  |
| ------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1984-85 | Electronika 60 original | 10x20 well in text; a key toggles the one preview; more points with it off. Wikipedia says created 1984, the community wiki says released 1985 |
| 1988    | IBM PC port             | Color, timed falling, a scoreboard                                                                                                             |
| 1988    | Sega arcade             | Among the first with lock delay; entry delay, fast auto-shift, rotation before gravity; root of the Japanese and GM rules                      |
| 1989    | Game Boy                | 10x18, one preview, no hold or hard drop; 35 million sold                                                                                      |
| 1989    | NES                     | 10x20, no hold, hard drop, lock delay or kicks; 8 million sold                                                                                 |
| 1998    | "The Grand Master" (GM) | Arika rotation, initial rotation, 20G at level 500, grades                                                                                     |
| 1999    | N64 edition             | First hold; first bag randomizer (63 pieces)                                                                                                   |
| 2001    | "Worlds" edition        | First guideline game: SRS, hold, locking hard drop, unlimited lock resets                                                                      |
| 2007    | "Zone" desktop edition  | Lock resets capped at 15, standard by 2009                                                                                                     |

- The classic game's rights holder has issued a yearly "minimum
  specification" for licensed games since 1996: the rights holder's
  guideline. It also requires the logo, a Korobeiniki arrangement and its
  own word for the pieces, which are trademark rules, not play rules.

Sources: the genre's community wiki, its pages on the Electronika 60 original, the Sega arcade game, the Game Boy edition, the NES edition, "The Grand Master", the hold piece, the Random Generator, the "Worlds" edition, the guideline and Infinity; Wikipedia, its article on the classic game.

## 2. The playfield

| Game                                 | Width x visible height           | Hidden rows above                                       |
| ------------------------------------ | -------------------------------- | ------------------------------------------------------- |
| Guideline games                      | 10 x 20                          | 20-row buffer (at least 2 in 2002); spawn in rows 21-22 |
| NES                                  | 10 x 20                          | none stated                                             |
| Game Boy                             | 10 x 18                          | none stated                                             |
| GM series                            | 10 x 20                          | 1; blocks above it are deleted                          |
| "Worlds" edition (PS2)               | 10 x 20                          | 4                                                       |
| "Jr." keychain edition               | 8 x 12                           | none stated                                             |
| "Giant" arcade edition               | 6 x 7                            | none stated                                             |
| GM "Big" mode                        | pieces doubled, acts like 5 x 10 |                                                         |
| Pentix (1986) / a pentomino NES hack | 12 x 22 / 14 wide                |                                                         |
| Puyo Puyo                            | 6 x 12                           | 1 (unverified)                                          |

What changing the size does:

- Width sets pieces per line: a 10-wide row takes 2.5 shapes of 4 squares,
  an 8-wide row 2 (computed). A forum player uses 2.5 for 10-wide play.
- Height is thinking time: rows of headroom times seconds per row. At NES
  level 0 a piece falls 20 rows in 16 s; at level 29, in 0.3 s (computed).
  The hidden buffer sets how much rising garbage a player survives.
- A wider well gives "more room to make mistakes" (a review of the pentomino NES hack), but
  there the five-cell pieces made the game much harder overall.
- In theory, alternating S and Z pieces force a loss on wells 6, 10,
  14... wide. Sources word it as "2 mod 4" or "2n for odd n", the same.
- Not found: a study of how well size changes difficulty for people.

Sources: the genre's community wiki, its pages on the playfield, the guideline, "The Grand Master", the "Jr." keychain edition and Pentix; Wikipedia, its list of variants of the classic game; [review of a pentomino NES hack](https://setsideb.com/?p=9089); a thread on the genre's long-running fan forum (randomizer theory, page 13); Chalkdust, its article on cheating at the classic game.

## 3. The piece sets

| Cells | Name                | Free shapes | One-sided (mirrors distinct) |
| ----- | ------------------- | ----------- | ---------------------------- |
| 1 / 2 | monomino / domino   | 1 / 1       | 1 / 1                        |
| 3     | trominoes           | 2           | 2                            |
| 4     | shapes of 4 squares | 5           | 7 (I, O, T, S, Z, J, L)      |
| 5     | pentominoes         | 12          | 18                           |

- The designer started from pentominoes and cut to the 7 shapes of 4
  squares because 12 shapes would be "needlessly complicated" (Wikipedia).
  Guideline colors: I light blue, J dark blue, L orange, O yellow, S green,
  Z red, T magenta.
- Pentix (1986), the oldest known derivative, mixed pentominoes with
  smaller pieces. A pentomino NES hack (18 pentominoes, 14 wide) is "considerably
  harder": the reviewer never made a five-line clear, and about 5,000
  points is a decent beginner score.
- The "Jr." keychain edition mixed shapes of 4 squares with trominoes,
  dominoes and single blocks. The 1999 "Kids" edition starts with two-block
  pieces that grow as lines clear. EGAint let players pick piece size, from
  single squares (easiest) to octominoes with holes (hardest).
- Official games use pentominoes only in special modes: Bombliss, the
  "Magical Challenge" edition, the "64" edition, the Puyo Puyo crossover
  edition (Party) and the 2018 "Effect" edition (a boss attack).
- A 2026 study of an 8x8 placement puzzle (not a falling game) found more
  piece kinds raised difficulty, the T-pentomino most, while more hold
  and preview lowered it.
- Theory: survival stays NP-complete for 2- to 5-cell pieces and is easy
  only for single cells. I, J, L and O can always clear a board; S and Z
  alone end every game (Burgiel, via Chalkdust).

Sources: Wikipedia, its article on the classic game; the genre's community wiki, its pages on the pentomino, Pentix and the "Jr." keychain edition; [review of a pentomino NES hack](https://setsideb.com/?p=9089); Wikipedia, its list of variants of the classic game; [block puzzle study](https://arxiv.org/abs/2603.18994); Demaine's 2017 "Total" paper on the classic game (journal page on his site); Chalkdust, its article on cheating at the classic game.

## 4. Rotation systems

In plain words: a rotation turns the piece a quarter turn. If the turned
piece would overlap a wall, the floor or the stack, the game may try a
short list of nearby spots in order and use the first that fits. That
nudge is a kick. If nothing fits, the rotation does nothing.

| System                   | Used in                                                           | How it behaves                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Original, Nintendo (NRS) | Electronika 60 and PC; NES (right-handed), Game Boy (left-handed) | No kicks, no lock delay; the original matches NES but for the I                                                                       |
| Sega                     | 1988 arcade to 1999                                               | One direction (three quick taps turn the other way); pieces keep their bottom edge; no kicks; the ceiling blocks rotation             |
| Arika (ARS)              | GM series                                                         | Sega base, both directions; tries one cell right, then left; I never kicks; a "center column rule" blocks some kicks; right-side bias |
| Super Rotation (SRS)     | Guideline games                                                   | Turns around a center; five tests per turn; O never kicks; I has its own table; every turn is reversible                              |

SRS tests for J, L, S, T and Z (x right, y up; test 1 is the plain turn):

| Turn           | Test 2 | Test 3  | Test 4 | Test 5  |
| -------------- | ------ | ------- | ------ | ------- |
| 0 to R, 2 to R | (-1,0) | (-1,+1) | (0,-2) | (-1,-2) |
| R to 0, R to 2 | (+1,0) | (+1,-1) | (0,+2) | (+1,+2) |
| 2 to L, 0 to L | (+1,0) | (+1,+1) | (0,-2) | (+1,-2) |
| L to 2, L to 0 | (-1,0) | (-1,-1) | (0,+2) | (-1,+2) |

- Reversible SRS turns allow the T-spin triple; the ARS center column
  rule makes some turns one-way.
- Floor kicks nudge a piece up when it turns against the floor. Later GM
  games added them because at 20G pieces land the instant they appear,
  and a flat-side-down piece often cannot turn on a flat floor. GM1 and
  GM2 had none; GM3 allows one I floor kick per piece and two for T.
- Infinite spin: the 2001 "Worlds" edition called it "Easy Spin". Every
  move or turn reset the lock timer with no limit, so a piece could stay
  alive forever. Wikipedia reports GameSpot said it broke the classic game
  (GBA score 2.1/10); GameSpot itself refused my request. Floor kicks can
  stall the same way: the 1999 N64 edition's computer player was seen doing
  it.
- The fix: move reset capped at 15 moves or turns, then the piece locks
  (the "Zone" desktop edition, 2007). GM uses step reset: the timer resets
  only when the piece falls a row. Puyo uses one fixed delay per piece.

Sources: the genre's community wiki, its pages on SRS, ARS, NRS, Sega rotation, the Sega arcade game, the Original Rotation System, the floor kick, Infinity and lock delay; Wikipedia, its article on the "Worlds" edition.

## 5. Randomizers

| Randomizer  | Rule                                                                           | Longest I wait       | Same piece twice                       |
| ----------- | ------------------------------------------------------------------------------ | -------------------- | -------------------------------------- |
| Pure random | each piece 1 in 7                                                              | no limit             | 14.3% (computed)                       |
| NES         | roll 8 values; reroll once on a repeat or the dummy value                      | no limit             | about 3.6% (computed)                  |
| GM1         | avoid the last 4 pieces, up to 4 tries; first piece never S, Z or O            | no hard limit        | about 2.7% (computed)                  |
| GM2         | same, 6 tries                                                                  | no hard limit        | under 1% (computed)                    |
| GM3         | 35-piece pool, 5 of each; a draw is replaced by the least recently drawn piece | about 35 (some bugs) | rare                                   |
| 7-bag       | shuffle one of each, deal, repeat                                              | 12                   | about 2%, only at bag seams (computed) |

- Pure random: a wait between two I pieces passes 12 pieces 15.7% of the
  time and 20 pieces 4.6% (computed as (6/7)^n).
- NES: a forum calculation puts an I wait over 12 at about once per 50
  pieces. Its generator is not perfectly uniform, so 3.6% is approximate.
- GM: the community wiki quotes a 3.5% failure rate for "a six-try
  system". That is GM2: with four different pieces in history, six tries
  all fail (4/7)^6 = 3.5% of the time. GM1's four tries fail 10.7%.
- 7-bag caps S and Z floods at 4 in a row (1 in 441 at a seam). GM Ace
  always deals I, J, L or T first. Consecutive 7-bag droughts are
  negatively correlated (about -0.5): a long wait tends to precede a
  short one.
- With pure random every game must end, because the losing S-Z run turns
  up in a long enough game (Burgiel, via Chalkdust).
- Players (forum): about 7 pieces is a normal gap, 12 "slightly unusual",
  longer "painful". An I at least every 10th piece keeps a stack stable;
  a low stack survives one 20-piece wait, not many.

How each feels to a casual player (inference; no source measured it):
pure random brings streaks and long waits that read as unfair. NES-style
removes most repeats but keeps droughts, which classic players treat as
drama. GM-style feels even. The 7-bag feels steady and fair and lets a
planner count pieces; a casual player mostly notices that the long piece
"always comes".

Sources: the genre's community wiki, its pages on the Random Generator, the GM randomizer and the NES edition; a thread on the genre's long-running fan forum (randomizer theory, page 13); Chalkdust, its article on cheating at the classic game.

## 6. Hold, previews, ghost and drops

- Hold: first in the 1999 N64 edition. One swap per piece until it
  locks; the held piece returns to spawn orientation in most games. GM1
  and GM2 have none; the 2013 "Blitz" mobile edition has two. Critics
  said hold makes the game too easy.
- Previews: the original could hide its one preview for bonus points.
  Game Boy and NES show 1, many games since 1999 show 3 or more, the 2006
  DS edition 6, a browser fan game ("the browser fan game" below) 1 to 6
  (default 5). The guideline puts them right
  of or above the well, in spawn orientation, count unspecified.
- Ghost (shadow): an outline where the piece will land, always available
  in guideline games. It cuts misdrops "especially for beginners";
  players new to it can mistake it for locked blocks. That GM shows it
  only in early levels is unverified.
- Hard drop lands and locks at once; the guideline requires it. Sonic
  drop (GM) lands without locking. Soft drop does not lock on landing
  under SRS, and does under ARS. It runs 20 to 60 rows a second: NES 1/2G,
  Game Boy 1/3G, Sega 1G, the "Zone" desktop edition 20 times the current
  gravity.
- Initial rotation (IRS) or hold (IHS): hold the button during entry
  delay and the piece appears turned or swapped. Optional in later games.

Sources: the genre's community wiki, its pages on the hold piece, the piece preview, the 2006 DS edition, the browser fan game, the ghost piece, the hard drop, IRS, the guideline and the Electronika 60 original.

## 7. Timing numbers

"G" is rows per frame: 1G is 60 rows a second, and at 20G a piece lands
on the stack in the frame it appears.

Guideline gravity: seconds per row = (0.8 - (level - 1) x 0.007) to the
power (level - 1). The computed values match the community wiki's G table.

| Level | s/row | G     | Level | s/row  | G    |
| ----- | ----- | ----- | ----- | ------ | ---- |
| 1     | 1.000 | 0.017 | 9     | 0.094  | 0.18 |
| 2     | 0.793 | 0.021 | 10    | 0.064  | 0.26 |
| 3     | 0.618 | 0.027 | 11    | 0.043  | 0.39 |
| 4     | 0.473 | 0.035 | 12    | 0.028  | 0.59 |
| 5     | 0.355 | 0.047 | 13    | 0.018  | 0.92 |
| 6     | 0.262 | 0.064 | 14    | 0.011  | 1.46 |
| 7     | 0.190 | 0.088 | 15    | 0.007  | 2.36 |
| 8     | 0.135 | 0.124 | 19    | 0.0008 | 20.2 |

NES (NTSC, 60.1 fps) frames per row: level 0: 48, 1: 43, 2: 38, 3: 33,
4: 28, 5: 23, 6: 18, 7: 13, 8: 8, 9: 6, 10-12: 5, 13-15: 4, 16-18: 3,
19-28: 2, 29+: 1. That is 799 ms a row at level 0 and 17 ms at 29
(computed). PAL starts at 36 frames and reaches 1 frame at level 19.
Game Boy (59.73 fps) runs 53 frames at level 0 down to 3 at level 20.

| Game             | DAS           | Repeat            | Entry delay (ARE)      | Line clear    | Lock delay             |
| ---------------- | ------------- | ----------------- | ---------------------- | ------------- | ---------------------- |
| NES              | 16 f (267 ms) | 6 f (100 ms)      | 10-18 f by lock height | 17-20 f       | none                   |
| Game Boy         | 24 f (402 ms) | 9 f (151 ms)      | 2 f                    | 93 f with ARE | none                   |
| Sega 1988        | 20 f (333 ms) | 1 f               | 30 f (500 ms)          | 42 f (700 ms) | 30 f (500 ms)          |
| GM1              | 16 f (267 ms) | fast (unverified) | 30 f (500 ms)          | 41 f (683 ms) | 30 f (500 ms)          |
| 2006 DS edition  | 11 f (183 ms) | 5 f (83 ms)       | 0                      | not found     | 30 f, unlimited resets |
| Guideline advice | 10 f (167 ms) | 2 f (33 ms)       | 6 f (100 ms)           | not given     | 500 ms, 15 resets      |

- NES entry delay is 10 frames for the bottom two rows plus 2 per four
  rows higher. Players can tune DAS and repeat on the rights holder's
  site, on the browser fan game and on a second one; the first's defaults were not found.
- Expert lock delays: GM2 T.A. Death 15 frames, GM3 Shirase 8. The 2018
  "Effect" edition's Master mode runs lock delay from 491.6 to 91.6 ms and
  line clear delay from 500 to 10 ms.
- GM and the 2006 DS edition wait 400-700 ms after a clear. In timed
  modes long clear delays favor multi-line clears, which spend less time
  waiting.
- 20G arrives at level 500 in GM1 and GM2 Master, at level 19 in several
  guideline marathons, and from the start in the 2018 "Effect" edition's
  Master mode.

Sources: the genre's community wiki, its pages on the Marathon, the NES edition, the Game Boy edition, the Sega arcade game, "The Grand Master", the 2006 DS edition, the guideline, lock delay, the 2018 "Effect" edition, the line clear, 20G, DAS and ARE.

## 8. Scoring

| Clear       | Nintendo, x (level + 1) | Sega, levels 0-1 | Guideline, x level |
| ----------- | ----------------------- | ---------------- | ------------------ |
| Single      | 40                      | 100              | 100                |
| Double      | 100                     | 400              | 300                |
| Triple      | 300                     | 900              | 500                |
| 4-row clear | 1200                    | 2000             | 800                |
| Soft drop   | 1 per cell              | 1 per row        | 1 per cell         |
| Hard drop   | none                    | none             | 2 per cell         |

- Sega rises by level band to 500 / 2000 / 4500 / 10000 at level 8+ and
  multiplies a perfect clear by 10. The "Jr." keychain edition paid
  100/300/700/1500.
- A 4-row clear is worth 30 singles under Nintendo rules and 8 under
  the guideline (computed), so Nintendo rules push hard for it.
- Guideline T-spins: mini 100 / 200 / 400 for 0 / 1 / 2 lines; full
  400 / 800 / 1200 / 1600 for 0 to 3 lines; all times level. In plain
  words, a T-spin is a T whose last move was a turn, with three of the
  four corners around its center filled.
- Back-to-back: consecutive "difficult" clears (4-row and T-spin
  clears) pay 1.5 times. A single, double or triple breaks the chain; a
  piece that clears nothing does not. The 2001 "Worlds" edition introduced
  it.
- Combo: a counter starts at -1, rises with each consecutive clearing
  piece, resets on one that clears none, and pays 50 x combo x level.
- Perfect clear (empty well): bonus 800 / 1200 / 1800 / 2000 x level for
  1-4 lines, 3200 for a back-to-back four. The 7-bag makes set openings
  work: the best-known one succeeds 61% of the time.

| Level-up rule                                                        | Game                          |
| -------------------------------------------------------------------- | ----------------------------- |
| Fixed goal: 10 lines a level; Marathon caps at level 15 (150 lines)  | Guideline since about 2010    |
| Variable goal: 5 x level, a clear counting 1 / 3 / 5 / 8; 600 in all | older guideline games         |
| First at start x 10 + 10 lines (capped near 100), then every 10      | NES, Game Boy                 |
| 4 lines, or a timer (58 s at level 0)                                | Sega 1988                     |
| +1 a piece and +1 a line to 999; each x99 waits for a line           | GM                            |
| 3, 5, 7, ... lines a level within 2 minutes                          | Blitz in the browser fan game |
| 30 / 36 / 48 lines a stage by difficulty                             | 2018 "Effect" edition Journey |

Sources: the genre's community wiki, its pages on scoring, the T-Spin, the combo, the line clear, the perfect clear, the Marathon, the "Jr." keychain edition, the browser fan game and the 2018 "Effect" edition; StrategyWiki, its page on scoring in the classic game.

## 9. Losing

| Term                | Meaning                                                       |
| ------------------- | ------------------------------------------------------------- |
| Block out           | A new piece spawns overlapping a block                        |
| Lock out            | A piece locks entirely above the visible well                 |
| Partial lock out    | A piece locks partly above the well, even if it clears a line |
| Garbage out         | A block stays above the well after garbage rises              |
| Top out (guideline) | A block is pushed above the hidden 20-row buffer              |

- Guideline games and the 2006 DS edition end on block out, lock out or
  top out. Wikipedia's plain "pieces can no longer enter" is block out
  alone.
- NES: a piece locking over a block is a block out, but a player can
  sometimes slide out of it. Game Boy ends when two pieces in a row lock
  in their spawn spot. GM deletes blocks above its one buffer row. Puyo
  Puyo loses when one spawn cell (third column from the left) fills.
- Softer endings: the 2018 "Effect" edition's Relax modes reset the field
  on a top out; Zen in the browser fan game has no game over; the 2013 "Blitz" mobile
  edition's rounds end on a two-minute timer, and a top out does not
  always end them.

Sources: the genre's community wiki, its pages on the top out, the guideline, "The Grand Master", the 2018 "Effect" edition and the browser fan game; [Puyo Puyo](https://en.wikipedia.org/wiki/Puyo_Puyo); Pocket Gamer, its review of the 2013 "Blitz" mobile edition.

## 10. Gravity after a clear

| Type     | What falls                                                                       | Games                                                                                                                         |
| -------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Naive    | All above a cleared row drops by the rows cleared below it; floating blocks stay | Most games, all guideline marathons                                                                                           |
| Sticky   | Connected groups fall on their own and may clear more                            | Bombliss, the "Next" edition, the 2001 "Worlds" edition (Sticky)                                                              |
| Cascade  | Each locked piece falls on its own                                               | The color-matching NES sequel, Quadra, the 2001 "Worlds" edition (Cascade and Fusion), the 2006 DS edition (Touch), Dr. Mario |
| Per-cell | Every unsupported creature falls; chains follow                                  | Puyo Puyo                                                                                                                     |

- Nintendo World Report (2002) on the 2001 "Worlds" edition's Cascade
  mode: "you get bonus points (whoopee)"; on all its modes: "None of the
  modes are particularly compelling enough" to change the game. The game's
  poor reception (Metacritic 44-65) centers on Easy Spin, not the modes.
- The color-matching NES sequel swapped line clears for color matching
  with cascades; its NES reception was weak (Famitsu 21/40, EGM 6.3/10,
  from a search summary of Wikipedia; unverified). Quadra (1999) had
  "recursive gravity" but rewarded bigger line clears, not cascades.
- Puyo Puyo: pairs of round creatures; four of one color pop; puyos above
  fall, and new pops form chains, the main skill and attack. That a pair
  splits when only one half is supported is widely described but
  unverified here.
- Effect on play (inference): naive gravity is predictable and keeps
  holes; sticky and cascade fill gaps and rescue holes, so placement
  matters less and chain luck matters more.

Sources: the genre's community wiki, its pages on the line clear, the "Worlds" edition, the color-matching sequel and Quadra; Nintendo World Report, its review of the "Worlds" edition (GameCube); Wikipedia, its article on the "Worlds" edition; [Puyo Puyo](https://en.wikipedia.org/wiki/Puyo_Puyo).

## 11. Modes

| Mode             | Rules                                           | Examples                                                                           |
| ---------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| Marathon         | 150 lines to level 15, or endless               | Guideline (recommended), 2018 "Effect" edition                                     |
| Sprint           | Clear 40 lines fast; level fixed                | Guideline (recommended), the Puyo Puyo crossover edition                           |
| Ultra            | Most points in 2 or 3 minutes; level fixed      | Guideline (recommended), 2018 "Effect" edition (3 min)                             |
| Blitz            | 2 minutes with rising levels, or with power-ups | The browser fan game; EA's 2013 "Blitz" mobile edition                             |
| Zen / Relax      | No game over, or the field resets on a top out  | Zen in the browser fan game; 2018 "Effect" edition Chill Marathon (150-600 lines)  |
| Dig              | Start on garbage rows and clear them            | Game Boy B-type (25 lines, garbage height 0-5); 2018 "Effect" edition Purify       |
| Puzzle / mission | Set goals in short runs                         | 2006 DS edition Puzzle and Mission; 2018 "Effect" edition All Clear, Combo, Target |
| Master           | 20G throughout                                  | GM; 2018 "Effect" edition Master (300 lines)                                       |

- What players use, by proxy: Steam achievements for the 2018 "Effect"
  edition's "Connected" release (read 2026-12-13). 83.9% cleared 100 lines;
  80.1% finished area 1 of the main Journey, 52.9% area 4, 32.1% all of
  it; 14.1% played Marathon, Ultra and Sprint; 9.8% cleared the three
  relax modes.
- So most players stay on the main path. But these are buyers of a paid
  console and PC game, not casual phone players, and achievements are
  not play time.
- Cult of Mac (2014) on EA's mobile edition of the classic game told
  readers to play One-Touch and skip Marathon and Galaxy. Pocket Gamer
  (2013) on the 2013 "Blitz" mobile edition: two-minute rounds, power-ups,
  tap-to-place controls.
- Not found: mode usage data for casual or mobile players.

Sources: the genre's community wiki, its pages on the guideline, the Marathon, 40 lines, Ultra, the browser fan game, the 2018 "Effect" edition, the Game Boy edition and the 2006 DS edition; [Steam stats](https://steamcommunity.com/stats/1003590/achievements); Cult of Mac, its review of EA's iOS edition (2014); Pocket Gamer, its review of the 2013 "Blitz" mobile edition.

## 12. Why it compels, and where players give up

Why it compels:

- Unfinished tasks (Zeigarnik effect): a 2012 BBC Future column by a
  Sheffield psychologist argues each block is a problem plus a possible
  solution, and each clear starts new ones: a loop of "frustration and
  satisfaction". Studies it cites (Kirsh and Maglio) found players rotate
  blocks to test a fit rather than imagine it.
- The effect that bears the classic game's name: Wired named it in 1994.
  Stickgold et al. (Science, 2000) found players saw game images falling
  asleep; three amnesic patients did too, though they could not recall
  playing.
- Flow: Keller and Bless (2008) set falling speed to bore, match or
  overload each player. Matched speed gave more flow; later papers report
  time seemed to pass faster in it. Most other "why it is addictive"
  writing is popular science, not controlled study.

Where players give up or get frustrated:

- Overload: Ewing et al. (2016) ran 180 s games at three speeds. At the
  "excessive" speed (20 squares/s) players finished 2-3% of lines,
  against 50-70% at lower speeds, reported more frustration, and showed
  signs of withdrawing effort.
- Too little pressure: unlimited lock resets "broke" the game (section 4).
  Hold drew "too easy" complaints too.
- Droughts: waits over 12 pieces read as "painful", and are fatal on a
  high stack (section 5). NES level 29, reached 230-290 lines in, is near
  unsustainable (forum).
- Touch: Cult of Mac called swipe-and-drag controls "incredibly awkward"
  and praised tap-a-target placement.
- Progress: 80% finish Journey area 1, 32% finish it all (section 11).
  No study was found on how holes affect casual players.

Sources: Mind Hacks, its copy of the 2012 BBC Future column on the psychology of the classic game; Wikipedia, its article on the effect that bears the classic game's name; [Stickgold 2000](https://europepmc.org/article/MED/11030656); [Keller and Bless 2008](https://europepmc.org/article/MED/18212330); [Ewing 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4870503); a thread on the genre's long-running fan forum (randomizer theory, page 13); Cult of Mac, its review of EA's iOS edition; the genre's community wiki, its pages on the hold piece and the ghost piece.

## What this suggests for the design

1. A 10-wide well, 20 rows visible, at least 2 hidden spawn rows. Every
   rule above was tuned on it, and 1:2 fits a portrait phone. An 8-wide
   well suits only a short or kids' mode, as in the "Jr." keychain edition
   (sections 2, 3).
2. Build pieces from the 7 shapes of 4 squares, four fuzzballs each. The
   designer cut pentominoes as too complicated, and the pentomino NES hack shows how much
   harder they are. Smaller pieces can help in an easy mode (section 3).
3. Use a 7-bag, and never deal S, Z or O first. It caps the wait for the
   long piece at 12 and snake runs at 4; pure random passes 12 about 16%
   of the time (section 5).
4. Use SRS-style rotation: both directions, five kick tests, reversible.
   A kick suits soft creatures: animate it as a squeeze (section 4).
5. Lock delay 500 ms, move reset capped at 15. Show the timer as the
   fuzzballs settling. Unlimited resets were said to break the game
   (sections 4, 7).
6. Ghost always on, one hold per piece, 3 previews on a phone. The ghost
   cuts beginner misdrops; 3 is the common modern minimum (section 6).
7. Use the guideline's gravity curve from 1 s a row and 10 lines a level,
   but cap the casual Marathon near level 12 (0.6G); keep 20G for an
   expert mode. Overload sinks line completion to 2-3% and raises
   frustration; matched speed gives flow (sections 7, 12).
8. Keyboard defaults: DAS 167 ms, repeat 33 ms, soft drop 20x gravity,
   entry delay about 100 ms. On touch, avoid precise swipes: snap drags
   to cells, tap to rotate, test tap-to-place (sections 7, 11, 12).
9. Allow 400-500 ms of line clear delay for fuzzballs to pop, as GM and
   the 2006 DS edition do, but shorten it in timed modes so long
   animations do not punish singles (section 7).
10. Score with the guideline's values (100 / 300 / 500 / 800 x level, drop
    points, combos, 1.5x back-to-back, perfect clear bonus). Score
    T-spins but never require them. Name clears in our own words; the
    classic game's name is a trademark (sections 1, 8).
11. Keep naive row gravity as the default. Offer a "tumble" variant where
    fuzzballs fall one by one and chain, Puyo-style: it suits living
    pieces, but reviewers found cascade modes weak as the main game
    (section 10).
12. Lead with one main mode, plus a 2-minute timed mode and a relax mode
    where topping out clears the well. Players mostly stay on the main
    path, and relax modes are an established gentle option (9, 11).
