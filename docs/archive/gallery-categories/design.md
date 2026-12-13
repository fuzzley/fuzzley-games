# Game gallery: tags, rows and a look for each row

A design for the site's gallery, built on 2026-12-12 and archived the same
day, at the owner's word, from `docs/gallery-categories/`. It replaces a
game's one category with tags, makes each row of the home page a rule over
those tags, and gives each row a color and a fuzzball of its own.
[As built](#as-built) says where the build differs from it.

The owner asked for it on 2026-12-12, saw three home layouts mocked at phone
size, and chose layout B, tinted shelves, the same day:
[What the owner decided](#what-the-owner-decided). The owner's copy, with the
same pictures, is the Claude Doc "Game gallery: layout and category look".

What is in this folder:

| Path             | Holds                                                                       |
| ---------------- | --------------------------------------------------------------------------- |
| `design.md`      | This document                                                               |
| `row-colors.mjs` | Works out each palette's shelf tints, and how the page's words read on them |
| `mocks/`         | 6 pictures, and `make-mocks.mjs`, which draws them                          |
| `mocks/widgets/` | Each picture as code, and the 3 parts they share, named with a leading `_`  |

The mocks are a phone 390 px wide in the Soft pastel palette unless they say
otherwise. Game pictures are simplified drawings, not screenshots.
[Regenerating](#regenerating) has the commands.

## What the owner decided

- **Layout B, tinted shelves.** Layouts A (a mascot beside a plain heading)
  and C (a strip of chips above one feature card) were drawn and not chosen.
- **Duplicates are allowed.** A game can sit in more than one row.
- **Fuzzley Originals is a row of its own, above Solitaire.**
- **A game carries several tags** from one standard list, not one genre, so
  search and later filters can read them.
- **The look is modest.** Each row is slightly its own, leaning on fuzzballs
  where that comes easily.

The owner chose the layout and left the smaller choices to the design. These
are the design's, and each is cheap to change before or during the build:

- The fuzzballs carry the props drawn in [The row kit](#the-row-kit).
- The fuzzballs stay still: no blink, no hop.
- Solitaire has the 8 families in [Solitaire's families](#solitaires-families).
- The tag list is the one in [Tags](#tags).
- Originals' line is "Fuzzball games you’ll only find here." The other rows
  keep today's lines.

## Why change it

The site lists 51 games in three categories: Solitaire (41), Classics (5)
and Arcade (5). Three things have outgrown that:

- **Classics says how old a game is, not what kind it is.** Fuzz Flux and
  Liana's House of Loom, both new and both the site's own, sit under it for
  want of anywhere else.
- **The site's own games have no place together.** Four of them are spread
  across two categories.
- **One category for each game can't feed search or filters.** Fuzz Flux is
  an original, a puzzle and a match-3 at once.

## Tags

A game has any number of tags, from one list. `Game.category` goes, and
`Game.tags` takes its place.

| Tag           | Games today                                                        |
| ------------- | ------------------------------------------------------------------ |
| Originals     | Fuzz Flux, House of Loom, Brick Fuzz Pop, Rickaashay               |
| Solitaire     | all 41 card games                                                  |
| Cards         | all 41 card games                                                  |
| Puzzle        | Minesweeper, Sudoku, Fuzz Flux                                     |
| Logic         | Minesweeper, Sudoku                                                |
| Match-3       | Fuzz Flux                                                          |
| Board         | Reversi (coming soon)                                              |
| Arcade        | Asteroid Breaker, Brick Breaker, Snake, Brick Fuzz Pop, Rickaashay |
| Brick breaker | Brick Breaker, Brick Fuzz Pop, Rickaashay                          |
| Dress-up      | House of Loom                                                      |
| Decorating    | House of Loom                                                      |

Each solitaire game also has one family tag, such as Klondike:
[Solitaire's families](#solitaires-families).

"Classic" is not a tag. Solo, 2 players and Quick (5 minutes or less) need
none either, since the catalog already holds each game's players and
minutes. A New filter would need the date each game was added.

Cards and Solitaire hold the same 41 games today. Cards is kept for search,
for the felt stage and for the first card game that is not solitaire.

### Rows

A row is a name, a line under it, a look, and the tags whose games it shows.
A new row later is a new rule, with no change to the games.

| Row               | Shows games tagged | Games | Line under the name                   |
| ----------------- | ------------------ | ----- | ------------------------------------- |
| Fuzzley Originals | Originals          | 4     | Fuzzball games you’ll only find here. |
| Solitaire         | Solitaire          | 41    | Card games for one player.            |
| Puzzles           | Puzzle or Board    | 4     | Puzzles and board games.              |
| Arcade            | Arcade             | 5     | Action games you play in real time.   |

- **A row leads with games no earlier row has shown.** Fuzz Flux leads
  Originals, so it comes last in Puzzles, after Minesweeper, Sudoku and
  Reversi. Within each half the catalog's order holds.
- **Board games share Puzzles** until there are enough for a row of their
  own.
- **A row's address is `/category/<row>`:** `originals`, `solitaire`,
  `puzzles` and `arcade`. `/category/classics` redirects to
  `/category/puzzles`.

### Where a tag's chip leads

- **A tag a row shows** leads to that row's page: Puzzle and Board to
  Puzzles.
- **A solitaire family** leads to the Solitaire page, at that family's
  heading.
- **Any other tag,** such as Logic or Match-3, has a page of its own at
  `/category/<tag>`: a plain grid in the palette's accent, with the plain
  fuzzball.

## Home page

![The home page on a phone, as four tinted shelves](mocks/home-b-shelves.webp)

Each row sits on a shelf: a rounded panel in the row's tint, with the row's
fuzzball peeking over its top edge at the right.

- **A shelf** is inset 8 px from the screen's edges on a phone, with corners
  of 20 px. Shelves stand 40 px apart, which is the room the fuzzball peeks
  into.
- **Inside a shelf** nothing changes from today's row: the name, the count,
  "See all", the line, then the tiles, which scroll sideways on a phone.
  Tiles, Play buttons and links keep the palette's accent.
- **The Originals shelf** is the featured row, with no separate banner. Its
  pictures are 1.3 times as large, its name a size larger, and its top edge
  is scalloped like fur. No other shelf has the trim.
- **The page** is about a sixth longer on a phone than today's.

![The home page on a desktop](mocks/home-b-desktop.webp)

On a desktop the Originals shelf shows all 4 of its games in one line, and
the other shelves keep today's 6 to a row. The header's links become
Originals, Solitaire, Puzzles and Arcade. Below the `lg` breakpoint the
header has no links today, and that stays.

## The row kit

![Each row's fuzzball and color](mocks/row-kit.webp)

Each row has two things of its own, a color and a fuzzball. Everything else
is shared, so the page still reads as one site.

| Row               | Color  | Fuzzball                                                |
| ----------------- | ------ | ------------------------------------------------------- |
| Fuzzley Originals | Violet | A huddle of 3, the side two in pink and teal, a sparkle |
| Solitaire         | Green  | Two cards tucked behind it                              |
| Puzzles           | Blue   | Looks up at three small blocks                          |
| Arcade            | Coral  | Speed lines behind it and a spark                       |

- **The fuzzball** is `fz-fuzzball` from `@fz/ui`, which already takes a
  color and a face. Only the props are new art, each a few shapes.
- **Puzzles' fuzzball looks up,** with `fz-fuzzball`'s `plead` face, the
  one row that needs more than the resting face. So `@fz/ui` needs no new
  input.
- **The fuzzballs are decoration.** They are hidden from screen readers and
  take no pointer.
- **They stay still.** A blink or a hop can come later without touching the
  layout.

### Colors in each palette

Each of the four palettes gains four roles, one for each row's color:

| Palette       | Violet    | Green     | Blue      | Coral     |
| ------------- | --------- | --------- | --------- | --------- |
| Classic felt  | `#6d3fc8` | `#2f7d4f` | `#2f6fd0` | `#d9552f` |
| Soft pastel   | `#6d3fc8` | `#348275` | `#3a6fd8` | `#e8603f` |
| Casino night  | `#a487f0` | `#4fbf8a` | `#5b9bf5` | `#f0774f` |
| Midnight blue | `#b095ff` | `#58c9a3` | `#6aa8ff` | `#ff8a66` |

A shelf's tint is its row's color mixed into the palette's raised panel,
`color-mix(in srgb, <color> <share>, var(--fz-panel-raised))`. The share is
14% in the two light palettes and 10% in the two dark ones. The fuzzball
takes the color at full strength.

![The home page in Casino night](mocks/home-b-casino.webp)

`row-colors.mjs` works out the tints and how the page's words read on them.
These are the lowest contrasts across a palette's four shelves:

| Palette       | Text | Muted text | Accent |
| ------------- | ---- | ---------- | ------ |
| Classic felt  | 13.4 | 4.7        | 4.1    |
| Soft pastel   | 12.1 | 4.7        | 5.3    |
| Casino night  | 11.0 | 5.1        | 6.3    |
| Midnight blue | 9.8  | 4.5        | 5.8    |

- **Text and muted text clear 4.5:1 on every shelf,** the level
  `tokens/contrast.spec.ts` holds the palettes to. The build adds each
  shelf to that spec's pairs. Midnight blue's green shelf is the closest,
  at 4.54.
- **The dark palettes stop at 10%.** At 12%, muted text on Midnight blue
  falls to 4.4.
- **Classic felt's accent is 4.1 on a shelf.** That clears the 3:1 the spec
  asks of an accent, and misses 4.5. A share of 7% in that palette reaches
  4.5 with fainter shelves, where 8% leaves the violet shelf at 4.48. The
  design keeps 14%.

Only Soft pastel and Casino night are drawn. Classic felt and Midnight blue
are worked out in numbers, and the build should look at both on a real page.

## Row pages

![The Solitaire page, grouped by family](mocks/page-solitaire.webp)

A row's page opens with a band in the row's tint, holding its fuzzball, its
name, its line and its count. Under it:

- **Solitaire's 41 games sit under family headings,** not in one grid. A
  line of chips under the band jumps to each family.
- **The other three pages are short enough to stay one grid.**

### Solitaire's families

The grouping is the design's, for the owner to correct:

| Family               | Games                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| Klondike             | Klondike, Double Klondike, Easthaven, Yukon, Canfield                                                |
| Spider               | Spider, Spiderette, Scorpion, Simple Simon, Mrs. Mop                                                 |
| FreeCell             | FreeCell, Baker’s Game, Challenge FreeCell, Eight Off, Seahaven Towers, Penguin                      |
| Forty Thieves        | Forty Thieves, Maria, Limited, Lucas                                                                 |
| Fans and open rows   | La Belle Lucie, Trefoil, Bristol, Flower Garden, Baker’s Dozen, Bisley, Beleaguered Castle, Fortress |
| Pairs                | Pyramid, Nestor, Monte Carlo, Aces Up                                                                |
| One pile             | TriPeaks, Golf, Black Hole, All in a Row                                                             |
| Sorting and counting | Montana, Blue Moon, Calculation, Grandfather’s Clock, Poker Squares                                  |

## Game page

![A game's page, with its tags as chips](mocks/page-game.webp)

- **The link back reads "All games"** and leads to the home page. A game in
  several rows has no one category to go back to.
- **The game's tags are chips,** under its players and length and above
  Play. A tag a row shows comes first, in that row's tint with its
  fuzzball. The rest are plain. [Where a tag's chip leads](#where-a-tags-chip-leads)
  says where each goes.
- **The felt stage is for a game tagged Cards.** Today the page asks the
  category for its `surface`, which goes with the category.

## Search

Search is not drawn, since its results keep today's look.

- **It reads tags.** A game's search text gains the names of its tags, its
  rows and its solitaire family, so "logic", "match-3" and "originals" find
  games.
- **Its results are one grid,** not a grid for each category, so a game
  with several tags shows once. Games whose name matches come first, then
  the rest, each in the catalog's order.
- **Results have no shelves.** The tints and fuzzballs belong to the home
  page and the row pages.
- **The heading, the count and the message for no match are unchanged.**

## What gets built

Five steps. The site works after each, so they can land one at a time:

1. **Tags and rows in the catalog.** `Game.tags` replaces `Game.category`,
   and the rows are a list beside the tags. The home page shows the 4 rows
   in today's look, with duplicates, and the header's links follow.
   `/category/classics` redirects.
2. **Game page and search.** "All games", tag chips, tag pages, the felt
   stage by tag, and one grid of results.
3. **Row colors.** The four roles in each palette in `@fz/style`, the tint
   rule, and the shelves' pairs in the contrast spec.
4. **Shelves and fuzzballs on the home page.**
5. **Row pages.** The tinted band, and Solitaire's families with their
   chips.

Steps 1 and 2 change how the gallery works and add no new look. Steps 3 to
5 add the look.

### Left out

- **Filters.** Solo, 2 players, Quick and New are not in this build. Layout
  C's strip of chips, above the shelves, is how they would arrive.
- **Movement.** No blink or hop.

### Not checked

- **Arcade's line.** Brick Fuzz Pop and Rickaashay read as games aimed one
  shot at a time, so "in real time" may need a new wording. The build keeps
  today's line.

## As built

All five steps are built. Where the build differs from the design above,
or settles what it left open:

- **The header's 4 links fit** from the `lg` breakpoint up. Below `xl` its
  gaps are a little tighter, so the search box keeps room for its
  placeholder.
- **Classic felt and Midnight blue** were looked at on the real pages, and
  read as their numbers say.
- **A tag's page has a plain band:** the panel, a shade off the page, the
  plain fuzzball in the accent, and no line under its name.
- **Chips are 32 px tall,** the tags' and the Solitaire page's jump links
  alike, where the mocks draw 36.
- **The Solitaire page's strip has no All chip.** Its links jump to a
  heading and choose nothing, so none is drawn as chosen.
- **A jump stops 16 px below the window's top** and moves the focus to its
  heading. The family chips on a game's page land there too.
- **The band's fuzzball is the shelves' size,** a little smaller than the
  mock's.
- **The props' colors,** and the huddle's pink and teal, are in the site's
  `row_mascot/_inks.scss`, the one stylesheet where the site writes colors
  of its own.

## Regenerating

Run from the repository's root, after `yarn install` in `frontend/`:

```sh
node docs/archive/gallery-categories/mocks/make-mocks.mjs            # every picture
node docs/archive/gallery-categories/mocks/make-mocks.mjs row-kit    # one
node docs/archive/gallery-categories/mocks/make-mocks.mjs --widget row-kit
node docs/archive/gallery-categories/row-colors.mjs
```

`--widget` prints a picture as the one line a Claude Docs widget is made
from, which is how the owner's copy holds the same drawings.
