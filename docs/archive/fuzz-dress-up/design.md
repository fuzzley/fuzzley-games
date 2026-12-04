# Liana's House of Loom: a fuzzball dress-up and room-decorating game

The plan to build it is [`implementation-plan.md`](implementation-plan.md),
the newer of the two where they differ; its §2 gives each call and why. It
departs from this design in two places: the art is the design's own drawing
code, ported and painted into textures, with only the moving fur painted
each frame (C3, C10), and a drag ends with no buzz (C21). It also fixes two
faults in the sketch, in the sketch as well as the game (§2.4): a dye on a
slot a request keeps, and lashes that ignore their dye.

A design, not a plan to build. Nothing here is on the site, and nothing in
`frontend/` was changed. The design began as a dress-up game alone, under the
working title Dapper Fuzz. The house, its rooms and the name are the owner's
second ask. The owner then settled the 8 choices the design had left open:
[What the owner decided](#what-the-owner-decided). The owner asked next for
a more playful, decorated screen, [Decoration](#decoration), and last
answered the 7 questions the work had raised. All of it is worked through
everything here, and no choice is open.

![Four phone screens: the house, a room being decorated, a request being played and the dressing room](mocks/overview.webp)

What is in this folder:

| Folder      | Holds                                                                                                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `design.md` | This document                                                                                                                                                                                |
| `research/` | 5 notes on existing games, with sources                                                                                                                                                      |
| `art/`      | The drawing code, 44 sheets in `sheets/` (22 kinds, each in both palettes) and 151 SVG files in `svg/`                                                                                       |
| `sound/`    | The synthesizer, 74 sounds as one sprite, 11 reels to listen to, a draft music loop and the measures                                                                                         |
| `requests/` | The 36 requests and the 6 guests as code, as JSON and as words, and Liana's lines                                                                                                            |
| `sketch/`   | The rules, a solver that proves every request and guest, and a playable sketch of the whole game                                                                                             |
| `mocks/`    | 30 screens, 20 storyboards, 10 clips with sound, a sheet of the 3 strengths of decoration, and `house-of-loom.html`, the sketch as one page that plays from disk in a browser, phone or desk |

Every picture, sound and page is written by a script and can be written again
from nothing. [Regenerating](#regenerating) lists the commands.

## What was asked, and where it is answered

| Asked for                                                    | Answered in                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| A dress-up game heavily themed after the fuzzball            | [The game in brief](#the-game-in-brief), [Fuzzley flavor](#fuzzley-flavor)         |
| Decorating rooms in a house, as part of dress-up             | [The house and its rooms](#the-house-and-its-rooms), [Guests](#guests)             |
| The game is Liana's House of Loom                            | [The name](#the-name)                                                              |
| Use the name, and come back for the rest                     | [What the owner decided](#what-the-owner-decided), and [Liana](#liana)             |
| Panels more playful and decorated, without much visual noise | [Decoration](#decoration)                                                          |
| Research existing games for mechanics and features           | `research/`, summed up in [What other games teach](#what-other-games-teach)        |
| Do not look at any code, do not reuse any assets             | [How the limits were kept](#how-the-limits-were-kept)                              |
| All assets and code original                                 | The same section. Every shape is a path written here, every sound is arithmetic    |
| Mocks                                                        | `mocks/`, listed in [The sketch and the mocks](#the-sketch-and-the-mocks)          |
| Visual assets                                                | `art/`, described in [Look](#look)                                                 |
| Audio assets                                                 | `sound/`, described in [Sound](#sound)                                             |
| Everything in a `docs` subfolder                             | `docs/archive/fuzz-dress-up/`. Nothing was written anywhere else in the repository |
| Ideas for a name                                             | [The name](#the-name), which keeps the ideas from before the name was given        |

## The game in brief

Liana's House of Loom is a house where fuzzballs come to be dressed and to
stay. Liana keeps it: a small fuzzball with plaits, who weaves every gift at
her loom. You do the dressing and the decorating. A fuzzball is a ball of fur
with two eyes, so the game has no body to fit clothes to. It dresses the
three things a fuzzball has: **fur, a head and static**. Then it dresses the
house.

- **Fur is the garment.** 12 cuts, 12 dyes, 6 patterns in a second color.
- **Static is the styling tool.** Hold the fuzzball and its fur charges from
  Sleek through Soft and Fluffy to Frizzy, with sparks. No game found in the
  research styles with static.
- **Clingers stick in the fur by static.** Daisies, burrs, stars, a ladybug:
  up to 8 at once, and Shake off sends them flying.
- **Hats, glasses, a neck, a face.** A hat presses the fur under it flat.
  Every worn thing can be dyed any of the 12 colors.
- **A seat and a backdrop** stand in for what hands and feet would hold.
- **The house has 6 rooms to decorate,** each with 8 spots: walls, floor,
  window, wall, above, rug, furniture and corner. 60 room things go in them,
  and each takes any of the same 12 dyes.
- **A room is a backdrop.** Your fuzzball stands in the room you decorate,
  and Dress up makes that room the place it is dressed in.
- **Room things answer a tap.** A lamp lights, a sofa bounces, a clock ticks
  and chimes. 49 of the 60 do something, and a lit lamp stays lit.

The house is the game's home: a cutaway with every room in it, the dressing
room in the middle and the front door below. It holds two toys and two kinds
of goal, and the toys are the base:

1. **Dressing room.** A toy with no goal. Dress a fuzzball, keep the look in
   an album of 24, take a picture, roll Surprise me. Its header says
   "Anything goes".
2. **The rooms.** A second toy with no goal. Paint, floor, hang, furnish and
   dye a room, take its picture, dress up in it.
3. **Requests.** 36 fuzzballs arrive at the front door one at a time, each
   with a sentence and exactly 3 wishes. Each wish you grant is a star. Done
   is always there. Nothing can be failed, nothing is timed, nothing costs
   anything. The first star on a request brings a gift from Liana's loom,
   and the wardrobe grows from 53 things to 89.
4. **Guests.** 6 fuzzballs come to stay. Each has exactly 3 wishes for the
   Guest room, judged the same way. The first star brings a room thing off
   the same loom, and the house's things grow from 54 to 60.

A catalog line, at 12 words: **Dress a fuzzball, decorate its house, and
grant every visitor's 3 wishes.**

## The name

The game is **Liana's House of Loom**, by the owner's word. What the name
gives the design:

- **A house.** The game's home screen is the house itself, and its rooms are
  the second toy.
- **A loom.** The Loom room is under the roof, and every gift is woven there,
  a hat as much as a rug. A first star plays the loom's clack before the gift
  shows, and the first guest says so: "I wove you this. Well, Liana did."
- **Liana.** A fuzzball who looks like a little girl, by the owner's word.
  She keeps the house, weaves the gifts and greets you on the house card.
  [Liana](#liana) has her look and her lines.

The title is 21 characters. It fits the phone's bar at 15.5 px beside 3
buttons, and a place too tight for it can say "House of Loom". The mocks and
the sketch read the title from one constant, `TITLE` in
`sketch/room/screen.mjs`.

**How far the name was checked.** 5 web searches for "House of Loom" found no
game, app, shop or brand of that exact name. The nearest are a rug seller
called The Loom House, a furniture house called Loom Collection, the 1990
adventure game LOOM and a maker of phone games called Loom Games.
houseofloom.com answers from a server that refused the connection, so the
domain seems to be taken. This was a general web search. No trademark
register and no app store was searched, and "Liana" was put in no search at
all (`research/room-decorating.md`, section 11).

### Ideas from before the name was given

The first ask was for name ideas, and these were they. A general web search
was run on each, not a trademark search. They are kept in case a shorter
name is ever wanted for a tile or an icon.

| Name               | For it                                                                                      | Against it                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Dapper Fuzz**    | Says dressed-up and fuzzball in 2 words. Nothing found under it. Fits beside Brick Fuzz Pop | "Dapper" leans toward hats and bow ties, less toward the silly looks                         |
| **Fancy Fuzz**     | Friendlier to a child than "dapper". Nothing found under it                                 | "Fancy" is also one of the game's 8 styles, which would confuse a wish for "something fancy" |
| **Fuzz Parlor**    | The place, not the fuzzball: you run it. Nothing found                                      | "Parlor" reads as old-fashioned, and as "parlour" outside the US                             |
| **Fuzztique**      | One word, easy to own. Nothing found                                                        | Hard to say aloud and to spell after hearing it                                              |
| **Static Cling**   | The cleverest: the game's own mechanic, and a phrase everyone knows                         | A 2021 game-jam platformer has the name. Says nothing of dressing up                         |
| **Fuzz Couture**   | Funny in its mismatch. Nothing found                                                        | "Couture" is hard for young readers                                                          |
| **Fuzz Up**        | Short, a verb, an echo of "dress up"                                                        | Could be any fuzzball game                                                                   |
| **Frizz & Frills** | Names both halves, static and finery. Nothing found                                         | No "Fuzz" in it, so it sits apart from the site's other names                                |
| **The Fuzz Ball**  | A pun that is the game's own finale: a ball for fuzzballs                                   | Used here as the last set's name. As a title it reads as the creature, not the game          |

Looked at and set aside: **Fuzz Flair** and **Fuzz Frills** (one letter-shape
away from the site's own Fuzz Flux), **Tuft Love** (a common pun, in use by a
rug-tufting business), **Fluff and Fold** (a laundry term), **Dressed to
Frizz** (leans on another dress-up game's name), **Fuzz Fits** (sounds like an
existing game, Fuzzits), **Fuzz Finery**, **Fuzz Chic**, **Fuzz Glam** and
**Fuzz Boutique** (nothing found, nothing memorable).

## What the owner decided

The design left 8 choices open. The owner settled them on 2026-12-01, and
each is now a decision.

| Was asked                                    | Decided                                                                                                            | Now in                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Who Liana is                                 | A fuzzball who keeps the house, weaves the gifts and greets you: "a unique fuzzball that looks like a little girl" | Decision 36, [Liana](#liana)                           |
| How the wardrobe and the house open          | Gifts for first stars. 53 of 89 things to wear and 54 of 60 room things from the start                             | Decision 37                                            |
| A thing a fuzzball won't wear                | It stays, the fuzzball frowns and shakes, and the wish unticks                                                     | Decision 38                                            |
| The Guest room between guests                | Stripped to painted walls and floorboards for each guest                                                           | Decision 39                                            |
| The button for getting about                 | House, on the stage's fourth corner                                                                                | Decision 40                                            |
| Music                                        | None in the first build                                                                                            | Decision 41                                            |
| Pale things in the light palette             | What is behind them deepens                                                                                        | Decision 42, [Accessibility](#accessibility)           |
| Which later feature moves to the first build | Room things answer a tap. The others stay later                                                                    | Decision 43, [What answers a tap](#what-answers-a-tap) |

Working those through, and the decoration, raised 7 more questions. The
owner answered them the same day.

| Was asked                                          | Decided                                                                                                          | Now in                                       |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Liana as she is drawn                              | Keep her: berry fur, a darker fringe, 2 plaits, 3 teal ribbons, lashes and rosy cheeks, 80% of a customer's size | Decision 49, [Liana](#liana)                 |
| Where Liana is seen                                | On the bar, at the top of the house card and on the corner of a gift. Not on the stage or in a room              | Decision 49                                  |
| Who a visitor thanks for its gift                  | Liana, in all 42 lines                                                                                           | Decision 46                                  |
| When a visitor's own line of thanks shows          | Whenever all 3 wishes are granted                                                                                | Decision 50                                  |
| Mid-tone fur on the light palette                  | A thin rim in the dye's dark shade                                                                               | Decision 51, [Accessibility](#accessibility) |
| Which other later feature moves to the first build | None                                                                                                             | Decision 52                                  |
| How much decoration                                | Some                                                                                                             | Decision 48, [Decoration](#decoration)       |

On 2026-12-04 the owner changed 2 rules of the built game and the look of
its house card, as [the tune-up](../../house-of-loom-tune-up/design.md) records.

| Was asked                                  | Decided                                                                        | Now in                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| What a visit leaves when you go            | Nothing. Your look and your house come back as you left them                   | Decision 53, [Requests and judging](#requests-and-judging)       |
| Whether things answer in the Dressing room | Yes, those of the room behind the fuzzball, as in the room, but no shelf opens | Decision 54, [What answers a tap](#what-answers-a-tap)           |
| How the house card shows the Front door    | Ringed in its bell's Gold, its size kept, its bell ringing every 3.5 seconds   | Decision 55, [The house and its rooms](#the-house-and-its-rooms) |
| Whether Liana moves on the house card      | Gently: she blinks, and her head and plaits wobble, now and then               | Decision 55, [Liana](#liana)                                     |

## Decisions

1. **Toys first, goals second.** The dressing room and the rooms work alone,
   and requests and guests are modes beside them. Free dressing with no fail
   state is the base of every small dress-up game the research found.
2. **Slots are places on a ball.** Fur, face, hat, glasses, neck, clingers,
   seat, backdrop. One slot for the body's middle, not an upper and a lower.
3. **Every slot has a fixed depth,** set by the art, so nothing is ever
   layered wrongly. A new thing in a full slot takes the old one's place
   without asking.
4. **Tap to wear.** A tap on a tile puts the thing on. A tap on it again, or
   on the Nothing tile, takes it off. Dragging a tile onto the fuzzball is an
   extra for players who expect it, never the only way.
5. **Static has two controls.** Hold the fuzzball, or tap one of 4 tiles on
   the Static shelf. The hold is the toy; the tiles are the way that needs no
   holding.
6. **Everything worn can be dyed** from the same 12 swatches as the fur. One
   row of swatches under the shelf dyes whatever the open shelf has on.
7. **Exactly 3 wishes a request,** each a chip that stays on screen, each
   worth 1 star. No weights, no hidden numbers, no item scores.
8. **Styles are shown when you ask.** Each thing has 1 or 2 of 8 styles,
   and its tile carries their marks while Hint is pressed. The game closest
   in judging hides its tags, and players guess them from names. The marks
   showed through every visit until the owner asked on 2026-12-04 for them
   to wait for Hint, on the bar while a visit is in play.
9. **A wish is ticked the moment it is granted,** with a hop and a bell, and
   unticked the moment it is broken. You never press Done to find out.
10. **Extra things never cost a star.** What you add beyond the wishes is
    your own touch.
11. **No fail state and no timer.** Done with no wish granted says so, keeps
    you in the room and offers Keep dressing.
12. **One star opens the next request.** Three is for coming back.
13. **Gifts, not currency.** No coins, no shop, no ads, no waiting, no luck.
14. **Secret wishes are hinted.** The chip reads "A secret wish", and the
    fuzzball's sentence holds the hint. The result card repeats the hint for
    a secret you missed.
15. **A request may keep something on.** Its shelf is locked, and the card
    says "Keeps its hat."
16. **Undo covers everything,** Surprise me and Restart included, 40 steps
    deep. Restart takes off what is worn and what clings, and leaves the fur
    and the backdrop. In a request it puts the fuzzball back as it arrived. In a room it clears everything but
    the walls and the floor.
17. **One die.** Surprise me rolls the whole look, inside what a request
    keeps. A second die for one shelf and a lock for one slot are common in
    avatar makers; they are left out to keep the stage's corners to 3
    buttons.
18. **The look and the house are kept on every change,** on the device, and
    the album holds 24 looks.
19. **It ends in a picture,** of a look or of a room with the fuzzball in it.
    600 by 600, made on the device, saved or handed to the share sheet.
    Nothing is uploaded.
20. **The eyes do the talking.** A fuzzball has no mouth and no voice. It
    watches a thing fly in, blinks as it lands, smiles with its eyes at a
    wish and frowns with them at a thing it won't wear.
21. **One fuzzball on the stage.** The one you dress is the one that asked.
    Liana is on the bar and the cards, never on the stage.
22. **No black fur.** The darkest dye is Cocoa. A black ball with big eyes is
    another studio's character.
23. **The house is home.** The game opens on a cutaway of the house: 6 rooms,
    the dressing room and the front door. Every place is 1 tap from it, and
    it is 1 tap from the bar.
24. **A room is decorated the way a fuzzball is dressed.** A shelf for each
    spot, a tap to place, a tap again or Nothing to clear, the same 12
    swatches, the same Undo, Surprise me and Restart. There is one set of
    controls to learn, not two.
25. **8 fixed spots a room.** Walls, floor, window, wall, above, rug,
    furniture, corner. Nothing is dragged, turned, lined up or stacked. Walls
    and floor are always filled, and the other 6 may be bare.
26. **Tap a spot, or its tab.** A tap on the rug in the room opens the Rug
    shelf, and a tap on a bare corner opens Corner. The rug answers too:
    decision 43.
27. **One pool of 60 things for every room.** A bathtub may go in the
    kitchen. A room's name says how it starts, not what it allows.
28. **5 rooms start furnished and the Guest room starts bare.** The house
    looks lived in at first sight, and there is one empty room to begin on.
29. **Your fuzzball stands in the room you decorate,** small, in the middle
    of the floor. It feels furniture land, and it hops when tapped.
30. **A room is a backdrop.** Dress up, in a room, makes that room the
    backdrop and brings back the wardrobe. All 6 rooms are also on the
    Backdrop shelf, as you have decorated them.
31. **Guests are requests for a room.** 3 wishes that stay on screen, a star
    each, a first star's gift, no fail state and no timer. Nothing new to
    learn but the room.
32. **Room wishes are named spots and counts,** never a score: "A rug", "2
    cozy things", "Walls and rug in one color", "Nothing overhead".
33. **No wish asks for a thing you lack.** Every guest can be pleased in full
    with the things a player has on reaching it, and the solver proves it.
34. **Guests are few.** 6 beside 36 requests. The game is dress-up first, and
    a game made only of room jobs wore thin in the research.
35. **Gifts come off the loom.** A hat or a rug, the loom clacks before a
    gift shows.

Decisions 36 to 43 are the owner's, in the owner's order. 44 to 47 are mine
and follow from them, and the owner has since confirmed 46. 48 is my answer
to the owner's ask for a more playful screen, at the strength the owner
chose. 49 to 52 are the owner's answers to what was still open.

36. **Liana is a fuzzball,** unique, who looks like a little girl. She keeps
    the house, weaves the gifts at her loom and greets you on the house
    card. No shelf has her color or her plaits.
37. **Gifts for first stars.** 53 of the 89 things to wear and 54 of the 60
    room things are there from the start. The first star on each request and
    each guest gives one more. All 12 dyes, all 4 levels of static and all 6
    rooms are open from the first minute.
38. **A thing a fuzzball won't wear stays on.** The fuzzball frowns and
    shakes, the wish unticks, and you may finish like that for 2 stars. A
    guest minds a room thing the same way.
39. **The Guest room is stripped for each guest,** to painted walls and
    floorboards, so its 3 wishes start ungranted. It keeps the last guest's
    look until the next one rings. Since 2026-12-04, leaving the visits
    gives it back as you had it, as decision 53 says.
40. **House is on the stage's fourth corner, and the bar has no button for
    getting about.** House began in the bar, and moved to the stage with an
    icon of its own on 2026-12-03, as
    [House in the game](../../house-button-and-welcome/design.md) designs it.
    The front door is on the house card, 2 taps from anywhere. Next request
    and Next guest keep a run going without it.
41. **No music in the first build.** The draft loop stays in `sound/` as a
    draft.
42. **What is behind a pale thing deepens,** in the light palette. The Plain
    backdrop turns mid gray behind white fur, and the palest walls and
    floors take a deeper tone behind a white thing or a white fuzzball.
43. **Room things answer a tap.** 49 of the 60 do something: swing, rock,
    bounce, flutter or swell, each with a small sound.
44. **A tap on a thing does both:** it answers, and its shelf opens. There
    is no second gesture to learn, and the tabs still open a shelf in
    silence.
45. **A light stays lit.** 5 things light up, and a tap turns each on or
    off. The light is kept with the room and shows in its picture, on the
    house card and behind a fuzzball dressed in that room.
46. **Every gift is Liana's weaving, and the visitors say so.** A fuzzball's
    thanks names her: "Liana wove you a medal anyway."
47. **Liana is not dressed.** She has no shelf, no request and no wishes.
    Her look is hers.
48. **The screen is cloth, and a panel is a felt patch sewn onto it.** A
    panel has a running stitch, a scalloped trim and a soft wave, in thread
    the color of the fuzzball's fur. What can be pressed has a padded edge.
    Small things stay plain. Of the 3 strengths drawn, the owner chose
    Some.
49. **Liana stays as she is drawn, and is seen in 4 places:** on the bar as
    the game's mark, at her welcome to a new player, at the top of the
    house card, and on the corner of a gift. She is not on the stage or in
    a room, where the fuzzball is yours or a visitor's. The welcome came on
    2026-12-03, as
    [Liana's welcome](../../house-button-and-welcome/design.md#lianas-welcome)
    designs it.
50. **A visitor's thanks shows whenever all 3 wishes are granted.** The
    line is said over the gift, so the result shows the gift each time:
    "New: Nightcap" the first time, and "Yours: Nightcap" after. A gift that comes
    with fewer than 3 wishes granted has "Thank you! Liana wove you this."
51. **Mid-tone fur wears a thin rim in the light palette.** Gold, Lime,
    Orange and Lint gray fur would stand under 3:1 on the Plain backdrop,
    so each has a rim in its dye's dark shade wherever the fuzzball is
    drawn. It is the design's one outline.
52. **Nothing more moves into the first build.** A daily request, 2
    fuzzballs in a picture, your look as your mark and more rooms stay
    later.
53. **A visit leaves nothing behind.** The owner asked for it on
    2026-12-04. Your look and your house are kept as visits begin. Each
    visit begins in the house as you left it, in the look it arrives in,
    and going to a room or the Dressing room gives both back. A visit in
    play is not kept when the page closes, only its stars.
54. **Room things answer in the Dressing room too.** The owner asked for it
    on 2026-12-04. With a room as the backdrop, a tap on a thing behind the
    fuzzball answers as it does in the room, and a lamp goes on or off and
    stays so in the room. No shelf opens, and Undo does not take it back.
55. **The house card rings the Front door, and Liana moves on it.** The
    owner asked for both on 2026-12-04. The Front door's tile keeps its
    size, ringed in its bell's Gold with a thin rim in Gold's dark shade,
    which a light palette's walls are too pale to show the Gold alone
    against. Every 3.5 seconds its bell shakes for 0.75 seconds, its
    clapper a beat behind. Liana is at rest on the card, her eyes open, in
    place of her glad face, as the mocks the owner chose from showed her.
    She blinks now and then, and her head and plaits wobble gently now and
    then. Less motion stills the bell and the wobble, and keeps the blinks.

## Design reference

### The fuzzball and its slots

![How a look is built up, back to front](art/sheets/layers-midnight.webp)

| Slot     | Shelf and parts                  | Count | Notes                                                                                          |
| -------- | -------------------------------- | ----: | ---------------------------------------------------------------------------------------------- |
| Fur      | Fur: Cut, Color, Pattern, Static |       | Always there. A request may keep it                                                            |
| Cut      |                                  |    12 | Round, Spiky, Top-knot, Curly, Fringe, Two tufts, Mohawk, Shaggy, Bunches, Smooth, Star, Swirl |
| Color    |                                  |    12 | Blue, Coral, Gold, Green, Violet, Pink, Teal, Orange, Lime, Cocoa, Lint gray, Cotton white     |
| Pattern  |                                  |     6 | Plain, Tips, Stripes, Spots, Patch, Dipped, in a second color                                  |
| Static   |                                  |     4 | Sleek, Soft, Fluffy, Frizzy                                                                    |
| Face     | Face                             |     7 | Rosy cheeks, Freckles, Lashes, Mustache, Star paint, Fangs, Big brows                          |
| Hat      | Hats                             |    16 | Presses the fur flat beneath it                                                                |
| Glasses  | Glasses                          |     7 |                                                                                                |
| Neck     | Neck                             |     9 | A cape shows behind the fur too                                                                |
| Clingers | Clingers                         |    15 | Up to 8 at once, in 8 fixed spots, each kind once                                              |
| Seat     | Scene: Seat                      |     8 | The fuzzball sits in or on it                                                                  |
| Backdrop | Scene: Backdrop                  |     9 | Plain and one for each style                                                                   |

The wardrobe counts 89 things: the cuts, patterns, face things, hats,
glasses, neck things, clingers, seats and backdrops. A game starts with 53 of
them (`requests/start.json`) and is given the other 36.

The 8 styles are Sunny, Cozy, Fancy, Spooky, Sporty, Silly, Starry and
Garden. Each has from 10 to 14 things across the shelves, and 1 backdrop.

![The 8 styles](art/sheets/styles-midnight.webp)

### Liana

![Liana, glad, winking, blinking, swinging her plaits, hopping, beside a customer and as her mark](art/sheets/liana-midnight.webp)

Liana is the fuzzball the house belongs to. She is one of the family, a ball
of fur with 2 eyes and no mouth, and she is a child: smaller than the
customers, with larger eyes set lower on her face.

| Part    | Is                                                                                           |
| ------- | -------------------------------------------------------------------------------------------- |
| Fur     | Berry, a color no shelf has: `#ea2066` in the dark palette and `#c51648` in the light one    |
| Hair    | The fur over the top of her head in a deeper shade, with a fringe of 5 scallops              |
| Plaits  | 2, from her ears, plaited in the deeper shade and a pale one, each ending in a tuft          |
| Ribbons | 3 bows in the shelf's Teal: one on her head and one on each plait                            |
| Face    | The family's eyes at 120% of their size and 12 units lower, 3 lashes an eye, and rosy cheeks |
| Size    | 80% of a customer's                                                                          |
| Motion  | Her plaits swing a beat behind her, and further at their ends                                |

Where she is seen:

- **The bar.** Her face is the game's mark, beside the title. At that size
  the mark leaves out her lashes and cheeks and draws her eyes, plaits and
  bows larger.
- **Her welcome.** A new game begins with her looking over the top of a
  card that asks whether to grant wishes at the front door or just play.
  She hops up, breathes and blinks, looks at the choice under a finger and
  beams at the one taken.
- **The house card.** She is at the top with one line of words, at rest.
  She blinks now and then, and her head and plaits wobble gently now and
  then (decision 55).
- **A gift.** Her face is on the corner of the gift on the result card.

She is never on the stage and never in a room. She is not dressed, and no
shelf has her color or her plaits, so no player's fuzzball can pass for her.

Her lines, from `requests/liana.mjs`. She has no voice: a line is words on
the card.

| When                                         | She says                                         |
| -------------------------------------------- | ------------------------------------------------ |
| Her welcome, to a new game                   | "Hi, I'm Liana. Welcome to my house!"            |
| On the house card, until you earn a star     | "Tap any room to go in."                         |
| A gift was woven since you last saw the card | "New off my loom: flower rug. Try it!"           |
| A request or a guest has no star yet         | "Someone's at the front door."                   |
| Every request and guest has a star           | "Everyone has a star. Can you grant every wish?" |
| All 126 stars are earned                     | "Every wish granted! The house is yours."        |

What is not fully right in the drawing, from the notes of the agent that
made it:

- **Her hair is faint in the dark palette.** Its deeper shade is 2.2 to
  2.7:1 against the page and the cards. The fur itself is 3.3:1 or more.
- **Berry sits near Pink and Coral in the light palette.** It is as far
  from both as a crimson can be while her eyes keep 3:1 on it, and that is
  a little nearer than the shelf's own closest pair of dyes.
- **Her plaits do not resolve at 30 px.** At that size she reads by her
  darker hair and her 3 bows. From 44 px the plaits read.
- **A collar was tried and dropped.** Every version read as a mouth with
  teeth, and a fuzzball has no mouth.
- **Her hair redraws the Round cut's top bumps.** A change to that cut in
  `art/doll.mjs` needs the same change in `art/liana.mjs`.

She talks like a child who owns the place: short, glad, proud of her loom.
The visitors name her in their thanks: "I slept like a ball of wool. I wove
you this. Well, Liana did." A visitor says its own line on every result
with all 3 wishes granted. A gift that comes with 1 or 2 stars has "Thank
you! Liana wove you this."

![Liana weaves a gift: the room done, the stars, the gift with her face on it, and her line on the house card](mocks/storyboards/liana-weaves-a-gift.webp)

### The house and its rooms

![The 6 rooms as the house has them at the start](art/sheets/rooms-midnight.webp)

The house card is a cutaway, with Liana and her line above the roof. The Loom
room and the Guest room are under the
roof, the Bedroom, the Dressing room and the Bath on the floor below, and the
Parlor, the Front door and the Kitchen on the ground. A tap on a room goes
there. The Dressing room's tile shows your fuzzball as it is dressed, and the
Front door's mat counts your stars. The Front door's tile is ringed in its
bell's Gold, and its bell rings now and then (decision 55).

| Room       | Starts with                                                                                     | Its line                                                     |
| ---------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Loom room  | Woven walls, an arched window, a tapestry, the loom, a yarn basket, a striped runner            | "Up under the roof, where everything in the house is woven." |
| Guest room | Painted walls and floorboards, nothing else                                                     | "Bare, until a guest says how they like it."                 |
| Bedroom    | Starry walls, carpet, a moon window, a yarn shelf, a bed, a star mobile, a round rug            | "For a long sleep after a long day of looking good."         |
| Bath       | Tiled walls, a checkered floor, a round window, a mirror, a bathtub, a cactus, a shaggy rug     | "Fur takes a while to dry."                                  |
| Parlor     | Striped walls, curtains, a portrait, a sofa, a floor lamp, a hanging lamp, a braided rug        | "Where a guest waits to be dressed."                         |
| Kitchen    | Tiled walls, a checkered floor, a window box, a clock, a stove, a potted plant, a hanging plant | "Tea at 4, and crumbs in the fur by 5."                      |

A room is a square with 8 spots, drawn back to front in this order:

| Spot      | Shelf        | Things | May be bare | Holds                                                                                                               |
| --------- | ------------ | -----: | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| Walls     | Walls: Walls |      7 | No          | Painted, Striped, Dotted, Paneled, Woven, Starry, Tiled                                                             |
| Floor     | Walls: Floor |      4 | No          | Floorboards, Checkered floor, Carpet, Woven mat                                                                     |
| Window    | Window       |      6 | Yes         | Curtains, Round window, Arched window, Shutters, Moon window, Window box                                            |
| Wall      | Wall         |      9 | Yes         | Tapestry, Portrait, Clock, Yarn shelf, Bunting, Mirror, Cobweb, Pennant, Star map                                   |
| Above     | Above        |      7 | Yes         | Hanging lamp, Paper lantern, Star mobile, Hanging plant, String of flags, Chandelier, Paper bats                    |
| Rug       | Rug          |      7 | Yes         | Round, Braided, Striped runner, Star, Flower, Patchwork, Shaggy                                                     |
| Furniture | Furniture    |     11 | Yes         | Sofa, Bed, Loom, Stove, Bathtub, Bookshelf, Tea table, Toy chest, Creaky wardrobe, Goal, Deck chair                 |
| Corner    | Corner       |      9 | Yes         | Floor lamp, Potted plant, Yarn basket, Vase of flowers, Cactus, Telescope, Jack-o'-lantern, Ball bin, Rocking horse |

![How a room is built up, back to front](art/sheets/room-layers-midnight.webp)

- **60 room things.** A game starts with 54 of them (`requests/start.json`)
  and is given the other 6 by the guests.
- **The same 8 styles** as the wardrobe, shown by the same marks. 54 of the
  60 have one: Cozy 11, Fancy 8, Silly 8, Sunny 6, Starry 6, Garden 6,
  Spooky 5 and Sporty 5. One thing, the Moon window, has 2.
- **Each thing comes in a dye of its own and takes any of the 12.** A swatch
  is the same color on a sofa, a wall and a hat, so things can be matched.
- **The fuzzball stands at 42% of its stage size,** in the middle of the
  floor, on the rug, between the furniture on the left and the corner on the
  right. Tall furniture stops under the window's sill.
- **A spot is a box** in a square of 400 units, written once in
  `art/room-plan.mjs`. Every drawing keeps inside its spot's box.

![Any room thing takes any of the 12 dyes](art/sheets/room-dyes-midnight.webp)

### What answers a tap

A tap on a thing in a room does 2 things: the thing answers, and its shelf
opens. 49 of the 60 room things answer. The 7 walls and the 4 floors do not.

| It                 | Things                                                                                                                          | Count |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----: |
| Swings from above  | Tapestry, Portrait, Hanging lamp, Paper lantern, Star mobile, Hanging plant, Chandelier                                         |     7 |
| Rocks on its base  | Window box, Bookshelf, Creaky wardrobe, Deck chair, Floor lamp, Potted plant, Vase of flowers, Cactus, Telescope, Rocking horse |    10 |
| Bounces            | Yarn shelf, Cobweb, Shaggy rug, Sofa, Bed, Bathtub, Toy chest, Yarn basket, Jack-o'-lantern, Ball bin                           |    10 |
| Flutters           | Curtains, Shutters, Bunting, Pennant, String of flags, Paper bats, Goal, and the 6 flat rugs                                    |    13 |
| Swells and settles | Round window, Arched window, Moon window, Clock, Mirror, Star map, Loom, Stove, Tea table                                       |     9 |

Some do more:

- **5 lights go on and off:** the Hanging lamp, Paper lantern, Chandelier,
  Floor lamp and Jack-o'-lantern. A light stays lit until it is tapped
  again. It is kept with the room and shows in the room's picture, on the
  house card and behind a fuzzball dressed in that room.
- **Stars pop from 6:** the Star rug, Moon window, Mirror, Star map, Star
  mobile and Telescope.
- **The Bathtub splashes 5 drops, and the kettle on the Stove puffs steam.**
- **The fuzzball looks toward** whatever answered.

In the Dressing room, with a room as the backdrop, the things behind the
fuzzball answer a tap too, as in their room (decision 54). No shelf opens,
since the wardrobe is out, and a lamp turned on or off stays so in the
room.

Each thing has a line for what it does, such as "The spider bobs on its
thread" and "It ticks, tocks and chimes". They are in `ANSWERS` in
`art/room-plan.mjs`, with each thing's motion, sound and light.

![A room answers: the hanging lamp lights, the floor lamp lights, the sofa bounces, the portrait tips](mocks/storyboards/a-room-answers.webp)

### Controls

| You do                        | It does                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------- |
| Tap a shelf's tab             | Opens that shelf                                                                 |
| Tap a tile                    | Puts the thing on, in place of what was there                                    |
| Tap a worn thing's tile again | Takes it off                                                                     |
| Tap Nothing                   | Empties the slot                                                                 |
| Tap a swatch                  | Dyes what the open shelf has on, or the pattern's second color                   |
| Hold the fuzzball             | Charges the fur a level every 420 ms. Let go and it springs to the nearest level |
| Tap the fuzzball              | A small hop                                                                      |
| Tap Shake off                 | Every clinger flies off                                                          |
| Undo, Surprise me, Restart    | 3 of the stage's 4 corner buttons                                                |
| Done                          | Shows the look or the room off and counts the stars                              |
| Tap Hint, in a visit          | Shows each tile's style marks, or hides them again                               |
| Tap House                     | Opens the house card. House is the stage's fourth corner button                  |
| Tap a place on the house card | Goes to that room, to the Dressing room or to the Front door                     |
| In a room: tap a thing        | It answers, and its shelf opens. A lamp's light goes on or off                   |
| In a room: tap a bare spot    | Opens that spot's shelf, as its tab does                                         |
| In a room: tap a tile         | Puts the thing in its spot, in place of what was there                           |
| In a room: tap it again       | Clears the spot, as Nothing does. Walls and floor cannot be cleared              |
| In a room: tap a swatch       | Dyes the thing in the open shelf's spot                                          |
| In a room: tap the fuzzball   | A small hop. Static is charged in the dressing room only                         |
| In a room: tap Dress up       | Makes the room the backdrop and brings back the wardrobe                         |
| A room behind: tap a thing    | It answers, as in the room. A lamp's light goes on or off. No shelf opens        |
| Drag a tile onto the fuzzball | The same as a tap. The whole fuzzball takes the drop. Not in the sketch          |

Keys, for the build: Tab moves between the bar, the request, the stage's
buttons, the tabs and the shelf. Each row of tabs, tiles and swatches is one
stop, and the arrows move inside it. Enter or Space wears what is focused. Z
is Undo, S is Surprise me, D is Done, C charges the fur a level, H opens the
house card, Esc closes a card. In the sketch every place a tap can land is a
real button, so Tab, Enter and a screen reader already work, without the
arrow keys or letters. A thing worn, the dye in use, the open tab and the
room you are in are said as pressed. Enter on the fuzzball steps its static
up a level, since a key can't be held as a finger can, and a request that
keeps the fur refuses it as it refuses a hold.

### Requests and judging

A request has a name, a sentence, the look the fuzzball arrives in, 3 wishes,
a gift and a line of thanks. Some keep a slot on, and some bring a photo.

The kinds of wish, each written as the chip reads:

| Kind                  | Reads like                                                     |
| --------------------- | -------------------------------------------------------------- |
| A slot filled or bare | "A hat", "Glasses", "No hat"                                   |
| One thing             | "A daisy", "Goggles", "Rosy cheeks"                            |
| A style, with a count | "Something cozy", "2 sunny things", "A sunny backdrop"         |
| A style refused       | "Nothing silly", "Only starry things"                          |
| Fur                   | "Fluffy fur", "No frizz", "Gold fur", "A pattern", "A new cut" |
| Color                 | "Something gold", "A hat to match the fur", "No pink at all"   |
| How much              | "3 clingers", "2 things at most", "One thing in every place"   |
| A change              | "A new fur color", "Nothing it came in"                        |
| A photo               | "The photo's hat, glasses and neck", "The photo's fur"         |
| A secret              | "A secret wish", with its hint in what the fuzzball says       |

The 4 sets, 9 requests each:

| Set                | Brings                                                              | Fewest changes for 3 stars |
| ------------------ | ------------------------------------------------------------------- | -------------------------- |
| 1. Opening day     | The shelves, the 8 styles, clingers, seats, backdrops and dye       | 2 to 4                     |
| 2. Static          | The charge, patterns, matching colors, and wishes for less          | 2 to 7                     |
| 3. Picky customers | Things a fuzzball won't wear, things it keeps on, and secret wishes | 2 to 4                     |
| 4. The Fuzz Ball   | A photo to copy, opposites, full outfits, and the ball itself       | 3 to 11                    |

Every request in words is in `requests/requests.md`, and how each plays is in
`sketch/results.md`.

A request begins in the look it arrives in, with the house as you left it.
When you go to a room or the Dressing room, your look and your house come
back as you left them (decision 53).

### Guests

A guest has a name, a sentence, the look it arrives in, 3 wishes for the
Guest room, a room thing as a gift and a line of thanks. It hops into the
Guest room, which has been stripped to painted walls and floorboards, and
stands there while you decorate around it. Guests ring at the front door, on
the same card as the requests, and each opens when the one before has a star.

The kinds of room wish, each written as the chip reads:

| Kind                   | Reads like                              |
| ---------------------- | --------------------------------------- |
| A spot filled or bare  | "A rug", "A window", "Nothing overhead" |
| One thing              | "A bed", "A tea table", "A loom"        |
| A style, with a count  | "2 garden things", "3 starry things"    |
| A style refused        | "Nothing fancy"                         |
| A color, with a count  | "2 blue things"                         |
| Two spots in one color | "Walls and rug in one color"            |
| Every spot             | "Something in every spot"               |

| #   | Guest          | Wishes                                                | Fewest things for 3 stars | Gift            |
| --- | -------------- | ----------------------------------------------------- | ------------------------: | --------------- |
| 1   | First guest    | A bed; A rug; A window                                |                         3 | Flower rug      |
| 2   | Tea for two    | A tea table; 2 garden things; A clock                 |                         3 | Rocking horse   |
| 3   | Team colors    | 2 sporty things; 2 blue things; Nothing fancy         |                         2 | Goal            |
| 4   | Stargazer      | 3 starry things; A window; Walls and rug in one color |                         2 | Telescope       |
| 5   | A fright night | 2 spooky things; 2 cozy things; Nothing overhead      |                         2 | Creaky wardrobe |
| 6   | The grand tour | Something in every spot; 4 fancy things; A loom       |                         6 | Chandelier      |

"Fewest things" leaves out the walls and the floor, which are always there.
A guest minds a thing that breaks "Nothing fancy" or "Nothing overhead" the
way a fuzzball minds a hat it won't wear: a frown, a shake, and the wish
unticks.

![The 6 guests, each in a room that grants its 3 wishes](art/sheets/guests-midnight.webp)

Every guest in words is in `requests/guests.md`, and how each plays is in
`sketch/results.md`.

### The feel in numbers

All times are in ms and are the constants in `sketch/room/motion.mjs`. They
are first guesses that looked right in the clips. Nobody has played with them
yet.

| Moment                        | Numbers                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| A tile is pressed             | Dips 7% over 90                                                                          |
| A thing flies to the fuzzball | 240, on an arc 46 units high, growing from 55% of its size, the eyes following it        |
| It lands                      | The fur squashes 7% and settles over 300. A hat sinks 9 units. A blink of 140            |
| A thing comes off             | Lifts over 110, flies home in 200, fading                                                |
| A clinger                     | Flies 210, spinning. Sticks with a crackle, wobbles 320                                  |
| Static steps a level          | Springs over 280, past the level and back                                                |
| Static by holding             | A level every 420. Trembles above Fluffy                                                 |
| A new cut                     | The fur pulls in over 120, springs out over 320. 12 trimmings fall                       |
| A new dye or pattern          | Soaks up from the bottom over 340                                                        |
| A wish is granted             | 200 after the thing lands: a hop 20 units high over 300, eyes happy for 560, a ring      |
| A thing it won't wear         | Eyes cross for 700, a shake that dies away over 360                                      |
| Done                          | A crouch of 300, a jump 48 units high over 420, fluff. The card after 900, rising in 260 |
| The stars                     | One every 300                                                                            |
| Surprise me                   | Everything puffs away in 140. The new look lands a thing every 55                        |
| A picture                     | A flash of 110, the print rising over 320                                                |
| A fuzzball arrives            | 3 hops of 260, 220 and 180, each shorter and lower                                       |
| Furniture lands in a room     | Drops 34 units over 190, squashes 7% and settles over 380. The fuzzball is bumped up 7   |
| A thing is hung               | Slides down 34 units over 190, then swings: 5 degrees on a wall, 9 from the ceiling      |
| A rug                         | Spreads from 55% of its size over 570, past its size and back                            |
| Walls or a floor              | Wash in over 330                                                                         |
| A room thing is dyed          | Swells 10% and settles over 300. Walls, floors and rugs blink instead                    |
| Surprise me in a room         | A thing lands in each spot, back to front, 70 apart                                      |
| A room thing swings           | 9 degrees from its top, dying away over 1,300                                            |
| A room thing rocks            | 6 degrees on its base, dying away over 1,000                                             |
| A room thing bounces          | Squashes 16% and widens 8%, twice, over 620                                              |
| A room thing flutters         | Shivers 3.5 degrees over 560                                                             |
| A room thing swells           | 8% and back over 460                                                                     |
| A light                       | On or off at the tap, with no fade                                                       |
| At rest                       | Breathes every 3,200. Blinks every 4,600. Glances aside now and then                     |

The longest wait between a tap and the thing being on is 330 ms. The tile's
tick and the wish's chip do not wait for it.

### Look

Flat color, soft shapes, no outlines but one, no gradients, no glow, as the
house draws. A lit lamp is 2 flat discs of pale gold behind it, not a glow. A fuzzball is a disc with its fur drawn as round-ended strokes, bumps
and spikes, 2 dark oval eyes each with a glint, no mouth and no limbs.

![12 finished looks](art/sheets/looks-midnight.webp)

- **The cuts change the outline,** so each reads at tile size, and static
  changes it again. The sheet below shows all 48.
- **Things are built from the craft drawer:** felt, buttons, pom-poms, stitch
  lines, a bead for a monocle. Each is a bold shape in 2 or 3 flat colors.
- **Stitches, not outlines.** Where a thing needs a line, it is a dashed
  stitch in a darker shade of its own color.
- **Two palettes are drawn:** a dark one and a light one, standing in for the
  house's Midnight blue and Classic felt. Their values were chosen for this
  design and were not read from the site's code. The build takes the site's
  own tokens, and its other palettes with them.
- **Backdrops take dusk colors in the dark palette and day colors in the
  light one.**
- **Rooms are drawn the same way:** felt and wood in flat color, stitches for
  lines, 2 or 3 colors a thing, each under 2 KB of SVG. A wall is a quiet
  pattern, so the fuzzball and the furniture read in front of it.
- **What a dye colors is chosen thing by thing.** It colors a plant's leaves
  and not its pot, and the star rug's rim and star and not its night-blue
  field. The Moon window shows night in both palettes.
- **In the light palette, what is behind a pale thing deepens.** The Plain
  backdrop turns mid gray behind white fur, a wall or a floor takes a deeper
  tone behind a white thing or a white fuzzball, and a white thing alone on
  a tile gets a deeper plate. [Accessibility](#accessibility) has the rule
  and its numbers.
- **One rim, in the light palette.** Gold, Lime, Orange and Lint gray fur
  wear a thin rim in the dye's dark shade, by the owner's decision. It is 3
  units wide where a fuzzball's disc has a radius near 100: about 2 px on a
  phone's stage and 1 px in a room. No other fur has one, and no thing
  does. [Accessibility](#accessibility) has the rule and its numbers.
- **The panels are sewn too.** A panel is a felt patch on cloth, with a
  running stitch and a scalloped trim in the color of the fuzzball's fur.
  [Decoration](#decoration) has it.

![The 12 cuts at the 4 levels of static](art/sheets/cuts-and-static-midnight.webp)

The sheets, each as `-midnight.webp` and `-felt.webp` in `art/sheets/`:
`cuts-and-static`, `dyes-and-patterns`, `faces`, `wardrobe-hat`,
`wardrobe-glasses`, `wardrobe-neck`, `wardrobe-face`, `wardrobe-clinger`,
`wardrobe-seat`, `backdrops`, `styles`, `looks`, `layers`, `icons`, `rooms`,
`room-walls-floors-windows`, `room-wall-and-above`,
`room-rugs-furniture-corners`, `room-dyes`, `room-layers`, `guests` and
`liana`.

`art/svg/` has each of the 62 worn things, 12 cuts, 9 backdrops, 60 room
things and 6 rooms as its own file, and Liana whole and as her mark, in the
dark palette's colors. The shapes are functions of a dye, so the build would
call the functions; the files are for looking at.

### Effects

One small kit, used everywhere, and all of it fluff rather than debris:

| Effect  | Is                                                    | Used for                                      |
| ------- | ----------------------------------------------------- | --------------------------------------------- |
| Fluff   | Small tufts in the fur's own color, flung and falling | A hat landing, a cut, Surprise me, Done       |
| A ring  | One thin ring widening from the fuzzball              | A wish granted                                |
| Crackle | 3 short jagged sparks                                 | A clinger sticking, a held charge             |
| Sparks  | Small bolts around the fur                            | Frizzy fur at rest                            |
| A flash | The stage whitening for 110 ms                        | A picture. It happens once, never in a series |
| Stars   | 4 small stars popping round a thing, 90 ms apart      | A starry room thing answering a tap           |
| Drops   | 5 pale drops arcing up and out                        | The Bathtub answering a tap                   |
| Steam   | 3 puffs rising and fading                             | The Stove answering a tap                     |
| A light | 2 flat discs of pale gold behind a lamp               | A lit lamp, for as long as it is lit          |

There is no screen shake, and confetti belongs to the Party backdrop alone.

### Sound

74 sounds, every one made by `sound/synth.mjs` from oscillators, noise and
filters. There are no samples, no voices and, by the owner's decision, no
music.

- **A fixed note for each slot,** in C major pentatonic, so a look has a tune
  as it goes on: hat C5, neck D5, glasses E5, seat G4, face A5. Taking a
  thing off plays the note falling. This is our own idea; no game was found
  doing it.
- **The wishes are a ladder:** bells on C5, E5 and G5 for the 1st, 2nd and
  3rd wish granted, then a chord when all 3 are. The stars on the result
  card climb C6, E6, G6.
- **The house is wood and cloth.** A knock and the swing of a door for a
  room entered, a roller's swish for paint, 3 wooden pats for a floor, a
  flump for a rug, a padded thump for furniture. The loom is 2 clacks with a
  shuttle's swish between them, then C5, E5 and G5 rising.
- **A room thing answers quietly.** 12 sounds, one for each kind of answer:
  a swish for cloth, a boing for springs, a creak for wood, a tink for glass
  and china, a twinkle for stars, a rustle for leaves, a click for a light,
  and one each for the clock, the chandelier, the loom, the kettle and the
  bath. Each runs from 220 to 430 ms, and none is louder than `place`, so a
  room tapped all over stays soft.
- **Soft and short.** Soft attacks, nothing bright: under 3% of any sound's
  energy lies above 6 kHz, and none peaks above -3 dBFS. Most are under
  300 ms.

| Group                | Sounds                                                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Interface            | `tab`, `button`, `page`, `undo`, `restart`, `lift`, `miss`                                                                                                                                          |
| Wearing              | `hat-on`, `hat-off`, `glasses-on`, `glasses-off`, `neck-on`, `neck-off`, `face-on`, `face-off`, `cling`, `cling-off`, `seat-on`, `seat-off`, `backdrop`                                             |
| Fur                  | `cut`, `dye`, `pattern`, `charge-1`, `charge-2`, `charge-3`, `calm`, `charging`, `spark`                                                                                                            |
| Reactions and wishes | `hop`, `wish-1`, `wish-2`, `wish-3`, `wish-off`, `dislike`, `perfect`                                                                                                                               |
| Requests             | `bell`, `hello`, `ta-da`, `star-1`, `star-2`, `star-3`, `no-star`, `gift`, `goodbye`                                                                                                                |
| Picture and looks    | `shutter`, `print`, `save`, `delete`, `surprise`                                                                                                                                                    |
| The house            | `house`, `door`, `paint`, `floor-on`, `rug-on`, `rug-off`, `window-on`, `hang`, `above-on`, `place`, `place-off`, `loom`                                                                            |
| Room answers         | `answer-swish`, `answer-boing`, `answer-creak`, `answer-tink`, `answer-twinkle`, `answer-rustle`, `answer-click`, `answer-tick`, `answer-tinkle`, `answer-clack`, `answer-whistle`, `answer-splash` |

`sound/sprite.m4a` holds them end to end, with each one's place in
`sound/sprite.json`. `sound/reels/` plays them in order as short scenes:
getting dressed, the fur, hold to charge, a request, a picture, surprise and
undo, on and off, the wish ladder, decorating a room, and a room answering.
`sound/measures.md` gives every sound's length, peak, loudness and where its
energy lies, and `sound/sheet.webp` shows their waveforms.

What the measures do not say, from the notes of the agent that made the
sounds:

- **Notes from C6 up are doubled an octave below,** so the stars, `cling` and
  `save` carry a low hum as strong as the note. It is what keeps them audible
  on a small speaker. `HUM` in `sound/sounds.mjs` turns it down.
- **The whole family is dark.** Everything passes a 4.8 kHz low-pass, and
  `TOP_HZ` opens it if the cut or the static should be brighter.
- **Loudness was balanced by measurement,** in tiers: taps, wearing, rewards,
  celebrations. The pats in `hello` and `goodbye` come out 3 to 4 dB hotter
  than the single `hop`.
- **The answers are held under `place`** by the A-weighted energy of each
  sound's loudest 200 ms, not by its loudness over its whole length. The
  maker fails an answer that is louder.
- **Some answers may not read as meant.** `answer-whistle` is far lower than
  a real kettle, to stay dark, and may sound like a flute. `answer-creak`
  may sound like a purr. `answer-splash` is a dark burst of noise, and the 2
  bubbles after it carry the meaning. `answer-rustle` and `answer-swish` are
  both filtered noise and may be hard to tell apart. `answer-twinkle` is in
  the stars' voice, only quieter, and may feel like a faint reward.
- **The sprite was decoded with ffmpeg only.** The page plays the sounds by
  computing them in the browser, which was run, but with nobody listening.

Sound is on from the first tap and has one button in the bar. A buzz on
landing, where the browser has one, is left to the build.
`sound/music-loop.m4a` is a 20-second draft, with a reel of it under the
sounds. It is kept in case music is wanted later, and nothing plays it.

### Screens, cards and the bar

![The dressing room at desk size](mocks/screens/room-wide-dark.webp)

![A room being decorated, at desk size](mocks/screens/decorating-wide-dark.webp)

- **Phone, upright.** The bar, the request with its 3 chips, the stage, the
  tabs, the swatches and the shelf of 8 tiles, top to bottom. The fuzzball
  sits in the upper middle and the shelf is under the thumb.
- **Wide.** The request in a column on the left, the stage in the middle, the
  shelf as 12 tiles on the right.
- **In a room** the layout is the same. The room's name and its line stand
  where the request does, the room is on the stage with the fuzzball in it,
  and there is a tab for each spot. Dress up and Picture are its 2 buttons.
- **The bar** in the mocks is a stand-in for the site's game bar: Liana's
  face and the title, then Sound, How to play and, at desk size, Settings.
  The mocks still show House in it, where it stood until decision 40 moved
  it to the stage.
- **The stage's corners:** Undo top left, Surprise me top right, Restart
  bottom left, and House bottom right, in Liana's berry with a dollhouse
  for its icon.
- **A locked tile** shows a gift box and its name dimmed. A tap on it gets a
  small shake of the head.
- **Cards.** A request's or a guest's arrival and its result are sheets that
  rise from the bottom and leave the fuzzball in view. Liana's welcome, The
  house, At the front door, Looks and Your picture are cards in the middle.
  A new game begins at the welcome, over the dressing room.

The words on the cards:

| Card                       | Words                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liana's welcome            | "Liana", "Hi, I'm Liana. Welcome to my house!", "What would you like to do first?". Buttons: Grant wishes, "Grant 3 wishes for each request at the front door."; Just play, "Dress up and decorate. Anything goes." Then "Tap House any time to change rooms."                                                                                                                                                                                                                               |
| The house                  | "Liana" and her line, then each place by name: Loom room, Guest room, Bedroom, Dressing room, Bath, Parlor, Front door, Kitchen. Button: Close                                                                                                                                                                                                                                                                                                                                               |
| At the front door          | "36 requests and 6 guests", each set's name and "23 of 27 stars", "House guests" and "5 of 18 stars". Buttons: Dressing room, Close                                                                                                                                                                                                                                                                                                                                                          |
| A request or guest arrives | "Request 3" or "Guest 2", its name, what it says, its 3 wishes, "Keeps its hat." where it does. Button: Start                                                                                                                                                                                                                                                                                                                                                                                |
| The result                 | "3 wishes granted!", "2 wishes granted", "1 wish granted" or "No wishes granted". "New: Swim ring" with Liana's face on its corner, and "Thank you! Liana wove you this." under 3 stars. With all 3 granted: the fuzzball's own thanks, over the gift, which reads "Yours: Swim ring" once it is no longer new. Buttons: Next request or Next guest, Keep dressing or Keep decorating. With no star, or after the last request or guest: the Keep button, Choose a request or Choose a guest |
| A room                     | "The house", the room's name and its line. "Nothing here" on a bare spot's shelf. Buttons: Dress up, Picture                                                                                                                                                                                                                                                                                                                                                                                 |
| Looks                      | "5 of 24 kept", "Keep this look". Button: Close                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Your picture               | "600 by 600, made on this device". Buttons: Save picture, Share, Close                                                                                                                                                                                                                                                                                                                                                                                                                       |
| How to play                | "Tap a thing to put it on. Tap it again, or tap Nothing, to take it off." "Hold the fuzzball to charge its fur. Let go when you like what you see." "Tap House, then tap a room. Tap a thing on the shelf to put it in the room. Tap a color to dye it. Tap a thing in the room to see what it does." "A request or a guest has 3 wishes. Each wish you grant earns a star. Tap Done when you're happy."                                                                                     |

### Decoration

![The same 3 screens with no decoration, with some and with more](mocks/decoration.webp)

The owner asked for the panels above all, their backgrounds and their
borders, to be more playful and decorated, without much visual noise. The
answer is one idea, and the loom house brings it: **the screen is cloth, and
every panel is a felt patch sewn onto it.**

| Part             | Is                                                                           | On                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| A running stitch | A dashed line 4.5 px inside a panel's edge, in thread the color of the fur   | The top panel and every card                                                                                          |
| A trim           | A row of small felt scallops hanging 4.5 px under a panel, in the same color | The top panel and every card                                                                                          |
| A wave           | 4 or so soft hills along the foot of a panel's background, tone on tone      | The top panel and every card                                                                                          |
| A padded edge    | A flat edge 2 to 3 px deep under a thing that can be pressed                 | Tiles, pill buttons, the open tab, the stage's 3 round buttons, the house card's rooms, the numbers at the front door |
| A weave          | Small faint crosses, 21 px apart                                             | The page behind everything                                                                                            |

- **The thread follows the fur.** Dye the fuzzball teal and its panel is
  sewn in teal. The house card is sewn in Liana's berry, and so is the gift
  on a result card. At the front door is sewn in the door's teal.
- **Nothing decorated carries meaning.** A stitch, a trim and a wave say
  nothing a player needs. What is worn, what is granted and what is open
  are still said by a ring, a check and a word.
- **Text keeps its contrast.** The wave is held back until a panel's dimmer
  text is 4.5:1 or more on it, for every fur color in both palettes. No text
  lies on a stitch.
- **It is all flat.** No gradient, no blur, no glow. A padded edge is a
  second flat shape: lighter than the page in the dark palette, darker in
  the light one, and a deeper shade of its own color under a main button.
- **Small things stay plain.** Swatches, wish marks, stars and icons have no
  decoration, and a tile has only its padded edge. A stitch on each of 8
  tiles was too much.
- **The bar is left alone.** It stands in for the site's own game bar, which
  every game shares.
- **The layout gave 6 px.** On a phone the top panel is 124 px tall where it
  was 118, so its stitch clears the 3rd wish, and everything under it moved
  down by as much.

3 strengths were drawn by `sketch/room/trim.mjs` for the owner to choose
from, and the owner chose Some. The page's How to play still has a switch
that steps through them. The switch is the sketch's alone: the build has
Some.

| Strength | Has                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| None     | The panels as they were: a flat fill and a hairline                                                                      |
| Some     | Everything in the table above. The owner's choice, and how every mock is drawn                                           |
| More     | A dotted print on panels, a bow at the top of a card, a stitch round a main button and a stitched ribbon behind the tabs |

None and More stay on the sheet above as the record of what Some was chosen
over.

### Accessibility

- **Tap is the whole game.** Nothing needs a drag, a swipe, a double tap or a
  timed press. The hold has the Static shelf as its equal. A room has fixed
  spots, so decorating has no drag to offer an equal for.
- **Targets.** Tiles are 84 by 84 on a phone, tabs 52 by 52, buttons 44 or
  more. A room's spots are 79 by 59 or more, and the house card's tiles are
  98 by 118. The swatches are the exception in the mocks at 30 by 26, over the
  24 that WCAG asks and under the 44 the house asks. The build gives them 2
  rows on a phone.
- **Never color alone.** A worn tile has a ring and a check. A granted wish
  has a check and a filled mark. A swatch has a name ("Lint gray"). A style
  is a mark and a word.
- **Words for the picture.** The stage has a line that follows every change:
  "A violet fuzzball, wearing: crown, round glasses, bow tie." It is the
  dressing room's subtitle on screen and the picture's alt text.
- **Words for the room.** Each spot in a room is a button that says what it
  holds: "Rug: Braided rug, Coral", "Above: Hanging lamp, Gold, lit",
  "Corner: nothing". The research found no room game that reads a room to a
  screen reader, so this is untried.
- **Words for Liana.** Her line is text on the house card, and the build
  reads it out when the card opens. Her face is decoration beside it.
- **Announcements, for the build:** "Beanie on. A hat: granted. 1 of 3.",
  "Mustache on. Nothing silly: no longer granted." and "Bed in. A bed:
  granted. 1 of 3."
- **Less motion.** With the reduced-motion setting, things appear without
  flying, the idle breathing stops, fluff and the flash are left out, and
  the wish's tick stays. A room thing answers with its sound alone, and a
  lamp still lights. The sketch has it as a switch in How to play.
- **Flashes.** The one flash is a single 110 ms whitening of the stage, far
  under 3 in a second.
- **Contrast, measured** with the WCAG formula on the mocks' palettes. Text
  is 5.7:1 or more on every surface in the dark palette and 4.6:1 or more in
  the light one. The eyes are 3.1:1 or more against all 12 dyes in both. In
  the dark palette every dye is 5.3:1 or more against the stage. In the
  light palette 5 dyes fall under 3:1 against the Plain backdrop: Gold 2.2,
  Lime 2.6, Orange 2.7, Lint gray 2.8 and Cotton white 1.2. The next 2
  rules answer them. Liana's berry is 3.3:1 or
  more against every card and bar she is drawn on, and her eyes are 3.1:1
  or more against it.
- **What is behind a pale thing deepens,** in the light palette, by the
  owner's decision. A color counts as pale when its luminance is over 0.5,
  and of the 12 dyes only Cotton white is. The surface behind it is mixed toward
  the text color in steps of 5% until the pale thing stands out:
  - **The Plain backdrop** goes 45% deeper behind white fur, to `#878b90`,
    and the fur stands at 3.3:1 where it stood at 1.2:1.
  - **A wall or a floor** goes deeper behind a white thing or a white
    fuzzball until the white stands at 2:1. Cotton white walls go 55% deeper, Gold
    walls 20%, and Lime and Lint gray walls 10%. The other 8 colors of wall
    already hold white at 2:1 and are left alone.
  - **A tile's plate** goes deeper behind a white thing shown alone: the
    Bathtub, Shaggy rug, Goal and Cobweb go from 1.2:1 to 2:1.
  - A room's measure is 2:1 and not 3:1, because 3:1 would turn every wall
    near-black behind a white fuzzball. The 2 measures are
    `FUR_STANDS_OUT` in `art/kit.mjs` and `THING_STANDS_OUT` in
    `art/room.mjs`.
- **Mid-tone fur wears a rim,** by the owner's decision. A deeper surface
  helps only what is paler than the surface, so it does nothing for a
  mid-tone. A dye that is not pale, and whose main color is under 3:1
  against its palette's Plain backdrop, gives its fur a rim in the dye's
  dark shade, drawn under the fur and 3 units wider on every side.
  - In the light palette that is 4 dyes. The rim stands against the Plain
    backdrop at 3.5:1 for Gold, 4.1:1 for Lime, 4.2:1 for Orange and 4.3:1
    for Lint gray, where the fur alone stood at 2.2 to 2.8:1.
  - In the dark palette it is none.
  - The rim goes with the dye, not with what is behind it: the fuzzball
    wears it on every backdrop, in every room, on a tile and in a picture,
    so it never comes and goes as the backdrop changes.
  - The rim follows the dye at the fur's edge. Tips and Dipped end some
    tufts in the second color, and those tufts take the second dye's rim,
    or the main dye's where the second has none: violet fur with Gold tips
    is rimmed round its tips, and Gold fur with Cotton white tips keeps
    Gold's rim round them. Stripes, Spots and a Patch lie inside the fur and
    bring no rim.
  - The rule is `rimmed` in `art/palette.mjs`, and the width is `RIM` in
    `art/doll.mjs`.
- **Mid-tone things are not helped by either rule.**
  - In a room, a thing's main color against the tint of a wall is under 2:1
    for 61 of the 144 pairs of dyes in the light palette and for 5 in the
    dark one. Against a floor it is 96 and 44. A gold lamp on a pink wall
    measures 1.1:1, though the 2 are plainly different colors.
  - Things carry a darker shade and stitches of their own, and a player may
    always put a blue sofa on a blue wall. This was measured, not solved.
- **Sound is never the only signal.** Every sound has a motion and a mark
  beside it.

### Safety and privacy

No accounts, no names, no chat, no uploads, nothing typed that another
player sees. Stars, the album, the current look and the house are kept on
the device.
The picture is made on the device and leaves it only through the save or
share you tap. No ads, no purchases, no countdowns, no fuzzball pleading for
you to come back.

### Fuzzley flavor

- **Static is charge,** as it is elsewhere on the site: here you hold to
  build it and the fur shows how much.
- **The eyes lead.** They move before the body does, toward the thing in the
  air.
- **Soft bodies.** A fuzzball squashes under a hat and springs when it comes
  off. Fur follows the body a beat late.
- **Fluff, not debris.** Everything that flies off is a tuft of the fur's
  own color.
- **Wool everywhere.** It is a loom house: woven walls, a yarn shelf, a yarn
  basket, a ball of wool rolled off under the loom. The portrait on the
  parlor wall is of a fuzzball.
- **Requests are written the way a fuzzball would talk:** short, a little
  vain, never unkind. "I have a meeting. A hat, glasses, and nothing silly.
  Nothing."
- **A child keeps the house.** Liana is the smallest fuzzball in it and the
  one who makes everything. Even the critic gives her loom its due: "Hm.
  Acceptable. Liana may weave you a stage."

Kept clear of, on purpose: a fixed table of color to personality, fur that
comes off with a sneeze, googly or rolling eyes, antennae with sticker feet,
a black ball with big eyes and thin limbs, and the words Puffle, Chuzzle,
Weepul, Tribble and Koosh. "Fuzzy" is never the creature's name; it is a
fuzzball. `research/creatures-and-precedents.md` says where each comes from.

## The sketch and the mocks

The sketch is the game in miniature, written for this design and bundled
into one page. Its parts:

| File                     | Is                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `sketch/rules.mjs`       | What a look is, the 31 kinds of wish for a look and the judge                                               |
| `sketch/solve.mjs`       | The wardrobe at each request, a search for the fewest changes, a random dresser                             |
| `sketch/house.mjs`       | How the rooms start, the judge for the 8 kinds of room wish, a search and a random decorator                |
| `sketch/report.mjs`      | Plays all 36 requests and the 6 guests and writes `sketch/results.md`                                       |
| `sketch/golden.mjs`      | The judge's answers over looks and rooms drawn at random and made at each wish's edge, for the game's judge |
| `sketch/room/motion.mjs` | Every moment as a pure function of time                                                                     |
| `sketch/room/screen.mjs` | The whole screen as one SVG, and where a tap can land                                                       |
| `sketch/room/game.mjs`   | What each tap does, the moment it sets off and the sounds it cues                                           |
| `sketch/room/app.mjs`    | The page: taps, keys, sound, the picture, the save                                                          |
| `sketch/room/trim.mjs`   | The decoration: stitch, trim, wave, padded edge and weave, at 3 strengths                                   |
| `mocks/stories.mjs`      | The mocks as scripts of taps played on the game                                                             |
| `requests/liana.mjs`     | Liana's lines, and which one a game's progress calls for                                                    |
| `art/liana.mjs`          | Liana, whole and as her mark                                                                                |

Because the mocks are the game played by a script, a screen, a storyboard
frame, a clip and the page all show the same thing. They show House in the
bar, as the game first had it, a visit's tiles with their marks, with no
Hint, and the house card as it first was, its Front door unringed and
Liana glad and still. `../house-button-and-welcome/` has the mocks of House
on the stage and of Liana's welcome, and `../house-of-loom-tune-up/` those
of the Front door.

**What the solver found.** All 36 requests can be granted in full with the
wardrobe a player has on reaching them. The fewest changes run from 2 to 11.
A look drawn at random earns 3 stars on 20% of tries at request 1 and close
to never in set 4, so the stars are not won by rolling the die. One request
is the exception: 8, "New look", gives 3 stars to 67% of random looks. It
asks only for change, which is its point, but it is the one to watch.

All 6 guests can be pleased in full with the room things a player has on
reaching them, with from 2 to 6 things beyond the walls and the floor. A
room done at random earns 3 stars on 2% of tries for the first guest and on
1% or less for the others.

**What was checked by eye.** Of the dress-up half, in its first renders: 7
of its 14 kinds of sheet, 16 of its 17 screens, 5 of its 12 storyboards and
one clip by a strip of its frames. All of those were drawn again under the
new name and bar, and of the new renders only 2 screens were looked at. Of
the house: 3 of its 7 kinds of sheet (the rooms, the guests, and the rugs,
furniture and corners), 3 of its 10 screens as they stand and 4 more states
in test renders of the same code, 3 of its 6 storyboards, and one of its 2
clips by a strip of its frames. The rest come from the same code and were
not looked at.

Of what the owner's decisions added: Liana's sheet in both palettes, the 2
new storyboards, 4 of the 29 screens (the house on a first visit and at desk
size, a room with its lamps lit and a result with 1 star), the overview, the
new clip of a room answering by a strip of its frames, and test renders of
the deepening rule in the light palette. About half of those were looked at
one render before the last, which changed only details of Liana's drawing.
Every other picture was drawn again with Liana on the bar and was not looked
at again.

Of the decoration: each of the 3 strengths in test renders of 7 phone
screens (a request, the dressing room in the light palette, the house card,
a result, a request arriving, At the front door and a guest's room) and of 2
desk-size screens, then the sheet of the 3 strengths, the overview, one
storyboard and one frame of one clip as they stand. Every mock was drawn
again with the decoration, and the others were not looked at.

Of the owner's last answers: the rim on 4 test screens in the light palette
(Gold on the Plain backdrop, Lint gray cut Spiky and Frizzy with a Dipped
pattern, Orange in the Parlor, Lime on the Beach), close up on the first,
and on the sheet of dyes; and the 2 screens that changed or were added, a
guest's room with a lime fuzzball in it and a result with all 3 wishes
granted a second time. After a review found that the rim followed the main
dye alone: 8 test fuzzballs with Tips, Dipped and Stripes in a second color,
and the sheet of 12 looks. The other 10 sheets that changed were not looked
at.

**What was checked in a browser.** The page was opened in Chrome at phone
and desk size and played by script. As a dress-up game alone: things worn, a
hold, a request chosen, 3 wishes granted, Done, the gift, the next request,
Surprise me. With the house: a room entered from the house card, a rug
placed and dyed, walls and floor changed, Undo, Surprise me, Dress up, the
front door, a guest's 3 wishes granted, Done and the gift, then a room's
picture at desk size. It gave no console errors but a missing page icon, and
the stars and the house were on the device after.

After the owner's decisions, at phone size in the light palette: Liana's
greeting on a first visit, a lamp tapped on, off and on with its spoken name
following, a sofa tapped and then dyed, a guest's 3 wishes granted, the gift
with its thanks, and Liana's line for the gift and then for the front door.
It gave no console messages. The test found one fault, since fixed: the page
left a button's spoken name stale when nothing else about the button
changed, so a lamp turned off still said "lit".

For the decoration, at phone and desk size in the light palette: the switch
stepped through more, none and some, the screen was drawn again each time,
and the strength was still there after the page was loaded again. It gave no
console messages. The desk-size look found one fault, since fixed: the side
panel's lowest button covered most of its wave, which showed as small
notches, so that panel's buttons moved up 14 px.

After a review of the design, at phone size in the light palette: Enter on
the fuzzball refused by a request that keeps the fur; Enter stepping the
static in the dressing room, and Undo taking the step back; a hold ended by
a cancelled touch leaving the fur as it was; request 35's result offering
Next request, and the result of request 36, the last, offering Choose a
request; "An orange fuzzball"; a thing worn, the dye in use and the open tab
said as pressed; and New game asking first, with Cancel keeping the stars.
It gave no console messages. The review had found the first and the fifth
as faults: a key on the fuzzball skipped the rules and Undo, and Next
request did nothing after the last request.

After the owner's last answers, at phone size in the light palette: a gold
fuzzball drawn with its rim, and request 1 granted in full twice. The first
result showed "New: Monocle" with the visitor's thanks, and the second
showed "Monocle" with the same thanks. It gave no console messages.

**Mocks.**

- `mocks/screens/`: 30 screens. A request, the dressing room, the fur's
  Cut, Color and Static shelves, the Scene shelf, a request arriving with
  and without a photo, results with 3 stars, with 1 and with 3 a second
  time, At the front door,
  Looks, Your picture, the house with Liana's greeting on a first visit and
  later, a room being decorated, its Walls shelf, a room with its lamps lit,
  dressing up in a room, a guest arriving, a guest's room half done and its
  result, and 6 at desk size.
- `mocks/storyboards/`: 20 boards of 4 to 6 frames with the time of each. A
  request arrives, a hat goes on, a swap then nothing, clingers stick, hold
  to charge, cut color pattern, a thing it won't wear, Done, Surprise me and
  Undo, a picture, a whole request, the dressing room, the house, furniture
  lands, walls floor and color, dress up in a room, a guest stays,
  decorating a room, a room answers, and Liana weaves a gift.
- `mocks/clips/`: 10 clips with sound, from 3 to 19 seconds.
  `a-whole-request`, `a-guest-stays`, `decorating-a-room` and
  `a-room-answers` are the ones to watch first.
- `mocks/decoration.webp`: a request, the house card and a result, each at
  the 3 strengths of decoration.
- `mocks/house-of-loom.html`: the sketch. About 430 KB, one file, nothing
  loaded from anywhere. It opens on the house, where Liana greets you.

![A guest stays, from the bell to the gift](mocks/storyboards/a-guest-stays.webp)

![A hat goes on, frame by frame](mocks/storyboards/a-hat-goes-on.webp)

## Risks

- **Nobody has played it.** The feel numbers, the order of the requests and
  how hard set 4 is are all untested on a person. The page exists so that
  the first test costs nothing.
- **Nobody has heard it.** The sounds were measured, not listened to. Whether
  the slot notes read as a tune or as noise is a listening question, and 6
  of the 12 answers may not read as meant. The reels are there for it.
- **The name is half checked.** Web searches only, and houseofloom.com seems
  to be someone's.
- **Two toys are more to build than one.** The house adds 60 drawings, 24
  sounds, a second judge and 4 screens to a game that stood without them.
  The controls are shared, which is what keeps it one game.
- **Fixed spots can make rooms look alike.** It is the genre's main
  complaint, and the games that drew it offered 2 or 3 choices a spot. Here
  a spot has from 4 to 11, each in 12 dyes. Whether that is enough is a
  playing question.
- **Some of the house is new ground.** The research found no game with a rug
  or a corner as a spot, none that words a dislike for a room ("Nothing
  fancy"), and none that uses a cutaway house as its menu.
- **The fuzzball is small in a room.** At 42% a hat still reads on a phone,
  but glasses and clingers are specks. The picture of a room is of the room.
- **Requests are a tap further away.** House replaced the bar's Requests
  button, so the front door is 2 taps from anywhere. Next request
  and Next guest keep a run going without it. It is the owner's decision,
  and still worth watching in a first test.
- **Liana has been seen by nobody but her maker.** Whether she reads as a
  little girl, and as one of the family, is a looking question. Her mark on
  the bar is 34 px wide, and at that size her plaits are a few pixels each.
- **A tap in a room does 2 things.** It answers and it opens the shelf. A
  player who taps the sofa only to change it hears a boing each time. The
  tabs open a shelf in silence.
- **A backdrop that changes with the fur may read as a fault.** Dye a
  fuzzball white on the light palette and the Plain backdrop turns gray.
- **Mid-tone things on mid-tone walls.** Deepening helps white things only.
  See [Accessibility](#accessibility).
- **42 lines of thanks were rewritten** to name Liana, and some lost a joke
  on the way. The owner kept all 42.
- **A thanks said twice.** The line now shows on every result with all 3
  wishes granted, so "Take it." is said again over a gift already given.
- **Decoration is taste.** The owner chose Some from 3 strengths. A thread
  that follows the fur also means a panel changes color as you dye, which
  may delight or distract.
- **The rim is the design's one outline.** Whether it reads as the edge of
  the fur or as a line drawn round it is a looking question. It was looked
  at on 4 test screens and a tile.
- **Some research is thin.** A finding marked "(listing)" in the notes comes
  from a search result's summary, not from the page read in full.
- **A dress-up game lives on how much there is.** 89 things to wear and 60
  for the rooms are enough for the 36 requests, the 6 guests and a first
  week of the toys. Players of every dress-up
  game ask for more. The art is code, so a new hat is about 15 lines.
- **The page redraws the whole screen each frame.** It is fine in desktop
  Chrome and untested on a phone. The build would draw on a canvas, as the
  other games do, and none of the sketch's drawing code needs to survive.
- **The swatches are small** in the mocks, as said under Accessibility.
- **Set 4's hardest request takes 11 changes,** and the last 4 clingers of a
  full outfit are busywork. It may want Surprise me to help, or a lower ask.
- **The mocks use the Inter typeface and a stand-in bar.** The build's type
  and bar are the house's.

## Not in this design

- **A daily request.** Built on the device from a date: an occasion, a thing
  and a style, judged the same way. Left out until the 36 are played.
- **Two fuzzballs in a picture.** A second fuzzball from the album beside
  yours, for a scene.
- **Your look across the site.** The saved look as your mark on other pages.
  It touches the shell, so it is a decision of its own.
- **Dragging things to place them freely.** Clingers have 8 fixed spots, and
  a room has 8. Free placement needs a grid, a way to turn things and a way
  to pick up small ones, and it is hard for small hands.
- **More rooms, a garden, a second floor.** The house card has room for the
  6 it shows.
- **Things in a room that answer each other:** a lamp that lights the whole
  room, a clock that tells the real time, a guest who wishes for a lit
  lamp. That would be the first wish about how a thing is, not what it is.
- **Several fuzzballs in a room,** or a guest who stays on after its visit.
- **Liana on the stage or in a room,** and dressing Liana. Decisions 47
  and 49.
- **Music.** Decision 41.
- **A request that asks for a room,** such as a look for the kitchen. The
  backdrop wishes could count a room's styles. They do not yet.
- **Seasonal things** added on dates.
- **A second die and locks.** Decision 17.
- **Voices, or words in speech bubbles during play.** The request's sentence
  is on its card and that is all a fuzzball says.
- **Sharing a look as a link or code.** It would be the first thing on the
  site that carries a player's making to another player.
- **How it is built:** the workspace, the canvas, the specs, the level data's
  final shape. That is an implementation plan's job.

## What other games teach

The 5 notes in `research/` have the sources. In short:

- **The closest judging model is a fashion check that counts matching tags**
  and pays out in tiers. Its tags are hidden and players guess them from
  names, so this design shows them
  (`research/goals-and-judging.md`, sections 2 and 8).
- **Hidden weights turn dressing into arithmetic.** The largest tag-scoring
  games are criticized for winning looks that are plainly ugly. Hence 3
  wishes counted, never weighed (section 1).
- **A customer's request should stay on screen,** and a game that "never
  says no" feels hollow. Hence chips that stay, and results that differ
  (sections 2 and 5).
- **Human voting brings tactical votes and timers that end before the shoes
  are on.** Hence no crowd, real or pretend, and no clock (section 3).
- **No game found words a dislike as a wish, or lists met and missed wishes
  after judging.** Both are here, and both are new ground.
- **A toy first.** Free dressing with a goal mode beside it is the common
  shape, and "no rules" is what players praise in the best-loved salon game
  (`research/dress-up-games.md`, section 3).
- **Recoloring is the cheapest content and the most praised.** Preset
  swatches keep every result good-looking (section 2).
- **Lost work is a top complaint,** and one well-known avatar maker cannot
  undo a randomize. Hence the save on every change and an Undo that covers
  the die (section 4).
- **Hats are the one slot every round character has.** Round and limbless
  characters across many games get a head slot, a face slot and a color or
  pattern, and little else (`research/creatures-and-precedents.md`,
  section 1).
- **Fur and grooming as the styling itself** exists in pet and salon games.
  Styling by static was not found anywhere (section 3, one search, so thin).
- **Tap beats drag for small hands and for WCAG 2.5.7,** short soft sounds
  beat bright ones on a phone speaker, and a picture made on the device is
  the safe way to share (`research/interface-feel-and-sound.md`).

And for the house, from `research/room-decorating.md`:

- **Fixed spots are the phone's way to decorate.** The maker of the largest
  swap-in-place games chose them as simpler on small screens, and precise
  dragging is hard for children. Free placement needs a grid, turning and
  tools for small things (sections 1 to 3).
- **Their cost is rooms that look alike,** and the complaint came where a
  spot had 2 or 3 choices. Hence 4 to 11 a spot and a dye for every thing
  (sections 2 and 9).
- **Shared swatches work only if a swatch is the same color on every
  thing.** A well-known life game is faulted for swatches that do not match
  between pieces (section 5).
- **Room goals that players can read are counts and named things,** as in
  the 2 best-known design games. A hidden room score confuses, and a client
  who loves everything drew a call for ratings (section 6).
- **A game of room jobs alone wore thin in about 10 hours.** Hence 6 guests
  beside 36 requests (section 6).
- **Rooms should be used, not only shown.** Dressing up in a room is this
  design's use for one (section 8).
- **Never ask for a thing the player lacks,** and no timers, chests or
  things that wear out. Lost houses are a top complaint, so the house is
  kept on every tap (section 9).

## How the limits were kept

- **No code was read.** Not the site's, not another game's, not an earlier
  design's scripts. The research used articles, wikis, reviews, store pages
  and design writing, and its agents were told to open no repository, no
  decompiled game and no asset file. One essay the room research read gives
  figures taken from a decompiled game, and those figures were left out. What this design knows of the house
  style comes from the prose and pictures of earlier design documents.
- **No asset was reused.** Every shape is an SVG path written in `art/`.
  Every sound is computed in `sound/`. No image, sample, font file or level
  was copied in. The pictures' type is Inter as installed on this machine,
  drawn into the pictures and not shipped.
- **The owner's name for the game went into no outside request.** The
  phrase "House of Loom" was searched; "Liana" was not.
- **No game was copied.** The mechanics that are borrowed are common to the
  genre and named in the research. The ones that are this game's own, static
  as a tool and clingers that stick by it, were found in no other game. The
  house's fixed spots, shared swatches and counted wishes are common to room
  games and named in the research.

## Regenerating

From the repository's root, in this order. Each script removes what it wrote
before.

```sh
node docs/archive/fuzz-dress-up/sound/make-sounds.mjs     # sounds, sprite, reels, measures
node docs/archive/fuzz-dress-up/art/make-art.mjs          # sheets and SVG files
node docs/archive/fuzz-dress-up/requests/build.mjs        # requests and guests as JSON and words
node docs/archive/fuzz-dress-up/sketch/report.mjs         # plays requests and guests, writes results.md
node docs/archive/fuzz-dress-up/sketch/golden.mjs         # the judge's answers the game's judge is held to
node docs/archive/fuzz-dress-up/sketch/build-page.mjs     # mocks/house-of-loom.html
node docs/archive/fuzz-dress-up/mocks/make-mocks.mjs      # screens, storyboards, clips
```

They need Node, `ffmpeg`, and the `sharp`, `esbuild` and `prettier` already
installed under `frontend/node_modules`. `sound/out/` is ignored by git.
