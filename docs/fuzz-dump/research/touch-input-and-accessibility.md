# Research: touch input and accessibility

Read on 2026-12-13. Sources were game reviews, store pages, forum and
devlog posts (prose only), design articles, two research papers,
WCAG 2.2, the Game Accessibility Guidelines, the Xbox Accessibility
Guidelines and browser support tables. No game source code,
repository, gist, code snippet or coding tutorial was opened or read.
Several sites refused automated reading (TouchArcade, 148Apps, IndieDB,
AbleGamers, the rights holder's newsroom); a claim that rests only on a
search summary of such a page is marked "unverified". The shared search
budget ran out near the end, so three topics are thin: an iOS haptics
workaround, blind-accessible falling-block games, and published
gesture numbers.

## Part A. Touch control schemes

### A1. Swipe and drag in the official mobile apps

| App (years)                      | Scheme                                                                                      | What reviewers said                                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EA, iPhone (2008)                | Hold and slide to move; tap either side of the piece to rotate that way; flick down to drop | A flick down is sometimes read as a move sideways; fast levels "all but impossible" [pg08]                                                                |
| EA, Marathon mode (2011 to 2014) | Drag to move, tap to rotate, swipe down to drop                                             | "doesn't work at all", pieces misplaced even at level 1 [gz11]; "incredibly awkward", needs constant attention [com14]                                    |
| N3TWORK (2020)                   | Swipe only, with haptic feedback                                                            | One control option where EA offered two (unverified) [n3]                                                                                                 |
| PlayStudios (2021 on)            | Swipe by default, on-screen buttons as an option                                            | Swipe "fantastic most of the time"; buttons "small and slightly awkward", "unscalable and immobile", cramped enough to hurt thumbs; controls "janky" [as] |

Common complaints:

- Hard drop that fires by accident, or not at all. PlayStudios store
  reviewers say a quick flick is ignored and a slow swipe is needed,
  that the finger must lift before a hard drop (the older app allowed
  move, rotate and drop in one touch), and that the button layout's up
  arrow hard drops (unverified) [as-s].
- A downward flick drifting a column sideways [pg08].
- Tapping to rotate while dragging is hard at speed [pg08]; tucks and
  spins are "very difficult" with swipe (unverified) [as-s].
- The controls need constant attention, taken from the board [com14].
- Finger over the board: no review of these apps said it plainly. It is
  the main complaint about Dr. Mario World (A4).

[as-s]: https://apps.apple.com/ca/app/id1491074310?l=en-ca

Sources without an address:

- [pg08]: Pocket Gamer, its review of the 2008 iPhone edition.
- [gz11]: Gamezebo, its 2011 review.
- [com14]: Cult of Mac, its 2014 review of the iOS app.
- [n3]: IBTimes, its article on the N3TWORK app and the EA version it
  would replace.
- [as]: the licensed mobile app's store listing.

### A2. One-touch and tap-to-place

- EA One Touch (2011): each piece shows four silhouettes where it fits,
  and you have "just a few seconds" to tap one [pg11]. Tapping again
  shows other options; with no choice the piece falls in the center
  [com14]. The four do not always cover every fit [pg11].
- The 2013 "Blitz" mobile edition: silhouettes sit on the stack, the game picks the
  best spots, and a tap places the piece [gi13]. A cycle button shows
  other spots, Drag-and-Place adds precision, and a "Swipe" setting
  restores classic control (unverified) [blitz-s]. Rounds last two
  minutes; when the stack reaches the top, the top four lines go and
  play continues [gi13].
- The "Switch" web edition, a switch-access web version of the classic
  falling-block game: two switches, no time limit,
  and each turn a choice between the best and the worst move [unc].

| View    | Source                      | What they said                                                                                                                        |
| ------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| For     | Gamezebo, 2011              | "a real game changer", a "perfect fit for touch-screens", though at first "a truly weird control concept" [gz11]                      |
| For     | Cult of Mac, 2014           | Works better with touch "than any other control scheme I've seen" [com14]                                                             |
| For     | Pocket Gamer, 2013          | "a breathless rhythm while retaining its familiar tactical core" [pg13]                                                               |
| Mixed   | Game Informer, 2013         | "the easiest version" of the classic game available; auto placement removes much of the challenge; still the most fun on touch [gi13] |
| Against | Detractors, per Cult of Mac | It removes core elements of a game already perfect [com14]                                                                            |

What it changes: skill moves from finger precision to choosing well
under time pressure. Reviewers who wanted play on glass to work liked
it. Players who value tucks, spins and exact handling lose them, and a
menu of four hides some legal spots.

[unc]: https://cs.unc.edu/~gb/blog/2020/01/31/switch-acessible-games

Sources without an address:

- [pg11]: Pocket Gamer, its review of the EA One Touch edition.
- [gi13]: Game Informer, its 2013 iOS review of the "Blitz" edition.
- [pg13]: Pocket Gamer, its review of the "Blitz" edition.
- [blitz-s]: Windows Central, its review of the "Blitz" edition for
  Windows Phone.

### A3. On-screen buttons and virtual D-pads

- The PlayStudios buttons could not be resized or moved [as]. A review
  of another falling-block game found its D-pad "far too small" yet
  big on screen, and a slightly missed press did nothing [c3].
- A player quit a phone falling-block game after hitting the virtual
  D-pad's up (hard drop) by accident, and asked to remap it
  (unverified) [itch-dpad].
- Designers in 2013 called "floating d-pads" awkward [gd13a]; another
  2013 article: virtual buttons are "always a mistake" [gd13b].
- In a Pong-like study, position control (finger sets paddle position)
  beat velocity control (a joystick-like strip): misses fell from 23.5%
  to 16.6%, and players preferred it. The authors also ask for
  scalable controls [york14]. That favors drag over a held D-pad, but
  it was not a falling-block game.
- Size: the Xbox guidelines suggest at least 15 mm targets on phones,
  adjustable size, spacing and position, presets, and inactive space
  around each target [xag107]. The Game Accessibility Guidelines give
  9.6 mm as a phone minimum and 24 mm as ideal [gag-size].

[itch-dpad]: https://itch.io/post/11307901
[gd13a]: https://www.gamedeveloper.com/game-platforms/designing-better-controls-for-the-touchscreen-experience
[gd13b]: https://www.gamedeveloper.com/design/let-s-talk-about-touching-making-great-touchscreen-controls
[york14]: https://www.yorku.ca/mack/ie2014.html
[xag107]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107
[gag-size]: https://gameaccessibilityguidelines.com/ensure-interactive-elements-virtual-controls-are-large-and-well-spaced-particularly-on-small-or-touch-screens/

Sources without an address:

- [c3]: Cubed3, its review of an Android color-brick game.

### A4. Related games

| Game                            | Touch scheme                                                                                                            | What was reported                                                                                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dr. Mario World (2019 to 2021)  | Drag a capsule up onto the field, drag it again while it floats, tap to rotate; most stages cap capsules, not time [mw] | Praised for easy dragging (unverified) [gi-dmw]; also "beyond finicky", and big fingers "obscure a lot of what's going on" [pg-dmw]                                                             |
| Lumines Puzzle and Music (2016) | Tap to rotate, swipe to move, swipe down to drop; portrait                                                              | Seven months tuning swipe speed, angle, distance and hold times; portrait chosen from playtests [lum]. Kotaku tapped "multiple times" for one rotation [kot]; another critic felt a delay [lum] |
| Puyo Puyo Puzzle Pop (2024)     | Touch by default, gamepad supported                                                                                     | Touch "may require getting some used to"; hard to drop fast or fit tricky spots (unverified) [puyo-s]                                                                                           |
| Tricky Towers mobile            | "Simple 1 finger controls" per its store page                                                                           | Easy to pick up; no detail found (unverified) [tt]                                                                                                                                              |
| A fan Dr. Mario game            | Its own scheme                                                                                                          | A player asked for "swipe to move, tap to rotate", as more comfortable [itch-drm]                                                                                                               |
| Block-placement games           | Drag a piece into a grid                                                                                                | The dragged piece is drawn offset above the finger, more so near the top edge (unverified) [offset]                                                                                             |

In Architect, a touch falling-block game, a grabbed piece stopped
falling, which undercut the speed challenge (unverified) [arch]. A
game set in a well snapped free movement to the nearest cell once
input stopped [blocklet].

[mw]: https://www.mariowiki.com/Dr._Mario_World
[gi-dmw]: https://www.gameinformer.com/review/dr-mario-world/a-spoonful-of-sugar
[pg-dmw]: https://www.pocketgamer.com/dr-mario-world/review/
[lum]: https://en.wikipedia.org/wiki/Lumines:_Puzzle_%26_Music
[kot]: https://kotaku.com/even-in-portrait-mode-lumines-keeps-shinin-1786092660
[puyo-s]: https://steamcommunity.com/app/1259790/discussions/0/787664386892249697
[tt]: https://apps.apple.com/us/app/id1067633232
[itch-drm]: https://itch.io/t/5189634/alternative-mobile-control-scheme
[offset]: https://gamedeveloper.com/design/porting-to-a-mobile-touch-interface
[arch]: https://www.indiedb.com/games/architect-puzzle-game
[blocklet]: https://kolpaque.itch.io/blocklet/devlog/712090/devlog-1-moving-the-analogous-blocklet-in-the-discrete-well

### A5. Gesture thresholds and tuning

No official falling-block app publishes its numbers, and no review
gave any. Lumines tuned for seven months without saying what it chose
[lum]. What exists:

| Parameter                  | Reported value or practice                                                                                              | Status       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------ |
| Tap vs drag ("touch slop") | One phone OS uses 8 dp (raised from 4); one UI toolkit raised 8 to 18 px after users missed taps [slop]                 | unverified   |
| Slop trade-off             | Too large feels "spongy"; too small turns taps into drags [moz]                                                         | bug thread   |
| Flick                      | Distance, a short time and release speed; one patent's scroll example is 1500 px/s [pat]                                | example only |
| Direction                  | Dead zone, then favor the axis in use, the bias growing with swipe size; ignore short swipes near 45 degrees [crossniq] | devlog       |
| Column step                | You "barely move your finger" in the official swipe mode [tcom]                                                         | unverified   |
| Hard drop                  | Must register as a quick flick, without lifting first [as-s]                                                            | user reviews |

Relative or absolute: the official swipe modes are relative; only the
finger's movement counts [tcom]. Dr. Mario World put the piece under
the finger and drew the occlusion complaint [pg-dmw]. No source
compared the two for falling blocks.

[slop]: https://api.flutter.dev/flutter/gestures/kTouchSlop-constant.html
[moz]: https://bugzilla.mozilla.org/show_bug.cgi?id=1116569
[pat]: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9134899
[crossniq]: https://maxkrieger.itch.io/crossniq/devlog/9448/systems-breakdown-swipe-movement-controls

Source without an address:

- [tcom]: the rights holder's site, its article on playing on a
  touchscreen.

### A6. Handedness, one thumb and reach

- A 2013 study of over 1,300 people found 49% held the phone in one
  hand. The bottom is easiest to reach, the top a stretch, and on big
  phones the bottom corners get hard too (unverified) [ala].
- The Xbox guidelines ask for play in portrait and landscape, since some
  players mount the device on a wheelchair or table [xag107].
- No source rated where Hold or Rotate should sit (not found).

[ala]: https://alistapart.com/1-2-phone-grips-jpg/

### A7. Haptics on the web

- The Vibration API works only in Chromium browsers (Chrome, Edge,
  Samsung Internet, Android WebView). Safari and every iOS browser
  never shipped it, and WebKit opposes it. Firefox removed it on
  desktop and disables it on Android [vib].
- Chrome needs a prior user tap ("sticky activation") and blocks it in
  cross-origin iframes [vib]. caniuse lists iOS Safari as unsupported
  through 26.3 [ciu-vib]; iPhone workarounds were not researched.

[vib]: https://w3c.github.io/vibration/reports/implementation.html
[ciu-vib]: https://caniuse.com/vibration

### A8. Browser pitfalls for a game on a phone

| Pitfall                        | What happens                                                    | Mitigation                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pull to refresh                | A drag down at the page top reloads                             | `overscroll-behavior-y: contain` on the root [ob]; a WebKit bug says iOS can still pull at times [ob-wk]                                           |
| Edge swipe back (iOS)          | A drag from the side edge leaves the page                       | Cannot be fully blocked; cancelling touches near the edges helps since iOS 13.4, not while the page scrolls [edge]. Keep input off the outer edges |
| Swipe down in fullscreen (iOS) | Exits fullscreen                                                | Reported by a web game developer, no fix given [itch-ios]                                                                                          |
| Double-tap zoom, 300 ms delay  | A second tap zooms; taps lag                                    | Viewport `width=device-width`; `touch-action: manipulation` keeps pinch zoom [tap300]                                                              |
| Browser takes the gesture      | `pointercancel` cuts the stream                                 | `touch-action: none` on the board, set before the touch; treat `pointercancel` as a lift [pe]                                                      |
| Touch vs pointer events        | Two APIs                                                        | Pointer events cover touch, mouse and pen in one stream [pe]                                                                                       |
| Rotation                       | Orientation lock needs fullscreen; none on iPhone as of 2024    | Lay out both orientations, or show a turn-your-phone screen [orient]                                                                               |
| Notch, home bar                | Content under the cutout or gesture bar                         | `viewport-fit=cover` and `env(safe-area-inset-*)` padding; test home-screen mode [safe]                                                            |
| Gamepad on iOS                 | Works since Safari 10.3; some buttons vanish in iPad fullscreen | Test fullscreen on iPad [gp]                                                                                                                       |

[ob]: https://developer.chrome.com/blog/overscroll-behavior
[ob-wk]: https://bugs.webkit.org/show_bug.cgi?id=275947
[edge]: https://pqina.nl/blog/blocking-navigation-gestures-on-ios-13-4
[itch-ios]: https://itch.io/t/3016335/how-to-deal-with-ios-gestures-for-browser-games
[tap300]: https://developer.chrome.com/blog/300ms-tap-delay-gone-away
[pe]: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
[orient]: https://bugs.webkit.org/show_bug.cgi?id=257695
[safe]: https://webkit.org/blog/7929/designing-websites-for-iphone-x/
[gp]: https://caniuse.com/gamepad

## Part B. Keyboard and gamepad

Keyboard defaults in the rights holder's guideline, as the genre's
community wiki lists them
[tw]:

| Action                    | Guideline key      | Common extra |
| ------------------------- | ------------------ | ------------ |
| Move left, right          | Left, Right arrows |              |
| Soft drop (does not lock) | Down arrow         |              |
| Hard drop (locks)         | Space              |              |
| Rotate clockwise          | Up arrow           | X [te]       |
| Rotate counterclockwise   | Z, Left Ctrl       |              |
| Hold                      | C, Shift           |              |
| Pause                     | not listed         | Esc, F1 [te] |

- The console mapping puts hard drop on joystick Up, with the left fire
  button rotating counterclockwise and the right one clockwise [tw]. So
  Up rotates on keyboards but hard drops on pads. A forum post says Up
  as hard drop has been standard since 2001, while many players expect
  Up to rotate (unverified) [up].
- Recommended handling: auto-shift delay (DAS) 10 frames, about 167 ms;
  auto-repeat (ARR) 2 frames, about 33 ms; lock delay 0.5 s; a ghost
  piece, sometimes optional; up to six next previews [tw]. One site
  suggests DAS 133 ms and ARR 0 for competitive play (unverified) [das].
- WASD: no standard found. Some games rotate on Q and E (unverified)
  [keys-s].
- Remapping: the Xbox guidelines ask for in-game remapping of every
  control including Esc, by action, with hints that update, no two
  buttons at once, and full play by keyboard alone [xag107]. Remapping
  is a Basic item in the Game Accessibility Guidelines [gag].

[te]: https://www.magicgameworld.com/?p=36130
[up]: https://itch.io/post/4669202
[gag]: https://gameaccessibilityguidelines.com/full-list/

Sources without an address:

- [tw]: the genre's community wiki, its page on the guideline.
- [das]: a fan site's controls page.
- [keys-s]: StrategyWiki, its controls page for the sequel to the Puyo
  Puyo crossover edition.

## Part C. Accessibility

### C1. Which rules apply

| Rule                                         | What it asks                                                                                      | For this game                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| WCAG 2.2.1 Timing Adjustable (A)             | Turn off, adjust (10x) or extend a time limit; exceptions for real-time and essential limits [wt] | Gravity may count as essential, but an untimed mode is the honest fix |
| WCAG 2.2.2 Pause, Stop, Hide (A)             | Moving content can be paused                                                                      | Pause any time; still menus                                           |
| WCAG 2.3.1 Three Flashes (A)                 | At most 3 flashes a second, or under the area limit [wf]                                          | Line clears, combos, game over                                        |
| WCAG 2.3.3 Animation from Interactions (AAA) | Motion set off by input can be turned off                                                         | Reduced motion setting                                                |
| WCAG 2.5.1 Pointer Gestures (A)              | Path gestures have a single-pointer alternative                                                   | Swipes need a tap path                                                |
| WCAG 2.5.2 Pointer Cancellation (A)          | Act on release, or allow undo                                                                     | Menus act on release                                                  |
| WCAG 2.5.7 Dragging Movements (AA)           | A no-drag alternative, which cannot be only a swipe or flick [wd]                                 | Tap-to-place or buttons                                               |
| WCAG 2.5.8 Target Size (AA)                  | 24 by 24 CSS px, or spaced; 44 px at AAA [ws]                                                     | Buttons, menus                                                        |
| WCAG 1.4.1 Use of Color (A)                  | Color is not the only cue                                                                         | Fuzzball types                                                        |
| WCAG 1.4.11 Non-text Contrast (AA)           | 3:1 for graphics needed to understand content                                                     | Pieces, ghost, well                                                   |
| WCAG 4.1.3 Status Messages (AA)              | Status reaches screen readers without moving focus                                                | Score, game over                                                      |

Game Accessibility Guidelines that fit [gag]. Basic: remap controls,
adjustable sensitivity, simple controls, large well-spaced touch
controls, adjustable game speed, no color-only or sound-only
information, no flicker, a wide choice of difficulty, tutorials.
Intermediate: no holds, no simultaneous actions, stationary targets,
hide background movement, distinct sounds, practice without failure,
mobile screen readers, control reminders. Advanced: no precise timing
needed, no sudden unexpected movement. Xbox guidelines that fit: 106
narration, 107 input, 108 difficulty, 117 motion, 118 photosensitivity.

[wt]: https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html
[wf]: https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
[wd]: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
[ws]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html

### C2. Color blindness and telling pieces apart

- Red-green color blindness affects about 8 to 10% of males. Add a
  second cue first (shape, symbol, pattern, text), then presets for
  deuteranopia, protanopia and tritanopia. Whole-screen filters are "a
  blunt instrument" players often dislike. Orange against blue is safe
  for the three common types [gag-col].
- The Puyo Puyo crossover edition has letter-marked "Alphabet Puyos", criticized for
  sitting behind an unlock (unverified) [ag]. Puyo Puyo Champions added
  color presets and a filter [sil]. Collapsus, a falling-block game,
  ships 8 colorblind-friendly palettes among 50; a player still asked
  for symbols (unverified) [col].
- A round fuzzball has no outline to vary: the cue must be its face,
  ears, markings or pattern.

[gag-col]: https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/
[ag]: https://ablegamers.org/unlockingaccessibilitypuzzlegames/
[sil]: https://www.siliconera.com/puyo-puyo-champions-color-blind-options-and-new-characters-confirmed/
[col]: https://wraithgames.itch.io/collapsus/devlog/386070/collapsus-early-access-may-2022-update-is-live

### C3. Reduced motion

- Xbox: a way to turn off moving backgrounds; avoid screen shake and
  bobbing or let players turn them off; avoid repeated side-to-side or
  up-and-down motion that is not core to play [xag117].
- Vestibular triggers: parallax, scaling and zooming, spinning, motion
  at several speeds or directions. The OS setting reaches the page as
  `prefers-reduced-motion`, but Windows frames it as "Show animations",
  on by default, so an in-game toggle is needed too [rm-wk] [rm-web].
- Turn off: shake, board bounce, zoom punches, parallax, big particle
  bursts, idle wobble. Keep, shorter: piece movement and row removal.

[xag117]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117
[rm-wk]: https://webkit.org/blog/7551/responsive-design-for-motion/
[rm-web]: https://web.dev/learn/accessibility/motion

### C4. Flashing on line clears

- WCAG: no more than three flashes in a second unless the flashing area
  is small (25% of a 10 degree field, about 341 by 256 px on a 1024 by
  768 screen). Close viewing or zoom can still affect people [wf].
- Xbox: a flash is a 10% luminance change; failure is over three a
  second across about 20% of the screen; saturated red fails sooner;
  high-contrast stripes over 20% fail too. About 1 in 4,000 people can
  have a seizure from such images, so remove triggers rather than warn
  [xag118].
- Never call a setting "epilepsy safe"; name what it does, like "screen
  flash effects" [gag-fl]. On a portrait phone four full rows can pass
  20% of the screen, so a classic blinking clear is a real risk.

[xag118]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118
[gag-fl]: https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/

### C5. Speed, relaxed play and pause

- Game speed is a Basic guideline; it helps motor and cognitive access
  ("As you get older your reactions slow") [gag-sp]. Practice without
  failure is Intermediate; no essential precise timing, Advanced [gag].
- Xbox: four or more difficulty presets; change them any time without
  losing progress; an ultra-low level; names that do not mock the
  player; pause at any time [xag108]; game speed as well as remapping
  [xag107]. Precedents: the "Switch" web edition has no time limit [unc]; the
  2013 "Blitz" mobile edition removes the top four lines when the stack reaches the top [gi13].

[gag-sp]: https://gameaccessibilityguidelines.com/include-an-option-to-adjust-the-game-speed/
[xag108]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/108

### C6. Alternatives to drag, and target size

- WCAG 2.5.1 and 2.5.7 mean every swipe, drag or flick needs a path of
  single taps or presses [wd]. Tap-to-place and buttons qualify; a
  second swipe scheme does not.
- Xbox: act on touch-end, allow sliding off to cancel, and avoid or
  offer alternatives to drags, holds, rapid taps, multi-finger gestures
  and tilt. Down-event actions are fine where essential, as in timing
  play [xag107]. So menus act on release; move buttons can act on press.
  Target sizes are in A3 and C1.

### C7. Screen readers in a real-time game

- Xbox: use the platform screen reader or text to speech; narrate state
  and context changes; "don't overdo narration"; put key words first;
  let players cancel or repeat speech and set its rate; repeating a
  timed state every 7 to 10 seconds is fine [xag106].
- Web live regions: polite almost always, assertive only for critical
  events; a timer role is silent by default; do not announce every score
  change; screen readers can drop updates that come too fast [aria].
- Accessible falling-block games: little found. A musical
  falling-block game assumes a screen reader (unverified) [musical];
  Collapsus is tagged "blind friendly", details not read (unverified)
  [col]; the "Switch" web edition turns each move into a choice [unc]. This needs
  more research.
- Inference: announce the new piece, clears, level, a near-top stack,
  pause and game over; leave steps and score ticks to sound. Screen
  reader play likely needs no gravity and a list of spots to pick.

[xag106]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/106
[aria]: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
[musical]: https://www.applevis.com/comment/106032

### C8. Cognitive access and sound

- The ghost piece and next queue are guideline features [tw]. Avoid
  sudden unexpected events (Advanced) [gag]: a top-out with no warning
  is one, so warn as the stack nears the top, not by color alone.
- No essential information by sound alone (Basic); distinct sounds per
  event (Intermediate) [gag]; separate volume controls [xag106].

## What this suggests for the design

1. **Default touch scheme: relative drag, anywhere.** The finger works
   anywhere on the board or a touch band below it, so it need not cover
   the pieces. Starting values to tune in playtests (no source gives
   numbers):
   - Tap = rotate clockwise: under 10 CSS px of travel (between the 8 dp
     and 18 px slops in A5), lifted within 250 ms; fires on lift.
   - Dead zone 10 CSS px, then lock the axis until lift, so a flick
     cannot drift a column.
   - Sideways: one column per cell width of travel (about 30 to 36 CSS
     px on a phone), counted from the last step. Sensitivity 0.5x to 2x.
   - Drag down: soft drop, one row per cell height; it never locks.
   - Hard drop: a flick of 2 cell heights or more within 150 ms, at 1
     CSS px per ms or more, within 30 degrees of straight down; it fires
     at once, mid-touch, even after sideways moves.
   - Hold: a button low in the thumb zone, side swappable.
2. **Drop settings.** "Flick down to drop" on or off, and hard drop on a
   button only. Accidental hard drop is the most repeated complaint.
3. **Alternative scheme: tap to place.** Tap a column and the ghost
   moves there; tap the ghost or a Drop button to place; a Rotate button
   turns the piece. All single taps, so it meets WCAG 2.5.1 and 2.5.7,
   suits switch and voice access, and pairs with Relaxed mode. Offer
   every legal spot, never a menu of four.
4. **Buttons as a third layout.** Move, rotate both ways, soft and hard
   drop, Hold; at least 15 mm (about 60 CSS px) each with a gap around
   it; resizable, movable, mirrorable; hard drop far from the move keys.
5. **Default key map.** Left, Right move; Down soft drop; Space hard
   drop; Up and X rotate clockwise; Z and Left Ctrl counterclockwise;
   C and Shift hold; Esc and P pause. Left-hand set: A, D move; S soft
   drop; W clockwise; Q counterclockwise; Space and C shared. An option
   makes Up hard drop.
6. **Gamepad map.** D-pad or left stick moves; Down soft drop; Up hard
   drop (guideline console); right face button clockwise, bottom face
   button counterclockwise; shoulders Hold; Start pause.
7. **Remapping and handling on day one.** Remap every action on every
   device, with hints that update. DAS 167 ms and ARR 33 ms by default,
   both adjustable, plus soft drop speed.
8. **Harden the page.** `touch-action: none` on the play area, root
   `overscroll-behavior: contain`, `width=device-width`, safe-area
   padding, `pointercancel` as a lift, no input on the outer 20 px side
   edges, both orientations laid out. Test on a real iPhone.
9. **Haptics only as a bonus.** Short pulses on lock and clear, Android
   only, behind a setting, never the only signal.
10. **A shape cue for each fuzzball type.** A distinct face, ear or
    marking; palette presets for the three common types; 3:1 contrast;
    no color-only cue anywhere, including danger.
11. **Safe line clears.** No blinking rows: one soft fade or pop, under
    three luminance flashes a second, no saturated red, no white
    screen. A "Screen flash effects" setting. Check big combos.
12. **Reduced motion.** Follow `prefers-reduced-motion`, plus an in-game
    toggle that removes shake, bounce, zoom, parallax, big particles and
    idle wobble but keeps piece movement clear.
13. **Speed, Relaxed mode and pause.** A fall speed setting; a Relaxed
    mode with no gravity; a no-game-over option that clears top rows,
    as the "Blitz" edition did; pause by button and Esc, auto-pause when the tab is
    hidden; all changeable mid-game without losing the run.
14. **Speech and sound.** A polite live region for the new piece,
    clears, level, near-top warnings, pause and game over, nothing per
    step. Sound is never required: every cue has a visual twin. Ghost
    piece and 3 next previews on by default.
