# Liana's House of Loom: a tune-up

Six changes the owner asked for on 2026-12-04 in Liana's House of Loom as it is
on the site, built the same day. The game's own design is
[`docs/archive/fuzz-dress-up/design.md`](../archive/fuzz-dress-up/design.md),
whose decisions 53 and 54 hold the two rules that changed and decision 55 the
house card's new look, and Liana's welcome's is
[`docs/house-button-and-welcome/design.md`](../house-button-and-welcome/design.md).

What is in this folder:

| Path        | Holds                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------- |
| `design.md` | This document                                                                               |
| `mocks/`    | The front door's options as the owner saw them, and the scripts and snippets that drew them |

## What was asked, and what was built

| Asked                                                                                  | Built                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Show "Hi, I'm Liana. Welcome to my house!" on every fresh load                         | The welcome opens as every page loads, over the place the player left. Grant wishes goes to Request 1 for a player with no star yet, and to the front door's list for one with a star   |
| Don't keep a visit in play across loads, only its stars. Keep each room as it was left | A visit in play is left as the page loads. Your look and your house are kept as visits begin and come back as you left them when you go to a room or the Dressing room (decision 53)    |
| A scarf on the Neck tab                                                                | `@fz/ui`'s `scarf` icon, a scarf wrapped about the neck with one fringed end hanging, in place of the bow                                                                               |
| Room things answer in the Dressing room                                                | With a room as the backdrop, the things behind the fuzzball answer a tap as in the room, and a lamp goes on or off. No shelf opens (decision 54)                                        |
| Styles on tiles only on a hint                                                         | Tiles show their styles only while Hint is on. Hint is on the bar while a visit is in play, which keeps it off the panel the wishes need on a small phone. It is kept with the settings |
| Make the Front door stand out on the house card                                        | Option D in Gold, below                                                                                                                                                                 |
| Liana's head on the house card blinks and wobbles now and then                         | Gentle, below                                                                                                                                                                           |

## The front door

The owner saw 3 options mocked over the game's own house card, and then
proposed a fourth, D, which they chose:

- **D, chosen.** A ring in a color of its own round the Front door's
  picture, the tile kept its size, and the door's bell shaking fast now and
  then, as if it rang. The owner chose Gold, the bell's own gold
  (`#cf9300`, the palette's gold dye), rimmed in its dark shade so a light
  palette's pale walls show it, and a ring every 3.5 seconds, a second
  sooner than the mock's 4.5. The bell shakes for 0.75 seconds and
  its clapper swings a beat behind it. Less motion stills it. Where the
  player is at the front door, the accent's ring shows instead.
- **A, "Answer the door".** A wide button under the house, the card's first
  choice.
- **B, "The door rings".** The tile larger, ringed in Liana's berry with a
  glow and a "Wishes!" ribbon.
- **C, "The door first".** The front door out of the cutaway, as a wide card
  of its own under Liana.

![The house card's Front door before](mocks/door-now.webp)

## Liana moving

Liana's picture on the house card blinks every 3 to 6 seconds, her eyes
shut for 150 ms. Every 6 to 10 seconds, the first 1.2 seconds after the
card opens, her head tips up to 5° and her plaits sway up to 9°, settling
over 0.9 seconds. The owner chose Gentle over Lively, which swung farther.
Less motion keeps the blinks and drops the wobble. Her picture reaches past
her square so a plait swung out isn't cut off.

## The mocks

`door-a-button.js`, `door-b-ringing.js` and `door-c-first.js` were each run
in the game's page with the house card open, through the browser's
developer tools, and the card captured as the matching WebP.
`door-d-bell.mjs` writes `door-d-bell.svg`, the ringing door, over
`door-d-bell-base.webp`, the card as it was. `liana-frames.mjs` writes
Liana's frames, at rest, blinking and each wobble, as JSON for the mock that
played them.
