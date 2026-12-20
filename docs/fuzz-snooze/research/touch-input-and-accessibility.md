# Touch input and accessibility for a one-axis shooter

## Summary

Dragging from anywhere is the best-supported touch default: the thumb stays off the creature, and in a study of a one-axis paddle game position control beat left-and-right control. Automatic fire while touching is what mobile shooters ship, and accessibility guidelines favor it because it removes rapid taps and long holds; aiming then matters less, so skill has to sit in dodging and in timing the Jolt. A drag needs a no-drag alternative (WCAG 2.5.7). The flash limit is 3 per second. I found no published number for an offset above the finger, a drag dead zone, or the smallest readable moving object.

## 1. Touch controls for moving along one axis

- **Drag from anywhere (relative).** The thumb rests low and never covers the creature, and nothing jumps on touch-down. One browser shooter's developer chose it for that reason ([devlog](https://loubagel.itch.io/sleigh-invaders/devlog/853500/mobile-controls-auto-fire), search excerpt only; the page returned 404). An arcade port uses slide-anywhere at 1:1, to its reviewer's approval ([review](https://www.pocketgamer.com/dodonpachi-resurrection/review/)).
- **Creature follows the finger.** Obvious at once ([MDN's sample](https://developer.mozilla.org/en-US/docs/Games/Techniques/Control_mechanisms/Mobile_touch)). But the finger hides the creature and nearby threats ([developer interview](https://www.pocketgamer.biz/best-of-british-grey-alien-games-talks-the-pros-and-cons-of-touchscreen-controls/)), and the creature jumps to where the finger lands. Drawing it above the finger trades hiding for a felt disconnect (review excerpts; pages not opened).
- **Left and right buttons.** The same inputs as keys and switches, but less exact (study below), and with no edge to feel, the thumb slips off (same interview).
- **Tap a place to go there.** Single taps, so it can be the 2.5.7 alternative; [XAG 107](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107) praises click-to-move beside drag.
- **Tilt.** Called too imprecise, and unusable in a vehicle (same interview); needs a non-motion alternative and an off switch ([WCAG 2.5.4, A](https://www.w3.org/WAI/WCAG22/Understanding/motion-actuation.html)).

**Research.** Twelve people played a Pong-like one-axis game on a tablet with touch and tilt, as position and as velocity control. Position control missed less (16.6% against 23.5%) and reached higher levels (touch 5.7 against 4.6; tilt 8.6 against 4.2). Touch with position control was the near-unanimous favorite ([Teather and MacKenzie, 2014](https://www.yorku.ca/mack/ie2014.html)).

**What ships.** Drag is the usual default; one arcade classic's phone version also offers buttons and tilt (store listing, search results only). Apple says to show a movement control where the thumb lands ([Apple HIG, game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls)).

**Accidental inputs and numbers.** Without `preventDefault` in touch handlers the page scrolls under the game (MDN, above). XAG 107 asks for dead space around touch targets, adjustable swipe sensitivity, and for analog inputs a range of at least 50% either way. Not found: a published drag dead zone, gain ratio, or offset above the finger. The main enthusiast forum returned 403.

## 2. Firing on touch

- **Convention: fire by itself while the finger is down.** A current arcade-brand phone shooter fires only while touching and pauses on lift. Its reviewer notes that aim and shot timing then matter little and play becomes mostly dodging ([AV Club](https://www.avclub.com/galaga-wars-apple-arcade-shmup)).
- **Comfort.** Tap-to-fire means rapid taps; a fire button means a long hold and a second thumb. XAG 107 and the [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/) (GAG) say to avoid both or offer an alternative; XAG 107 names auto-fire toggles. Fire-while-touching is still a hold, so "always fire" is worth offering (my inference).
- **A special with one thumb.** Side buttons (the port above); a second-finger swipe ([Kotaku](https://kotaku.com/some-bullet-hell-shooters-are-too-hard-some-are-too-ea-30756140)), which breaks one-handed play and fails WCAG 2.5.1 without an alternative; lift to charge, touch to release (guides, search results only), which clashes with pause-on-lift. Apple suggests double tap or touch and hold for a variant action.

## 3. Keys and mouse

- **Keys.** MDN binds arrows and WASD together, fire on Space or X, Enter to start, and wants the whole game playable from keys ([MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Control_mechanisms/Desktop_with_mouse_and_keyboard)). Apple puts the main action on Space because it is large, and asks for rebinding. No source I opened names a standard key for a special or for pause; P and Escape are habit.
- **Single-letter keys** such as P must be switchable off, remappable, or active only while the game has focus ([WCAG 2.1.4, A](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)).
- **Holding.** Read held state each frame from keydown and keyup, as MDN does. [`repeat`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/repeat) marks the system's repeats so one-shot actions can ignore them; [`code`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code) keeps WASD in place on other layouts.
- **Mouse.** MDN's paddle tutorial steers by pointer x with no click ([MDN](https://developer.mozilla.org/en-US/docs/Games/Tutorials/2D_Breakout_game_pure_JavaScript/Mouse_controls)). XAG 107: the mouse must never be the only way.

## 4. Accessibility of action games

- **Flashes, 2.3.1 (A).** At most 3 flashes in any second unless the flashing area is small. A flash is a pair of opposite brightness changes of 10% or more of full white where the darker state is below 0.80; saturated red counts separately. "Small" is under 25% of a 341 by 256 CSS px block, about 21,800 px² (my arithmetic) ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)). GAG adds: no flashing run over 5 seconds, no more than 5 moving or 8 static high-contrast stripes; an off switch is a fallback, not the fix ([GAG](https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/)). [XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118): remove triggers, don't warn, since a first seizure can come without history.
- **Pause, stop, hide, 2.2.2 (A).** Motion that starts by itself, runs over 5 seconds and sits beside other content needs a way to pause, stop or hide it. Real-time games are named; essential motion is exempt, decoration is not ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).
- **Pointer gestures, 2.5.1 (A), and dragging, 2.5.7 (AA).** No multi-finger or path-shaped gesture without a one-pointer alternative; a free drag is not path-shaped ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html)). But what a drag does must also work without dragging, unless essential; games are not mentioned ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)).
- **Color, 1.4.1 (A).** Never the only cue; where players must tell two specific colors apart, a second cue is required whatever the contrast ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)). [XAG 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103) asks for shape, pattern, icon or text, plus sound. Apple names red–green and blue–orange as the hard pairs ([Apple HIG, accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)).
- **Motion from interactions, 2.3.3 (AAA).** Movement the player triggers can be turned off unless essential; honoring the system's reduced-motion setting is a listed technique ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)). GAG asks for an option to hide background movement and [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117) for no camera shake or an off switch.
- **Speed, without shaming.** GAG lists a game speed option as basic for motor access and names a shooter among its examples, with no range ([GAG](https://gameaccessibilityguidelines.com/include-an-option-to-adjust-the-game-speed/)). One platformer's assist mode goes down to 50% in 10% steps (search results only); its designer dropped "Cheat Mode" as judgmental for "Assist Mode" ([Vice](https://www.vice.com/en/article/celeste-difficulty-assist-mode/)). [XAG 108](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/108): describe each option, never belittle, allow changes at any time.
- **One hand, one button.** XAG 107: no simultaneous presses, a simplified scheme, both orientations for mounted phones. A research remake of a classic fixed shooter supports one to three switches, and a non-visual profile using spatial sound and speech ([Access Invaders](https://www.ics.forth.gr/hci/access-invaders)); search results (not opened) describe its one-switch ship as moving and firing by itself while the switch reverses it.
- **Screen readers.** [XAG 106](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/106): narrate menus, HUD and state changes, say when play starts, don't over-narrate, repeat a running state no more than every 7 to 10 seconds. It notes that sound cues can serve better than narration. No source claims live text alone makes dodging playable.

## 5. Sizes

- Platforms: Apple 44 by 44 pt default, 28 minimum, about 12 pt of padding (Apple page above, read through its data endpoint); Android 48 by 48 dp, about 9 mm, 8 dp apart ([Google](https://support.google.com/accessibility/android/answer/7101858)).
- **Target size, WCAG 2.5.8 (AA):** 24 by 24 CSS px, or spacing to match; 44 px at AAA ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
- Games: GAG gives 9.6 mm as the phone minimum, 24 mm as ideal ([GAG](https://gameaccessibilityguidelines.com/ensure-interactive-elements-virtual-controls-are-large-and-well-spaced-particularly-on-small-or-touch-screens/)); XAG 107 gives 15 mm.
- Research: a one-handed thumb study recommends 9.2 to 9.6 mm ([abstract](https://www.microsoft.com/en-us/research/?p=155150); paper not opened).
- **Moving things:** no standard or study found. WCAG treats a CSS pixel as about 0.0213° of view, so 48 px is about 1°. Taking touch-target size as the floor for things the player must recognize is my derivation, not a finding.

## 6. Pausing and attention

- **Hidden tab.** Browsers mostly stop animation frames and throttle timers in background tabs; pause on `visibilitychange`. Tabs playing audio are not throttled, so stop sound explicitly ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)).
- **Coming back.** Android's guidance: pause game and sound on any interruption and wait for the player; resuming unasked is called the commonest mistake ([2011 post](https://android-developers.googleblog.com/2011/11/making-android-games-that-play-nice.html), search result only). XAG 108: pausable at any time.
- **Finger lift.** The shooter in section 2 pauses on lift; players (search results) both praise this and ask to turn it off.
- **Phone turns.** WCAG 1.3.4 (AA): don't lock orientation unless essential ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html)). Nothing found on what games do at the moment of rotation.
- **Countdown on resume.** No platform guidance found. Players ask for one; developers note input must stay blocked until it ends (forum posts, search results).

## What this suggests for the design

- Default to drag from anywhere, x only, 1:1, with sensitivity adjustable by at least ±50%.
- Keep a thumb strip below the rug, so the finger never covers the creature.
- Ship a no-drag way to move (tap-to-go or left and right buttons); skip tilt, or make it opt-in.
- Fire automatically, with an "always fire" choice; put the skill in dodging and Jolt timing.
- Jolt: one button by the thumb, 48 px at least and nearer 9.6 to 15 mm, with dead space around it; Space and a click on desktop. No second-finger gesture.
- Keys: arrows and A/D by `code`, held-state input; P and Escape only while the game has focus. The mouse steers by pointer x.
- Never more than 3 flashes a second, and no red flashing; mark a Jolt with one change.
- Offer game speed (say 50% to 100% in 10% steps) with plain labels, changeable mid-run.
- Tell hazards from targets by silhouette and sound, not hue.
- Reduced motion: no shake, a still background, fades.
- Pause on hidden tab, lost focus and rotation; resume only on the player's action, after a short countdown with input blocked.
- Announce start, pause, Jolt ready, a life lost and game over; give hazards a panned sound.
