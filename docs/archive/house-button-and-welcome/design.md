# Liana's House of Loom: House in the game, and Liana's welcome

A design, built the same day: [As built](#as-built) says where the build
differs. It changes two things in Liana's House of Loom as it is on the
site, whose own design is
[`docs/archive/fuzz-dress-up/design.md`](../fuzz-dress-up/design.md):

- **House moves into the game.** The button that opens the house card, where
  a player picks a room, leaves the bar and sits on the stage, with an icon
  of its own.
- **Liana welcomes a new player.** Someone who starts with nothing kept meets
  Liana first. She asks whether to grant wishes at the front door or just
  play.

The owner asked for both on 2026-12-03, saw every option mocked at phone
size, and chose the same day: [What the owner decided](#what-the-owner-decided).
No choice is open.

What is in this folder:

| Path             | Holds                                                                      |
| ---------------- | -------------------------------------------------------------------------- |
| `design.md`      | This document                                                              |
| `mocks/`         | 7 pictures, and `make-mocks.mjs`, which draws them                         |
| `mocks/widgets/` | Each picture as code, and the 6 parts they share, named with a leading `_` |

Every picture is drawn by the script and can be drawn again from nothing.
[Regenerating](#regenerating) has the commands. The mocks are a phone 390 px
wide in the dark palette, redrawn as plain shapes from measurements of the
game running. They show where things go and how big they are. The game's own
art stands in the build.

## What was asked, and where it is answered

| Asked for                                                       | Answered in                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The button that chooses a room is in the game, not the outer UI | [Where House sits](#where-house-sits)                                                |
| A unique, themed icon, not the site's Home                      | [The icon](#the-icon)                                                                |
| Easy to reach                                                   | [Where House sits](#where-house-sits), [How House behaves](#how-house-behaves)       |
| When a player first starts, an animated dialog with Liana       | [Liana's welcome](#lianas-welcome), [How it moves](#how-it-moves)                    |
| It asks for the more challenging door mode or free-form play    | [What each choice does](#what-each-choice-does)                                      |
| Mock both, and let the owner choose where there are options     | `mocks/`, and [What the owner decided](#what-the-owner-decided)                      |
| Design, do not implement                                        | This folder, written first. The owner then asked for it built: [As built](#as-built) |

## What the owner decided

All 4 on 2026-12-03, from the mocks. Each is the option the design
recommended.

| Question                  | Chosen                       | Over                                                |
| ------------------------- | ---------------------------- | --------------------------------------------------- |
| Where House sits          | A. The stage's fourth corner | B. A door plate over the stage. C. In the top panel |
| The House icon            | 1. Dollhouse                 | 2. Sewn house. 3. Bow house. 4. Fuzzball at home    |
| The welcome's layout      | 1. A card in the middle      | 2. A sheet under the fuzzball                       |
| Where Just play takes you | The house card               | The Dressing room. Straight into one room           |

[The options not chosen](#the-options-not-chosen) keeps each of the others
and why it lost.

## As built

Built on 2026-12-03, at the owner's word, as designed but for these:

- **The welcome opens silent.** A browser lets a page sound only after a
  tap, and the welcome opens as the page loads, before any. The house
  card's sound and the hop are left out. A choice still sounds the button's
  press.
- **After Clear history it opens as the settings close,** not over them.
  It waits for whatever card is open.
- **On a phone on its side** the card is wider and shorter: Liana, smaller,
  stands over her words and the hint on the left, and the choices stand
  beside them, as the house card sets Liana beside its house there. The
  mock is a phone held upright, where the card would have to scroll.
- **Less motion shows the card at once,** rather than fading it in. The
  game's Less motion stills every motion on the page.
- **Liana is one picture.** Her plaits don't swing apart from her: she
  tilts a little as she lands from the hop. Her eyes turn to the choice she
  looks at.
- **Just play's picture is the player's parlor,** as the house card draws
  it.
- **House on the light stage.** On the Plain backdrop's floor House keeps 3
  to 1 or more behind every fur but Cotton white. Behind white fur the light
  palettes deepen the floor toward the berry, and House keeps 1.4 to 1.5 to
  1, its white icon and padded edge left to show it. Against the 8 other
  backdrops and a room's floor, whose colors are the player's, it is held
  to nothing.
- **A welcome that can't be loaded,** as offline, is left out, and the game
  plays on, its welcome still waiting. It is tried again as the page next
  loads.
- **Grant wishes' line** reads "Grant 3 wishes for each request at the
  front door.", talking to the player and naming them as the game does,
  rather than the first draft's "Visitors come to the door with 3 wishes
  each.", which the mocks keep.
- **Esc, or a tap beside the card, leaves the player where they are:** the
  Dressing room in a new game, or wherever a game kept while its welcome
  waited, as one whose welcome couldn't be loaded, stood.
- **The game's design keeps its pictures.** The sketch and mocks in
  `docs/archive/fuzz-dress-up/` still draw House in the bar, as its design says
  where it lists them. Drawing them again would add every picture to the
  repository's history a second time.

## Why House is hard to find today

- **It looks like the site's Home.** The bar holds both: the site's Home at
  its left end, and the game's House among Sound and How to play. House is
  the same drawing with a chimney, in the same color, with no word.
- **It is outside the game.** The bar is the site's strip of Sound, How to
  play and Settings. Everything else that changes the game is on the stage,
  the panel or the shelf.
- **Nothing points at it.** A game begins in the Dressing room. The house
  and its 7 other places are found only by pressing a button that looks like
  the way out.

## The House button

### Where House sits

![A phone screen in the Parlor with a round berry button on the stage's bottom right corner, and a bar with no House](mocks/house-a-corner.webp)

House is a round button on the stage's fourth corner, bottom right. The
stage has 3 corner buttons today: Undo top left, Surprise me top right,
Restart bottom left. House takes the one corner left.

- **The same size and inset as the other three:** a tap box 44 px across,
  10 px in from the stage's edges, round the button the layout draws, 40 px
  across on a phone and 48 px at desk size. On the phone measured, the
  stage is 275 px square and the button's box starts 221 px across and
  221 px down it.
- **The same place everywhere.** In the Dressing room, in each room and
  through a request or a guest's visit, on a phone and at desk size.
- **What it covers.** In a room, the bottom 24 px of whatever stands in the
  Corner spot, which is 107 px tall there. The rest of the thing still takes
  a tap. In the Dressing room the corner is bare.
- **The bar loses House** and nothing takes its place. It keeps Home, the
  game's mark and title, Sound, How to play and Settings, by the rules it
  has.

### How House looks

- **Liana's berry, with a white icon.** Berry is the color of Liana's fur
  and of the house card's stitching, a color no shelf has: `#ea2066` in the
  dark palette and `#c51648` in the light. No other button in the game is
  berry, so it reads as the way to her house and not as a fourth tool
  beside Undo.
- **A padded edge,** as the design gives everything that can be pressed, in
  the berry's deep shade: `#b11e57` dark, `#98173d` light.
- **Contrast.** The white icon stands at 4.3 to 1 on the dark palette's
  berry and 5.9 to 1 on the light's. The button stands at 3.7 to 1 on the
  dark stage. [As built](#as-built) has the light stage's.
- **No word on it.** Its name is House, said by a tooltip and to a screen
  reader. The welcome's last line and How to play teach it.

### The icon

![Today's two look-alike houses, then 4 candidates, each large, on a plain button and on a berry one](mocks/icons.webp)

The icon is the Dollhouse: a roof over a house cut open, with a floor across
it and a wall under the floor, so it shows rooms. It is the house card in
small, and the house card is what the button opens.

It is drawn like the site's other icons, a line 2 units wide with round ends
and corners on a 24 unit square, shown 22 px across on the button:

```text
M2.5 11 12 3.5l9.5 7.5M5 9.5V20.5h14V9.5M5 15h14M12 15v5.5
```

The Home-with-a-chimney drawing goes. Only this game's bar drew it, so the
Dollhouse takes its name, `house`, in the shared icon set.

### How House behaves

- **A tap opens the house card,** as the bar's button did, with the house
  card's sound.
- **It is never dimmed.** Undo dims with nothing to undo. House always has
  somewhere to go.
- **While the house card loads,** the button shows it is busy, as the bar's
  did. The card is loaded the first time it is asked for.
- **H opens the house,** beside the stage's Z, S, D and C. Like them it
  does nothing with Ctrl, Alt or Cmd held, or while a card is open.
- **Tab reaches it after Restart,** last of the stage's buttons.
- **During a visit** it does what the bar's did: the house card opens over
  the visit, and the visit is as it was when the card closes.

## Liana's welcome

### When it shows

On 2026-12-04 the owner changed this: the welcome opens as every page
loads, over the place the player left, and a visit in play is not kept
for the next load. The rules below are the first build's.

- **To a player with nothing kept.** The page loads, finds no game on the
  device, and the welcome opens over the Dressing room.
- **Until it is answered.** A player who reloads before choosing sees it
  again. Once a choice is made, or it is closed, it does not come back, even
  if nothing else was done.
- **After Clear history,** in the settings drawer, which begins a game
  with nothing kept. The welcome opens then and there, without a reload.
- **Never to a player who has a game already.** A game kept from before
  this change counts as welcomed. So does one taken up from a bug report.

### The card

![The welcome as a card over the dimmed Dressing room: Liana over its top edge, her hello and question, two pictures to tap, and a hint about House](mocks/welcome-a-card.webp)

A card in the middle of the page, over the Dressing room dimmed. It is sewn
in berry as the house card is, the other place Liana talks. Top to bottom:

- **Liana,** looking over the card's top edge, with her bows and plaits.
- **Her name, her hello and her question.**
- **Two choices side by side,** each one button: a picture, a title and a
  line. The pictures are the house card's own drawings, the Front door for
  Grant wishes and a decorated room for Just play.
- **A hint about House,** with the Dollhouse beside it.

In the mock the card is 350 px wide and 446 px tall on a page 390 px wide.
Each choice is a button 151 px wide and 206 px tall with a picture 119 px
square, far past the 44 px a finger needs. At desk size the card keeps that
width and sits in the middle.

### The words

| Part          | Words                                                               |
| ------------- | ------------------------------------------------------------------- |
| Her name      | Liana                                                               |
| Her hello     | Hi, I'm Liana. Welcome to my house!                                 |
| Her question  | What would you like to do first?                                    |
| First choice  | **Grant wishes** Grant 3 wishes for each request at the front door. |
| Second choice | **Just play** Dress up and decorate. Anything goes.                 |
| Hint          | Tap House any time to change rooms.                                 |

Her hello is the line the game has. "Anything goes" is what the Dressing
room's panel already says of free play. The words are a first draft, and
follow the `player-text` skill.

**On the house card,** Liana's line for a game with no star yet changes from
her hello to "Tap any room to go in." She has said hello on the welcome, and
the house card is where Just play lands.

### What each choice does

- **Grant wishes** opens Request 1, First customer, as tapping its tile at
  the front door does: the bell, the fuzzball at the door, its 3 wishes and
  Start. It does not open the front door's list, where 40 of 42 tiles are
  locked on a first visit. Since the welcome opens on every load
  (2026-12-04), a player with a star already goes to the front door's list
  instead.
- **Just play** opens the house card, where the player picks any room, the
  Dressing room among them. It shows the whole house once, which is what
  House opens from then on.
- **Esc, or a tap outside the card,** closes it on the Dressing room, where
  a game begins today. Nothing is lost, and both ways of playing are a tap
  on House away.
- **There is no Close button.** Both choices close it, and so does Esc.

### How it moves

![Four moments: the page dims and the card rises, Liana hops over its edge, her words and the choices come in, and a tap closes it](mocks/welcome-motion.webp)

Under a second from the page dimming to both choices in place.

| When  | What happens                                                                                         |
| ----- | ---------------------------------------------------------------------------------------------------- |
| 0.0 s | The page dims and the card rises into place                                                          |
| 0.2 s | Liana hops up over the card's top edge. Her plaits swing after her                                   |
| 0.6 s | Her words come in, then each choice pops in, the first before the second                             |
| Idle  | She breathes, blinks about every 4 s, and looks at the choice under a finger, a pointer or the focus |
| A tap | She beams, with the glad face the house card shows. The choice presses in and the card closes        |

- **Less motion.** Nothing hops, pops, swings or breathes. The card fades
  in with Liana and both choices in place. She still looks at a choice and
  beams, each as a change of picture.
- **A choice can be tapped as soon as it shows.** Nothing waits on the
  motion.
- **Liana is drawn in the page,** from the drawing the bar and the house
  card use. She only hops, blinks and looks, so the stage stays the game's
  one canvas.

### Sound

No new sound. The welcome uses 3 the game has: the house card's as it
opens, a hop as Liana comes up, and a button's press on a choice. The bell
and the hello that follow Grant wishes are Request 1's own. With Sound off
it is silent. As built, it opens silent: [As built](#as-built) says why.

### Accessibility

- **A modal dialog,** named by her hello and described by her question.
  The page behind takes no tap or key while it is open.
- **Focus starts on Grant wishes.** Tab moves between the 2 choices, and
  Enter or Space takes one.
- **Each choice is one button.** Its name is its title and its description
  is its line. The pictures and Liana are decoration and are not read.
- **When it closes, focus goes where the choice leads:** to Start on
  Request 1's sheet, into the house card, or to the fuzzball after Esc.
- **Nothing depends on color or motion.** The choices differ by picture and
  words, and Less motion loses nothing but the hop.
- **Text keeps the game's sizes,** and the card scrolls if a large text
  setting makes it taller than the page.

## The options not chosen

### House as a door plate, B

![A berry plate with the icon and the word House hanging over the top of the stage](mocks/house-b-plate.webp)

A plate hanging over the top middle of the stage. It is the only option that
shows the word. It covers the top 34 px of the Above spot, the cord of
whatever lamp or mobile hangs there, and it crowds the top of the stage
between Undo and Surprise me.

### House in the top panel, C

![House as a third round button in the panel beside Dress up and Picture](mocks/house-c-panel.webp)

Beside the panel's own buttons. The stage stays clear, but a phone's panel
has no room for 3 buttons with words, so Dress up, Looks and Picture would
turn round and lose theirs. At desk size it would stand above Dress up in
the left column, with its word.

### The other icons

| Icon                | At button size                             | Says                              |
| ------------------- | ------------------------------------------ | --------------------------------- |
| 2. Sewn house       | Reads as a plain house. The stitch is lost | The felt and stitch of the panels |
| 3. Bow house        | Clear, but the bow is a 5 px blur          | Liana's house                     |
| 4. Fuzzball at home | Clear                                      | A fuzzball's home, not rooms      |

### The welcome as a sheet, 2

![The welcome as a sheet risen from the bottom, the fuzzball in view above it](mocks/welcome-b-sheet.webp)

A sheet from the bottom, as a request's arrival is, with Liana in its corner
and 2 wide buttons. It keeps the fuzzball in sight, but its pictures are a
quarter the size and Liana is small.

### Just play elsewhere

- **The Dressing room.** The welcome would close where a game begins today,
  and the rooms would still be found only through House.
- **Straight into one room,** the Bedroom. It would show decorating at once
  and the rest of the house not at all.

## Calls made in the design

These are the design's own, not the owner's. Each is the owner's to
overturn.

| Call                                                             | Why                                                                          |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| The button keeps the name House                                  | One name for a thing. How to play already says "Tap House, then tap a room." |
| A berry button with a white icon, in both palettes               | Berry is Liana's, and no other button is berry                               |
| H opens the house                                                | The bar's button had no key, and the stage's other buttons each have one     |
| House stands after Restart, and is never dimmed                  | It was the fourth corner to be filled, and it always has somewhere to go     |
| The Dollhouse replaces the old drawing in the icon set           | Only this game's bar drew the old one                                        |
| Grant wishes opens Request 1, not the front door's list          | 42 tiles, 40 of them locked, is a poor first screen                          |
| No Close button on the welcome                                   | Both choices close it, and so does Esc                                       |
| The welcome shows again after Clear history                      | A new game has nothing kept, which is who the welcome is for                 |
| Liana's hello leaves the house card for "Tap any room to go in." | She would say hello twice within 2 taps                                      |
| No new sound                                                     | The game's house, hop and button sounds fit                                  |
| Liana is drawn in the page, not on a second canvas               | She only hops, blinks and looks                                              |

## What this changes in the game's design

As built, `docs/archive/fuzz-dress-up/design.md` changed in these places:

- **Decision 40,** "The bar has House and no Requests button", becomes:
  House is on the stage's fourth corner, and the bar has no button for
  getting about. The front door stays on the house card.
- **Decision 49,** Liana "is seen in 3 places", gains a 4th: the welcome.
  She is still never on the stage or in a room. The Liana section's list
  of where she is seen gains it too.
- **Liana's lines.** "Until you earn a star" on the house card becomes "Tap
  any room to go in." Her hello is said on the welcome.
- **A game begins at the welcome,** over the Dressing room, and no longer
  in the Dressing room alone.
- **Controls.** "Tap House in the bar" becomes "Tap House". The stage has 4
  corner buttons. H joins Z, S, D and C.
- **Screens, cards and the bar.** The bar is Liana's face and the title,
  then Sound, How to play and, at desk size, Settings. The welcome joins
  the cards in the middle, with its words.
- **How to play** keeps "Tap House, then tap a room."

## For whoever builds it

- **One new thing is kept:** that the welcome is still to be answered. It
  belongs with the kept game: a new game is kept with the welcome
  unanswered, and a game kept without the mark, from before this change or
  from a bug report, counts as answered.
- **Clear history** begins a new game, in the middle of a session, so the
  welcome opens as the game changes, not only as the page loads.
- **The stage's corner buttons are the page's own,** laid over the canvas,
  so House is a fourth of the same and the scene does not change. The
  view's list of corners and the layout's placing of each gain the fourth.
- **A second press on House while the card loads** must not go back, as a
  second press on the bar's did not: the house card's opening goes back at
  a press outside the place it was opened from, which was the bar.
- **The house card's chunk** is loaded on demand today, when House is first
  pressed. Just play presses it for a new player at once, so the welcome is
  a good moment to start that load early.

## Not in this design

- **A word on the button.** The owner chose the corner, which has none.
- **A second welcome for a returning player,** or a tour of the shelves.
  How to play stays the one place that explains the game.
- **A fault seen in passing:** on a phone 390 px wide, the Dressing room's
  panel breaks "Anything goes" over 2 lines and cuts off the line that
  describes the look. It is the game as built, not this design, and wants
  its own fix.

## Regenerating

From the repository's root, with `frontend/`'s packages installed:

```sh
# Every picture, or only the ones named
node docs/archive/house-button-and-welcome/mocks/make-mocks.mjs
node docs/archive/house-button-and-welcome/mocks/make-mocks.mjs icons welcome-a-card

# A picture as the one line of code a Claude Docs widget is made from
node docs/archive/house-button-and-welcome/mocks/make-mocks.mjs --widget icons
```

Each picture is one module in `mocks/widgets/`, written as the JSX such a
widget takes. The owner chose from the same 7 as widgets in a private doc,
where a phone shows them near life size, so the code that draws a WebP here
drew what the owner saw.
