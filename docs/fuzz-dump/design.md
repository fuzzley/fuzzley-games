# Fuzz Dump: a design

The game is built, and has been live on the site since 2026-12-14, marked "In
development" until the owner takes the mark off. It was built by
[`implementation-plan.md`](implementation-plan.md). Where the two disagree, the
plan is the newer, and its §2 says why at each point. Its "As built", at its
top, says where the build departed from the plan. This design was written before
the build, and mended since only where the build made it false, so below it
speaks of the game as not yet built.

A falling-block game for Fuzzley Games, played with fuzzballs. Clumps of 3 or 4
fuzzballs fall into a tray. You move and turn each clump so it fits, a row
filled from wall to wall clears, and the game ends when a clump has no room to
come in. What makes it this site's game is that the blocks are alive: the pile
watches what you do, tells you where a clump will land, and can be shaken flat
when you have earned it.

This is a design. Nothing here is built into the site, and nothing here is a
build plan. The name used throughout, Fuzz Dump, is the owner's choice.

## What was asked, and where it is answered

| Asked                                                 | Answered                                                                                                                                          |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Research similar games                                | [research/](research/), 5 notes, summed up in [What other games teach](#what-other-games-teach)                                                   |
| Do not look at code, do not copy assets, all original | [How this was made](#how-this-was-made)                                                                                                           |
| A design                                              | This file                                                                                                                                         |
| Mocks                                                 | [mocks/](mocks/): 13 storyboards, 12 screens, 4 clips with sound and a page that plays, listed under [The mocks](#the-mocks)                      |
| Assets                                                | [art/](art/) and [sound/](sound/), listed under [The assets](#the-assets)                                                                         |
| Propose game names                                    | [Names](#names)                                                                                                                                   |
| Never name the classic game of this kind              | The word is nowhere in this folder. [How this was made](#how-this-was-made) says how that is checked                                              |
| Fuzz Dump as the game's name                          | It is the title of the page, the cards and every picture. The working name before it appears only under [Names](#names) and in the names research |
| Avoid 6 named things, with a creative way around each | [Six things kept out](#six-things-kept-out-and-what-the-game-does-instead)                                                                        |

## The game in brief

- **The board** is a tray 8 columns wide and 14 rows deep, open at the top,
  with 2 rows of sky above its rim where clumps come in.
- **A clump** is 3 or 4 fuzzballs holding on to each other. There are 9 shapes.
  Each shape is one kind of fuzzball, so its outline and its color both say
  which it is.
- **You move it, turn it and set it down.** It falls on its own, faster as the
  levels go up. On the pile it settles for half a second before it stays.
- **A full row clears.** Static runs along it from wall to wall, each fuzzball
  frizzes up as the static reaches it and hops off the board, and you score.
- **What is cut loose falls.** After a clear, any group of fuzzballs with
  nothing under it falls as far as it can, which can fill another row: a chain.
- **Clearing rows builds static.** When the rails are full you can press
  **Shake**: every fuzzball lets go and tumbles straight down, so every hole
  closes. It is the rescue, and you choose when.
- **The pocket** holds 1 clump for later.
- **No picture shows the next clump.** A crowd shows which clumps are still to
  come, in no order.
- **No mark shows where a clump will land.** The fuzzballs it will land on look
  up at it, and smile if it fits with no gap.
- **The game ends** when a clump has no room to come in. The pile nods off.
  Nothing fills the board.

![A game on a phone](mocks/screens/phone.webp)

## Six things kept out, and what the game does instead

The owner named 6 things the game must not have. Each is out, and where
something useful was lost with it, the game has its own way to give that back.

| Kept out                                              | What the game does instead                                                                                                                                                                                                                                                                                                                | Seen in                                                 |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| A field 20 squares high by 10 wide                    | A tray 8 wide and 14 deep, with 2 rows of sky over the rim. It was chosen on its own grounds: at this size a phone shows a fuzzball's face, and a casual game lasts about 7 minutes                                                                                                                                                       | [phone](mocks/screens/phone.webp)                       |
| Rows of junk on the board at the start                | Every game starts on an empty tray. No mode puts anything on the board for you, and nothing is ever pushed in from below                                                                                                                                                                                                                  | [start](mocks/screens/start.webp)                       |
| A shadow or outline of the piece where it will land   | Nothing is drawn where a clump will land. The lanes under the clump are lit, which shows its columns. The fuzzballs it would come to rest on look up at it, stand a little taller and bob. If it would leave no gap under itself, they smile. So the pile tells you both where it lands and whether it fits                               | [where-it-lands](mocks/storyboards/where-it-lands.webp) |
| A display of the next piece to fall                   | **Waiting**: a small crowd of the clumps still to come this round, drawn in a fixed order that says nothing of who is next. Each clump comes at random from the crowd. When those left waiting are all one shape, a new set of every shape joins them, so the next clump is never certain. You plan with odds and with the pocket instead | [waiting](mocks/storyboards/waiting.webp)               |
| A change in the pieces' color when they join the pile | A fuzzball at rest is drawn exactly as it fell: same color, same size, no tile behind it, no outline. What tells you it has come to rest is what it does. It squashes, blinks, and starts to look around                                                                                                                                  | [a-clump](mocks/storyboards/a-clump.webp)               |
| Squares filling the board when the game is over       | The pile nods off. Eyes close one after another, the nearest to where the clumps came in first, 45 ms for each square of distance. Nothing is added to the board and nothing covers it. Then the card comes                                                                                                                               | [game-over](mocks/storyboards/game-over.webp)           |

The game keeps its distance in other ways too:

- **The pieces** are living creatures drawn flat, with no borders, bevels or
  shine, and they are clumps of 3 as well as of 4: 9 shapes, not the usual 7.
- **Which color goes with which shape** is the game's own, and no shape has the
  color it usually has elsewhere.
- **A full row** is cleared by static running from wall to wall, and what
  falls afterwards is whatever was cut loose, not the rows above.
- **The scoring words and numbers** are the game's own. There are no named
  clears, no spins and no praise words: only the points, and ×2 for a chain.
- **The sound** is synthesized for this game. There is no tune, and no folk
  melody anywhere.
- **The words** on the page are plain ones: clump, row, pile, rim, pocket,
  shake, waiting.

## The owner's choices

The owner settled these on 2026-12-13, and the design is drawn with each.

1. **The name is Fuzz Dump.** See [Names](#names) for what a search of it
   found.
2. **What is cut loose falls after a row clears.** The other choice was that
   only the rows above move down, which is what players of other games
   expect. Cut-loose falling changed the outcome in 1 clear of 10 in the
   sketch, gave 6 chains in 100 clears, and let every sort of player last a
   little longer. Two research notes warn that games built wholly on cascades
   tire people, which is why this one keeps it mild.
3. **The waiting crowd stays.** The strictest choice was to show nothing at
   all about what is to come. The crowd never shows the next clump, and it
   gives the pocket a purpose.
4. **Zigzags join at level 3.** They are the hardest shapes. A new player
   lasted 40 rows with them from level 3, 48 with them held to level 5 and 51
   with none at all.
5. **A shake costs 12 static.** At 8 a casual player shook about 6 times a
   game, at 12 about 4, and at 20 between 2 and 3.
6. **Relaxed is in the first build, as a switch.** In a relaxed game clumps
   never fall on their own. Its best score is kept apart, and so is that of a
   game that was relaxed for any part of it.
7. **Touch starts on swipe.** The other two ways, tap a column and buttons,
   stay in the menu. Only hands on a real phone can settle this one for good.

## Names

**Fuzz Dump** is the owner's choice and the name on everything here.

A web search on 2026-12-13 found no game, app, toy or brand of that name. The
nearest things are Fuzz Dungeon, a surreal adventure for adults on Steam, and
fuzzdump, a small tool for programmers. No trademark register was searched
directly, for this name or any other here, and that is still to do before
the name goes on the site. One caution: "dump" has slang senses, and one of
them is rude.

The names below were proposed before the owner chose, and each was searched
on the web, the app stores, Steam and itch.io.
[research/law-and-names.md](research/law-and-names.md) has what was found for
each. Falling Fuzz Balls was the working name before Fuzz Dump, and was never
searched.

| Name        | Why it fits                                             | Found                                       |
| ----------- | ------------------------------------------------------- | ------------------------------------------- |
| Fuzz Huddle | The pile is a huddle, and a full row is a huddle closed | Nothing in the way                          |
| Fuzz Pile   | Says what you build                                     | Nothing in the way. "Piles" jars in Britain |
| Fuzz Cling  | Static cling: why they hold on, and why a row lets go   | Nothing in the way                          |
| Fuzz Flock  | A flock of fuzz, and a soft word                        | Nothing in the way                          |
| Fuzz Frizz  | What static does to them when a row clears              | Nothing in the way                          |
| Fuzz Cuddle | Warm, for the youngest players                          | Nothing in the way                          |
| Fuzz Settle | What every clump does                                   | Nothing in the way                          |

Others that came up clear: Fuzz Heap, Fuzz Nest, Fuzz Tuck, Fuzz Snug, Fuzz
Fill, Fuzz Rows, Fuzz Burrow, Fuzz Clutch, Fuzz Mound, Fuzz Rain, Fuzz Clump,
Fuzz Tumble Down. Names with something near them: Fuzz Fall, Fuzz Tumble, Fuzz
Stack, Fuzz Jumble, Fuzz Squish, Fuzz Drop, Fuzz Pocket, Fuzz Bundle. Names to
leave alone: Static Cling, Cuddle Pile, Fuzz Nestle, Fuzz Bunk, Huddle Up, Fuzz
Pack, Fuzz Snuggle.

Whatever the name, it must not use the classic game's name or anything built
on it.

## Decisions

Each is settled in the design and can be reopened.

1. **8 columns by 14 rows.** The sketch tried 12 sizes. Narrower boards clear
   rows sooner and show bigger fuzzballs. At 8 by 14 a square is about 31 px
   on a 390 px phone, a new player's game runs about 5 minutes and a casual
   player's about 7. Research gives 5 or 6 minutes for a phone sitting, so a
   casual game runs a little over one.
2. **Clumps of 3 and of 4.** With only the 7 shapes of 4, a new player in the
   sketch cleared 15 rows. With the sticks of 3 and the elbow added, 28. Small
   clumps fill small gaps, which is what a narrow board needs.
3. **Shapes arrive in stages.** 5 shapes at level 1, the 2 hooks at level 2
   and the 2 zigzags at level 3. A new player went from 28 rows to 40.
4. **Each shape is one kind of fuzzball.** Sticks are green and curly, the
   elbow red and spiky, the square pink with two tufts, the tee yellow with a
   top-knot, the hooks purple and fringed, the zigzags blue and round. You can
   tell a clump by outline alone, which matters. In the light palette full
   color keeps the 6 colors at least 34 apart, eyes with no green cones see 2
   of them 6 apart, and eyes with no color see 2 of them as one. The dark
   palette goes from 43 to 12, and to 0 with no color
   ([art/sight.md](art/sight.md)).
5. **The crowd deals.** See the table above. Against a shuffled bag of every
   shape, it cost a new or a casual player 1 row in the sketch, and a steady
   one 11 rows of about 200. The longest wait for a stick of 4 stayed under 23
   clumps in 95 games of 100. With any shape at any time, that wait was 60.
6. **The pile tells you where a clump lands.** See the table above.
7. **A clump settles for 500 ms,** and a move or a turn starts that again, 12
   times at most. Research shows that an endless settle breaks a game and that
   none at all makes a slip final.
8. **A turn that has no room squeezes** a square sideways or up, the nearest
   first. A turn that still has no room does nothing, with a small sound.
9. **What is cut loose falls.** See choice 2.
10. **Shake is earned and you fire it.** Research found that rescues players
    earn and time themselves are the best liked, and that closing holes is the
    strongest rescue there is. In the sketch a shake closed 7 holes and
    cleared between 2 and 3 rows on average, and 1 in 10 cleared none. With
    it, a casual player lasted 90 rows; without, 51.
11. **Rows cleared by a shake score less and give no static,** so one shake
    cannot pay for the next.
12. **The pocket holds 1 clump,** once for each clump you place.
13. **While a clear plays, you keep the controls.** The next clump is in the
    sky at once and you can move and turn it. It does not fall until the pile
    is at rest. A Drop you press early is kept and done then.
14. **Speed stops rising at level 15.** A clump then takes 1.3 s to fall the
    whole board with no help.
15. **Danger is shown once, softly.** The top 2 rows of the pile look worried
    when it is within 3 rows of the rim, with one sound going in and one coming
    out. Nothing flashes and nothing repeats. Research found alarms that repeat
    were the most disliked thing in the genre.
16. **No praise words.** Points and ×2, and that is all. It is the site's rule.
17. **Fuzzballs are never destroyed.** They hop off the board. It is the
    site's rule too.

## Design reference

### The board

- 8 columns by 14 rows inside the tray, and 2 rows of sky above the rim.
- Two rails stand at the sides and a floor joins them. The rim is a dashed
  line between the rails' tops.
- Every other column is a shade lighter: these are the lanes.
- The rails fill with static from the floor up. When they are full, their tops
  spark.
- A line of text for the player has its own place under the floor, so it never
  covers a clump.

### The clumps

![The 9 clumps](art/clumps-midnight.webp)

| Clump         | Fuzzballs | Kind             | From level |
| ------------- | --------- | ---------------- | ---------- |
| Stick of 3    | 3         | Green, curly     | 1          |
| Stick of 4    | 4         | Green, curly     | 1          |
| Elbow         | 3         | Red, spiky       | 1          |
| Square        | 4         | Pink, two tufts  | 1          |
| Tee           | 4         | Yellow, top-knot | 1          |
| Hook, right   | 4         | Purple, fringed  | 2          |
| Hook, left    | 4         | Purple, fringed  | 2          |
| Zigzag, right | 4         | Blue, round      | 3          |
| Zigzag, left  | 4         | Blue, round      | 3          |

A clump comes in lying flat, in the middle, with its lowest fuzzballs on the
last row of sky. Its fuzzballs look down as it falls and glance the way it
moves.

### Who comes next: the waiting crowd

- A **set** is one of every shape in play: 5 at level 1, 7 at level 2 and 9
  from level 3.
- The crowd starts as a set. Each clump that comes in is taken from the crowd
  at random.
- When the clumps left waiting are all one shape, a new set joins them. So
  the crowd always shows at least 2 shapes, and the next clump is never known.
- When a level brings new shapes, they join the crowd at once.
- **Waiting** draws the crowd small, always in the same order of shapes, in 1
  row when it fits and 2 when it does not.
- A clump in your pocket is not in the crowd.

### Moving, turning and settling

- Left and right move a column. Held, a move repeats after 167 ms, then every
  33 ms.
- Turn goes a quarter clockwise, Turn back a quarter the other way.
- A turn with no room tries these places in order and takes the first that
  fits: 1 left, 1 right, 1 up, 1 up and left, 1 up and right. A stick also
  tries 2 left, 2 right and 2 up.
- Move down goes a row at a time, every 45 ms while held, and scores nothing.
- Drop sends the clump straight down and sets it at once. It scores 1 point a
  row.
- On the pile a clump settles for 500 ms. A move or a turn starts the 500 ms
  again, up to 12 times, and then it stays.
- The next clump is in the sky as soon as one comes to rest, and waits 90 ms
  before it falls. It waits longer while rows clear: see Feel in numbers.

### Where a clump will land

![The pile tells you](mocks/storyboards/where-it-lands.webp)

- The lanes under the clump are lit from the rim to the floor.
- Every fuzzball the clump would come to rest on looks up, stands 12% taller
  and bobs gently.
- If the clump would leave no empty square under itself, those fuzzballs smile.
- With **Less motion** on, they look up and smile but do not stretch or bob.
- Nothing else marks the landing, and nothing is ever drawn in the empty
  squares.

### Clearing rows, and what falls

![A row clears](mocks/storyboards/a-row.webp)

- A row with a fuzzball in all 8 columns clears.
- Static runs along it from the left wall, 20 ms a square. Each fuzzball's fur
  stands on end as the static reaches it. 80 ms later it hops up, swells and
  fades, and leaves 4 tufts of fluff in its color.
- Then every group of fuzzballs that touch each other, and that has nothing
  under it, falls as one as far as it can. Groups nearer the floor go first.
- If a fall fills a row, that row clears too. This is a chain, and each wave
  of it is worth more.

![What is cut loose falls](mocks/storyboards/cut-loose.webp)

### Static and the shake

![The shake](mocks/storyboards/the-shake.webp)

- Clearing gives static: 1 for 1 row, 3 for 2 rows at once, 5 for 3 and 8 for 4. Each wave of a chain after the first gives 2 more.
- The meter is full at 12 and holds no more.
- With a full meter you can press **Shake** at any time a clump is in play.
- Every fuzzball stands on end, the board rattles, and each lets go at a
  moment of its own and tumbles straight down its column. Every hole closes.
- Rows that are full afterwards clear. Each scores 50 times the level. They
  give no static.
- The meter is empty again. The clump you were playing is still yours.

### The pocket

- **Pocket** tucks the clump in play away and brings in the next, or swaps it
  with the clump already tucked.
- You can use it once for each clump you place. Until then its button is dim.
- With an empty pocket, you get a clump you have not seen.

### Score, levels and speed

| Rows at once | Points, times the level |
| ------------ | ----------------------- |
| 1            | 100                     |
| 2            | 300                     |
| 3            | 600                     |
| 4            | 1,000                   |

- The second wave of a chain scores double, the third triple, and so on.
- Drop scores 1 point a row. A row cleared by a shake scores 50 times the
  level.
- The level goes up every 10 rows.
- A clump falls a row every 1,000 ms at level 1, and 16% faster each level:
  498 ms at level 5, 208 ms at level 10, 87 ms at level 15, where it stays.
- **Best** is kept on the device. Relaxed games keep their own, and a game
  that was relaxed for any part of it counts as one.

### The end of a game

- The game is over when a clump has no room to come in.
- A clump that would come to rest reaching above the sky has no room either,
  and ends the game the same way. It stays where it is and nods off with the
  pile. This is rare: a turn squeezed upward at the very top can do it.
- The pile nods off, the nearest to where the clumps came in first, 45 ms a
  square of distance.
- The card says "Game over", or "New best", with the score, the rows, the
  level and the best. Its button is **New game**.

### Controls

| Do        | Keys       | Swipe (the default touch)           | Tap a column                         | Buttons |
| --------- | ---------- | ----------------------------------- | ------------------------------------ | ------- |
| Move      | ← →        | Drag sideways anywhere on the board | Tap a column: the clump goes there   | ← →     |
| Turn      | ↑ or X     | Tap                                 | Turn button                          | ↻ Turn  |
| Turn back | Z or Ctrl  | None: 3 taps do the same            | None: 3 turns do the same            | ↺       |
| Move down | ↓          | Drag down                           | None                                 | ↓       |
| Drop      | Space      | Flick down                          | Tap the clump's own columns, or Drop | Drop    |
| Pocket    | C or Shift | Swipe up, or the Pocket button      | Pocket button                        | Pocket  |
| Shake     | S          | Shake button                        | Shake button                         | Shake   |
| Pause     | P or Esc   | Pause button                        | Pause button                         | Pause   |

- **Swipe.** The drag does not start on the clump: it moves the clump a column
  for each square your finger travels, from wherever you put it down. If you
  turn back, it counts from the furthest your finger went, so going back
  takes a whole square. The first 10 px decide whether the drag is sideways,
  down or up, and it stays that. A tap is under 10 px and under 250 ms.
- **Flick down** is 2 squares or more of downward travel within 160 ms. A
  slower drag down only moves down. **Flick to drop** is a switch, because a
  drop by accident is the complaint players make most about touch.
- **Tap a column** and **Buttons** need no dragging at all, which some players
  need.
- Pocket, Shake and the touch buttons are at least 56 px tall.

### Feel in numbers

| What                                       | Number                                  |
| ------------------------------------------ | --------------------------------------- |
| A sideways move glides to its place        | 63% of the way in 32 ms                 |
| A turn                                     | Shrinks to 88% and springs back, 110 ms |
| Landing                                    | Squashes 20% and springs back, 220 ms   |
| Static crossing the board                  | 160 ms                                  |
| A fuzzball's hop                           | 150 ms, half a square up, to 128% size  |
| A group falling 1 row, and 4 rows          | 125 ms, 215 ms                          |
| Drop to ready, no row cleared              | 90 ms                                   |
| Drop to ready, 1 row cleared               | 790 ms                                  |
| Drop to ready, 4 rows cleared              | 880 ms                                  |
| Drop to ready, a chain of 2                | 1,470 ms                                |
| A shake that clears 3 rows                 | 1,560 ms                                |
| The board's shake on 3 rows, 4 rows, Shake | 2.5 px, 5 px, 7 px, halving every 80 ms |
| A blink                                    | 120 ms, every 3 to 8 s                  |
| Dozing                                     | After 18 s under 2 others               |

"Ready" is when the next clump starts to fall. You can move and turn it the
whole time. The times were measured in the sketch, not worked out.

### Look

![The 6 kinds](art/kinds-midnight.webp)

- Flat color. No outlines, no gradients, no glow, no shadows.
- 6 kinds, told apart by outline as much as by color: blue and round, red and
  spiky, yellow with a top-knot, green and curly, purple and fringed, pink with
  two tufts.
- 2 dark oval eyes, each with a glint. No mouth: the eyes do all the talking.
- Two palettes, as elsewhere on the site: Midnight blue and Classic felt.
- Static is yellow in both.
- At 12 px a fuzzball is still its own shape, which the Waiting crowd relies
  on.

### What the fuzzballs do

| When                                 | They                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| Falling as a clump                   | Look down, and glance the way the clump moves                                |
| The clump will land on them          | Look up, stand taller, bob, and smile at a snug fit. This comes before worry |
| Their row is 1 short                 | Look at the gap                                                              |
| A clump lands beside them            | Wake                                                                         |
| Static reaches them                  | Fur on end, eyes wide, then a smile as they hop off                          |
| The pile is within 3 rows of the rim | The top 2 rows look worried                                                  |
| Left under 2 others for 18 s         | Doze                                                                         |
| A shake                              | All stand on end, then tumble                                                |
| The game is over                     | Nod off                                                                      |

Their eyes follow the game and never your finger or the pointer.

### Sound

29 sounds, all made by the scripts in [sound/](sound/), none recorded and none
taken from anywhere. Nobody has heard them yet: they have only been measured.

| Sound                               | When                                                                  |
| ----------------------------------- | --------------------------------------------------------------------- |
| move, step                          | A move sideways, a move down                                          |
| turn, squeeze, refuse               | A turn, a turn that had to squeeze, a move or turn with no room       |
| drop, land                          | A drop, and anything coming to rest on its own                        |
| pocket                              | A clump tucked or swapped                                             |
| crackle                             | Static running along a full row                                       |
| row-1 to row-4                      | 1 to 4 rows clearing, each longer and louder than the one before      |
| hop                                 | Each fuzzball of a row hopping off                                    |
| chain                               | A fall filling another row. The row's own sound is then a step higher |
| static-full                         | The meter filling                                                     |
| shake, tumble                       | The shake, and each fuzzball finding its place                        |
| worry, relief                       | The pile coming near the rim, and getting clear again, once each      |
| level, arrive                       | A new level, and a level that brings new shapes                       |
| over, best                          | The end of a game, and a new best                                     |
| start, pause, resume, count, button | The cards                                                             |

- Every sound goes with something you can see, since most phone play is
  silent.
- No sound has more than 3% of its energy under 200 Hz, which a phone speaker
  loses, or more than 0.1% above 6 kHz, where a small speaker turns harsh.
- What you hear most is quietest. A move peaks at -22 dBFS and a clear of 4
  rows at -4.
- **Resume** counts 3, 2, 1 before the clump moves again. The sketch does not
  do this yet: it resumes at once.
- No voices and no music.

### Cards, the bar and the words

- **The bar:** the game's name, **Pause** and **Menu**.
- **Under it:** Score, Level, Rows, and **Waiting**.
- **Under the board:** **Pocket**, with the clump in it, and **Shake**, with
  its meter.
- **Start card:** "Fill a row from wall to wall to clear it." **Play**, **How
  to play**.
- **Paused card:** "Paused". **Resume**, **New game**.
- **End card:** "Game over" or "New best", then "Score 12,400. 86 rows, level 9. Best 14,150." **New game**.
- **Lines under the board:** "Shake ready", "Level 2, new shapes", "Level 4".
- **How to play** is on [its own screen](mocks/screens/how-to-play.webp). Its
  first three paragraphs are the whole game:

  > Clumps of fuzzballs fall into the board. Move and turn each clump so it
  > fits. When you fill a row from wall to wall, it clears. If a clump has no
  > room to come in, the game is over.
  >
  > Waiting shows the clumps still to come, in no order. The fuzzballs your
  > clump will land on look up at it. They smile if it fits with no gap.
  >
  > Clearing rows builds static. When the meter is full, you can press Shake.
  > Every fuzzball lets go and tumbles down into the holes.

  Under them is the controls table, then Pocket, Score and Chains. On a phone
  the table has room for 2 columns: the keys, and the way to touch that is
  chosen in the menu.

- **A line for the catalog:** "Fit falling clumps of fuzzballs into rows, and
  shake the pile flat."

### Options

| Switch        | What it does                                                         |
| ------------- | -------------------------------------------------------------------- |
| Sound         | On or off                                                            |
| Less motion   | No board shake, no bobbing or tumbling spins, a quarter of the fluff |
| Light         | The Classic felt palette                                             |
| Relaxed       | Clumps never fall on their own. The score goes to the relaxed best   |
| Touch         | Swipe, tap a column, or buttons                                      |
| Flick to drop | Whether a flick down drops the clump                                 |

### Accessibility

- Every kind differs in outline, so no fact is carried by color alone.
  [art/sight.webp](art/sight.webp) shows the kinds as other eyes see them.
- Nothing flashes. The brightest thing is a thin line of static for 160 ms.
- The whole game can be played without dragging, and the whole game can be
  played from the keys.
- **Less motion** follows the device's setting to start with.
- The game pauses itself when its page is hidden.
- The line under the board is read out by a screen reader. The board itself is
  a picture, so a build should also say each clump as it comes in and what
  each clear did.
- **Relaxed** takes the clock away for anyone who wants or needs that.

### Fuzzley flavor

- Static is what the site already calls a fuzzball's charge, and fur on end is
  how it already shows. Here it clears rows and powers the shake.
- Fuzzballs hold on to each other, look at things, doze and wake. They are
  never broken, popped or thrown away.
- The game stays calm. Its one alarm sounds once.

## The sketch, and what it measured

[sketch/](sketch/) holds the rules as plain functions, 4 players made of dice,
and a script that plays thousands of games and writes
[sketch/results.md](sketch/results.md). The players were first set on the
familiar game of this kind, so that they last about as long there as people of
each sort do. Then every number above was tried against others.

| Player | Rows, familiar game | Rows, this design | Minutes | Shakes |
| ------ | ------------------- | ----------------- | ------- | ------ |
| New    | 16                  | 40                | 4.8     | 2.2    |
| Casual | 38                  | 90                | 7.2     | 4.2    |
| Steady | 88                  | 195               | 10.9    | 6.5    |

- A player who never slips did not lose in 12 games of 1,000 clumps, without
  ever being shown the next clump.
- The bots are not people. They never slide a clump under an overhang, they
  slip by dice, and they do not get tired. What they give is how one rule
  compares with another, not how long a person will last.

## The mocks

Everything in [mocks/](mocks/) is drawn by the playable sketch itself, so the
pictures cannot disagree with the rules.

- **[mocks/play.html](mocks/play.html)** is the sketch as one page. Open it in
  a browser and play, with keys, touch or a mouse, and with sound.
- **Storyboards**, each a moment in a few pictures with the time of each:
  [a-clump](mocks/storyboards/a-clump.webp),
  [where-it-lands](mocks/storyboards/where-it-lands.webp),
  [a-row](mocks/storyboards/a-row.webp),
  [four-rows](mocks/storyboards/four-rows.webp),
  [cut-loose](mocks/storyboards/cut-loose.webp),
  [a-chain](mocks/storyboards/a-chain.webp),
  [the-shake](mocks/storyboards/the-shake.webp),
  [the-pocket](mocks/storyboards/the-pocket.webp),
  [waiting](mocks/storyboards/waiting.webp),
  [looking](mocks/storyboards/looking.webp),
  [near-the-rim](mocks/storyboards/near-the-rim.webp),
  [game-over](mocks/storyboards/game-over.webp),
  [new-shapes](mocks/storyboards/new-shapes.webp).
- **Screens:** [phone](mocks/screens/phone.webp),
  [phone-light](mocks/screens/phone-light.webp),
  [small-phone](mocks/screens/small-phone.webp),
  [wide](mocks/screens/wide.webp),
  [wide-light](mocks/screens/wide-light.webp),
  [start](mocks/screens/start.webp),
  [how-to-play](mocks/screens/how-to-play.webp),
  [paused](mocks/screens/paused.webp),
  [shake-ready](mocks/screens/shake-ready.webp),
  [touch-buttons](mocks/screens/touch-buttons.webp),
  [tap-a-column](mocks/screens/tap-a-column.webp),
  [menu](mocks/screens/menu.webp).
- **Clips with sound,** 30 pictures a second:
  [a-row](mocks/clips/a-row.mp4), [four-rows](mocks/clips/four-rows.mp4),
  [a-chain](mocks/clips/a-chain.mp4), [the-shake](mocks/clips/the-shake.mp4).

## The assets

- **[art/fuzz.mjs](art/fuzz.mjs)** draws every fuzzball, mood, bolt, spark and
  tuft from numbers. Nothing was traced or copied.
- **Sheets:** [the 6 kinds](art/kinds-midnight.webp) and
  [in the light palette](art/kinds-felt.webp),
  [the 9 clumps](art/clumps-midnight.webp) and
  [in the light palette](art/clumps-felt.webp), and
  [the kinds as other eyes see them](art/sight.webp) with
  [its numbers](art/sight.md).
- **[art/svg/](art/svg/):** each kind at rest and with fur on end in both
  palettes, each clump, and the spark, as files of their own.
- **[sound/sprite.m4a](sound/sprite.m4a)** with
  [where each sound is in it](sound/sprite.json),
  [what each measures](sound/measures.md), [a picture of each](sound/sheet.webp)
  and 4 short [reels](sound/reels/) of sounds in the order a moment plays them.

## Risks, and what is not verified

- **Nobody has played it.** Only bots have. Whether it is fun is not known.
- **The pile's way of showing a landing is new** and gentler than a drawn
  mark. It reads well in pictures. Whether it is enough at speed, on a small
  phone, needs people. If it is not, the lit lanes and the bobbing can be made
  stronger without drawing anything where the clump will land.
- **Playing without knowing the next clump** is harder to plan. The bots lost
  almost nothing by it, but they never looked ahead much.
- **Nobody has heard the sounds.** They pass their measures, which is not the
  same as sounding right.
- **The touch numbers are first guesses.** No game publishes its own.
- **No trademark register was searched** for the name, only the web. "Dump"
  also has a rude slang sense.
- **The research on what may be taken from other games is a reading of public
  sources, not legal advice.** It rests mainly on one United States ruling of 2012. The 6 things the owner listed are among the things that ruling named,
  and the design keeps all 6 out.
- **Some sources in the research are named in words only,** because their
  addresses contain the word this folder may not use.
- **How to play** is longer than its card on a phone and scrolls.

## Not in this design

- A plan to build it. A build would use Phaser, as the site's games do. The
  sketch is plain canvas code written to try the rules, not code to ship.
- Levels with goals, a mode against the clock, and play against another
  person.
- Any start with fuzzballs already on the board. If one is ever wanted, it
  should be a picture set out by hand, such as a heart to tidy away, and never
  rows of junk.
- Music.
- Translations.

## What other games teach

The 5 notes in [research/](research/) each end with what they suggest. In
short:

- **[What may be taken](research/law-and-names.md).** The rules of a game are
  free to use. The particular look of one is not. A court listed what it
  counted as that look, and the owner's 6 points are on that list.
- **[Rules of the genre](research/falling-block-rules.md).** A fair dealer
  matters more than any other rule, a settle delay must have an end, and speed
  should stop rising for casual players. The note favors the usual board and
  shapes. This design departs from it on purpose, and the sketch says what
  that costs and buys.
- **[Variants and living pieces](research/variants-and-living-pieces.md).** No
  well-known falling-block game has fuzzy creatures for pieces, so the ground
  is open. Rescues that players earn and fire are liked. Rescues sold or
  forced are not.
- **[Touch and access](research/touch-input-and-accessibility.md).** Drops by
  accident are the top complaint. A drag that does not start on the piece
  beats one that does. There must be a way to play with no dragging.
- **[Feel, sound and pace](research/feel-sound-and-pacing.md).** A clear
  should take about half a second. Most phone play is silent. A sitting is 5
  or 6 minutes.

## How this was made

- **No code was read:** not the site's, not another game's, and not the
  scripts of other designs in this repository. The house look and words came
  from the prose of earlier design documents, the writing rules, and pictures.
- **No asset was copied.** Every shape is drawn from numbers in
  [art/fuzz.mjs](art/fuzz.mjs), every sound is made from sine waves and noise
  in [sound/](sound/), and no picture, sound or font file came from anywhere
  else.
- **The research read about other games.** It did not open their code or take
  their pictures.
- **The word this folder may not use** is checked for by searching every
  file in the folder, in any case, for the word's first 5 letters. The search
  finds nothing.
- **Other games whose names are built on that word** are described in the
  research, not named, at the owner's word. That is checked by searching
  every file in the folder, in any case, for the word's first 4 letters and
  for its last 4, which finds nothing either. No name is shortened to
  initials that stand for the word. Where a source's address held such a
  name, the address was dropped and the source is cited in words.

To make everything again, from this folder:

```sh
node sketch/report.mjs      # the measurements, about 6 minutes
node sound/make-sounds.mjs  # the sounds and their measures
node art/make-art.mjs       # the sheets and the SVG files
node mocks/make-mocks.mjs   # the page, storyboards, screens and clips
```

The scripts need Node, the repository's installed packages for Prettier and
sharp, Chrome and ffmpeg.
