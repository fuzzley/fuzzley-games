# Research: feel, sound and pacing

Read on 2026-12-13: prose wikis, reviews, design and audio articles, a
composer interview, Xbox and W3C accessibility guidelines, four papers and
a mobile benchmark summary. Some sites refused automated reading; a fact
resting only on a search-result excerpt is marked "(excerpt)". The juice
talks were not watched, only summaries. No source code was opened, read
or quoted, and no art or sound was downloaded or copied. The web-search
allowance ran out before every gap closed; gaps are marked "unverified".
Frame counts assume 60 fps: 1 frame is about 16.7 ms.

## Part A. Game feel

### A1. Delays in notable versions

| Version                               | Entry delay                | Line clear delay                 | Lock delay        |
| ------------------------------------- | -------------------------- | -------------------------------- | ----------------- |
| 1989 NES edition (60.1 fps)           | 10 to 18 f (166 to 300 ms) | 17 to 20 f (283 to 333 ms)       | not covered       |
| GM (arcade)                           | 25 to 30 f (417 to 500 ms) | 40 to 41 f (667 ms)              | 30 f (500 ms)     |
| TAP Master, level 900+                | 12 f, 6 f after clears     | 6 f (100 ms)                     | 17 f (283 ms)     |
| GM and the 2006 DS edition            |                            | 400 to 700 ms                    |                   |
| Puyo Puyo crossover edition (excerpt) |                            | 35, 40, 40, 45 f for 1 to 4 rows |                   |
| Rights holder's guideline advice      | 6 f (100 ms)               | no fixed value                   | 500 ms, 15 resets |
| 2018 'Effect' edition, Master         |                            | 500 ms at M1 to 10 ms at M30     | 492 ms to 92 ms   |

- The 1989 NES edition's entry delay is 10 frames in the bottom two rows, plus 2 frames for
  each four rows higher.
- GM games shrink every delay as the level rises: the show of a clear is
  traded for flow once players are fast.
- The Puyo Puyo crossover edition scales delay with size: 30 frames base, plus 5 for a
  single, 10 for a double or triple, 15 for four rows (excerpt).
- The 2019 '99' edition's long clear delay "hurts combos" (excerpt).
- The guideline's input advice: 167 ms before auto-repeat, then a cell every
  33 ms. The 2018 'Effect' edition's multiplayer "Slow" setting lengthens entry delay;
  "Fast" shortens line clear delay and auto-repeat.

Buffered input. During entry delay a player can hold a direction, a
rotation or a hold, and it applies on the frame the next piece appears. One
game skips parts of the delay. An iPod version spawns at once but ignores
input for a split second.

Sources: the genre's community wiki, its pages on entry delay, internal delay values, the 1989 NES edition, line clears, the rights holder's guideline and the 2018 'Effect' edition; the genre's fan wiki, its pages on the Puyo Puyo crossover edition's details (excerpt) and the 2019 '99' edition (excerpt).

### A2. What versions do on each event

| Event        | What a notable version does                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spawn        | The guideline: piece appears centered in the top rows and falls at once                                                                                     |
| Move, rotate | The 2018 'Effect' edition, "The Deep": each move or rotation adds a vocal note in B-flat Phrygian, so every player builds a melody that stays in key        |
| Landing      | The 2018 'Effect' edition: a short percussive cue. Lumines Remastered: a light rumble on every drop                                                         |
| Line clear   | The 2018 'Effect' edition: a longer cue (sustained note, four-note synth figure, hit, visual burst) whose notes change each time                            |
| Milestone    | The 2018 'Effect' edition: at 12 lines a bigger cue and a drumbeat join                                                                                     |
| Level up     | The 2018 'Effect' edition switches visuals at line counts and changes tempo with them. Dr. Mario plays a five-note chime when capsules start falling faster |
| Danger       | The 1989 NES edition switches to fast music when the stack is high (excerpt: row 15 and up)                                                                 |
| Game over    | Dr. Mario: the stack fills the bottle's neck. No source found for the animations                                                                            |

A low-reliability blog on the classic falling-block game sums up the usual set: rotation gets "a quick,
neutral click", locking "a soft thud", clears "a brighter effect", and the
four-row clear the biggest. A note on panic music warns that when the
thresholds to enter and leave danger are the same or too close, the music
flips back and forth (excerpt).

Sources: a game-audio analysis of the 2018 'Effect' edition, [Splice interview](https://splice.com/blog/hydelic-q-and-a/), [Nintendo Life, Lumines Remastered](https://nintendolife.com/reviews/switch-eshop/lumines_remastered), [MarioWiki, Dr. Mario](<https://www.mariowiki.com/Dr._Mario_(game)>), a post on the genre's long-running fan forum (excerpt), [panic-music note (excerpt)](https://tropedia.fandom.com/wiki/Songs_in_the_Key_of_Panic), a blog on the classic game's sound design.

### A3. The juice talks and what research says

- "Juice it or lose it" (2012): a plain Breakout clone gains tweening,
  squash and stretch, particles, screen shake and sound, one layer at a
  time (summaries). A paddle face whose eyes follow the ball: unverified.
- "The Art of Screenshake" (2013): about 30 small tweaks to a dull
  shooter, including bigger bullets, muzzle flash, impact effects,
  knockback, permanence (debris stays), camera lerp, screen shake, a brief
  "sleep" (hit pause) and camera kick. The shake points away from the
  gunfire; a hit sprite flashes white for a frame or two. Durations
  unverified.
- Swink's _Game Feel_ (2008): "real-time control of virtual objects in a
  simulated space, with interactions emphasized by polish." Seven
  principles: predictable results, instantaneous response, easy but deep,
  novelty, appealing response, organic motion, harmony. The book was not
  read; the often-quoted 100 ms threshold for "instant" is unverified.
- A 2020 survey calls juice "mechanically superfluous but pleasurable" and
  warns that juice-rich screens make it "hard to learn what aspects of
  interactivity have mechanical importance". Eased motion in a meaningful
  direction says more than random shake. Hit stop lasts "a few frames".
  Mario keeps a jump press 1 to 2 frames, Braid 0.23 s.
- It cites a large study (Kao 2020): medium and high juice beat both none
  and extreme juice on experience, motivation, play time and performance.
- Juul and Begy (2016), a tile-matching game: players rated the juicy
  version higher but played it worse.
- Kao and others (CHI 2024, n = 1,699): feedback tied to success raised
  competence, curiosity and the sense of having an effect. Merely bigger,
  louder feedback lowered all three.
- Juul's casual principles: positive fiction, usability, interruptible
  play, difficulty with lenient punishment, and juiciness, "excessive
  supportive feedback to the player."
- An impact-feel study names hit stop, sound that matches the hit, and
  camera control as the main levers (excerpt).
- From low-reliability guides, unverified: hit stop 2 to 5 frames (33 to
  83 ms); screen shake 0.1 to 0.3 s, fading fast.

Sources: [Game feel, Wikipedia](https://en.wikipedia.org/wiki/Game_feel), [Designing Game Feel: A Survey](https://arxiv.org/abs/2011.09201), [Kao and others 2024](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d), [Juul and Begy 2016](https://adk.elsevierpure.com/en/publications/good-feedback-for-bad-players-a-preliminary-study-of-juicy-interf), [Juul on casual principles](https://www.jesperjuul.net/ludologist/?p=1886), [impact feel study (excerpt)](https://arxiv.org/abs/2208.06155), [talk report](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games).

### A4. The 2018 'Effect' edition and Lumines

The 2018 'Effect' edition builds its music mostly from the game's own sounds, with
vocals added for emotion (excerpt). Moves and rotations play notes from one
mode of the stage's key. Landings and clears trigger cues that change the
arrangement. Layers enter by time (30 s, 50 s, 1:10) and by line count.
The composers change tempo when visuals switch at line counts: about
135 BPM in 4/4 for excitement, 100 to 120 BPM in 6/4 for calm. Kotaku says
fall speed rises and falls with the music, so difficulty "ebbs and flows",
and the rumble matches sound and picture. Particles were chosen for most
graphics because they respond well to music (excerpt). Players need not
lock pieces on the beat.

The Zone. Clearing lines fills a meter in quarters (8 lines a quarter in
Zone Marathon). Starting Zone stops gravity, and cleared rows sink to the
bottom of the well. A full meter gives up to 20 s. At the end all gathered
rows burst at once and the score is added. The music passes through a
low-pass filter, vocals drop out, the piano comes forward, and each clear
plays a chord. A color inversion past 8 lines can be toned down. Game
Informer calls Zone the biggest change to the formula; Kotaku a "lifeline
to newcomers" that gives time to collect your thoughts; Destructoid says it
is no "get-out-of-jail-free card". Trusted Reviews found some tempo shifts
"too extreme" (excerpts). Our reading of why it works: panic turns into
calm under the player's control, and the sound turns soft to match.

Lumines. A vertical Time Line sweeps the 16-column field on the beat. Songs
are in 4/4, so 16 columns equal sixteen eighth notes over two bars. Each
skin brings its own music, sound effects and look, and the tempo sets the
sweep speed. It was meant to be less intimidating than earlier music
games, to reach casual players. Nintendo Life: a light rumble on each drop,
haptics that pulse on the beat, pacing "between frantic and relaxed".

Sources: a game-audio analysis of the 2018 'Effect' edition, [Splice](https://splice.com/blog/hydelic-q-and-a/), Kotaku's review of that edition, the genre's community wiki, its page on that edition, an interview (excerpt), an engine interview (excerpt), Game Informer's review (excerpt), Destructoid's review (excerpt), Trusted Reviews' review (excerpt), [Lumines, Wikipedia](https://en.wikipedia.org/wiki/Lumines), [Nintendo Life](https://nintendolife.com/reviews/switch-eshop/lumines_remastered).

### A5. Pieces that are alive

- Dr. Mario: three viruses revolve slowly in a magnifying glass. When a
  virus of one color is cleared, its glass virus flinches and all three
  stop. When a color is gone, its virus flinches, then disappears. A virus
  laugh is documented in a later microgame; in the main game, unverified.
- Puyo Puyo: "round, slime-like creatures"; "puyo" is a Japanese sound word
  for something soft and wobbly. Split pieces fall with a "really long"
  animation that players avoid because it costs time. Faces, neighbors
  joining, a landing squish and a flash before popping: from memory of
  play, unverified.
- Squash and stretch: keep the volume the same; squash on contact, stretch
  just before and after. Rubber deforms a lot, a bowling ball barely.
  Overdoing it breaks the illusion.
- In games, hold extreme squash for only a few frames. Anticipation adds
  input lag, so start the action at once with a squash frame instead of a
  windup. Keep follow-through short. Slow in and out favors key poses.
- Blinks: close 2 frames, hold 1, open 3 at 24 fps (about 83, 42, 125 ms);
  another tutorial says 3 to 5 down, a hold, 2 to 4 up. Three frames versus
  two changes how real it feels. Fast blinks read as anxious, slow ones as
  a change of thought; big eyes need longer blinks; a long stare reads as
  fear or focus (excerpts).
- People blink 12 to 20 times a minute, 100 to 400 ms each; while reading,
  3 or 4 a minute (excerpt). Idle loops are long so they don't look robotic.
  No source tests what reads at 40 px: unverified.

Sources: [MarioWiki](<https://www.mariowiki.com/Dr._Mario_(game)>), [Puyo Puyo, Wikipedia](https://en.wikipedia.org/wiki/Puyo_Puyo), [Puyo Nexus, Puyo](<https://puyonexus.com/wiki/Puyo_(character)>), [Puyo Nexus, mechanics](https://www.puyonexus.com/wiki/Special_Maneuvers_and_Mechanics), [12 principles for game animation](https://www.gamedeveloper.com/game-platforms/12-principles-for-game-animation), [squash and stretch (excerpt)](https://www.animationmentor.com/blog/squash-and-stretch/), [blinks (excerpt)](https://www.bloopanimation.com/blinking-animation/), [blinks and eyes (excerpt)](https://www.animationmentor.com/blog/tutorial-animate-blinks-eye-movement/), [big eyes (excerpt)](https://www.creativebloq.com/how-to/how-to-design-an-animated-hero), [Blink (excerpt)](https://en.wikipedia.org/wiki/Blink).

### A6. Readability under speed

- The ghost piece shows where the piece will land, drawn fainter than the
  piece and the stack. It cuts misdrops, most of all for beginners. Some
  players confuse it with placed blocks, so it must look clearly different.
- Above one row per frame (the guideline's level 13 to 14), steering during the
  fall stops working; players must pick the column at spawn (blog).
- Too much juice hides what matters (survey); bigger feedback lowered the
  sense of agency (CHI 2024). The 2018 'Effect' edition lets players tone down its
  color inversion.
- No source was found on grid lines or on the contrast of the active piece
  against the pile: unverified.

Sources: the genre's community wiki, its page on the ghost piece; a gravity guide; [survey](https://arxiv.org/abs/2011.09201).

### A7. Reduced motion and flashing

- WCAG 2.3.3 (AAA): motion caused by input can be turned off unless it is
  essential. Changes in color or opacity are not motion. Respect the
  system's reduced-motion setting. It mainly protects people with
  vestibular disorders.
- XAG 117: avoid camera shake or let players turn it off; 0 to 100%
  sliders for shake and full-screen effects are a cited example. Let
  players turn off moving backgrounds.
- XAG 118: a flash is a luminance change of 10% or more. Fail if flashes
  come more than about 3 times a second over about 20% or more of the
  screen. Saturated red fails sooner. Stripes with over 10% contrast across
  20% of the screen also fail. About 1 in 4,000 people can have
  photosensitive seizures.

| Effect               | Reduced-motion version (suggested)             |
| -------------------- | ---------------------------------------------- |
| Screen shake         | None; brief brightness pulse on the well frame |
| Hit stop             | Keep (a pause, not motion) or drop             |
| Squash on landing    | None; a short glow on the landed piece         |
| Particles flying out | Fade in place, no travel                       |
| Row collapse slide   | Instant drop with a crossfade                  |
| Blinks, eye glances  | Keep; they are small and carry state           |

Sources: [WCAG 2.3.3](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html), [XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117), [XAG 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118).

## Part B. Sound

### B1. What notable versions play

| Version               | Sound notes                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| 1989 Game Boy edition | Three music tracks or effects only. A tempo rise in danger is claimed by one blog only: unverified      |
| 1989 NES edition      | Track choice; music turns fast when the stack is high (excerpt)                                         |
| Dr. Mario             | Music "Fever", "Chill" or off; five-note chime at a speed-up                                            |
| 2018 'Effect' edition | In-key notes on moves, cues on landing and clears, tempo changes by line count, low-pass filter in Zone |
| Lumines               | Each skin has its own song and sound effects; the sweep is on the beat                                  |
| Puyo Puyo             | The pop sound is shared across the series                                                               |
| Any version           | Pitch that rises over a Puyo chain or a combo in the classic game: unverified                           |

Sources: Wikipedia's pages on the 1989 Game Boy edition and the 1989 NES edition, [MarioWiki](<https://www.mariowiki.com/Dr._Mario_(game)>), a game-audio analysis of the 2018 'Effect' edition, [Puyo Nexus](<https://puyonexus.com/wiki/Puyo_(character)>).

### B2. Pitch as feedback, and fatigue

- Raise the pitch with each action in a chain, in semitone steps, to
  reinforce its length. A small random pitch change on frequent sounds adds
  natural variation. Harder impacts can sound higher. A semitone is a pitch
  ratio of about 1.06.
- A merge game climbs its scale and adds instruments as a sequence grows,
  which felt more satisfying (excerpt).
- Pentatonic is safe because it has no half steps, so notes picked at
  random agree. Developers call it a shortcut; some musicians hear it as
  lazy (excerpt, craft knowledge). The 2018 'Effect' edition does the same with one
  mode of its key.
- "We create listening fatigue through repetition." Keep iconic cues the
  same so they stay recognizable; vary the frequent ones, "same but
  different". Tally small annoyances as a "nuisance score" in playtests.
- Give frequent sounds several variants, picked at random without
  immediate repeats. Some players mute a game over repetition (excerpts).

Sources: [pitch shifting](https://gamedeveloper.com/audio/the-power-of-pitch-shifting), [merge game audio (excerpt)](https://www.audiokinetic.com/en/blog/midas-merge), [game audio immersion](https://www.asoundeffect.com/game-audio-immersion/), [variants (excerpt)](https://bugnet.io/blog/how-to-fix-sound-effects-too-repetitive).

### B3. Soft creature sounds without voices

What sources say:

- Cute sounds need soft, rounded attacks; any hard attack kills the
  effect. The same bounce an octave lower reads as something heavy
  landing. A clean "boop" sounds like a UI beep, so take the edges off. A
  toy squeak's release makes it endearing. A small animal's purr is a
  burbling or fast thin rattle, not a deep motor (marketing guide,
  excerpt).
- Creature designers blend sources and lean on friction (excerpt).
- Bubble or drop: a sine rising about 20 semitones in about 100 ms, two
  sines an octave apart, a slight random change each time (forum, excerpt).
- Crackle: sparse random clicks through narrow band-pass filters; the
  click density decides crackle versus hiss (research excerpts).

Suggested recipes (our suggestions, not from a source):

| Sound                    | Recipe in prose                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Soft thud (lock)         | Sine falling 400 to 250 Hz over 70 ms, plus a triangle an octave up at -12 dB; 3 ms attack, 90 ms decay; a 1 ms low-passed noise tick on the attack |
| Pop (fuzzball clears)    | Sine rising one octave, 450 to 900 Hz, in 50 to 70 ms; 120 ms decay; a 1 ms noise click                                                             |
| Squeak (worry, surprise) | Sine at 1.2 to 2 kHz gliding up 3 to 5 semitones over 60 ms, light 10 Hz vibrato; 8 ms attack, 80 ms release                                        |
| Purr (content, idle)     | Noise band-passed around 500 Hz, volume pulsing at 20 to 25 Hz; 200 ms fades in and out; very quiet                                                 |
| Static crackle           | 5 to 20 random clicks a second through band-pass at 2 to 4 kHz, low-passed at 6 kHz, about 30 dB below the main cues                                |
| Chime (clear, level)     | Sine plus its octave at -10 dB; 5 ms attack; 400 to 600 ms exponential decay                                                                        |

Sources: [cute sounds (excerpt, marketing)](https://morphic.com/resources/sounds/cute-sound-effects), [creature sounds (excerpt)](https://www.pcgamer.com/how-animal-sounds-are-made-in-games), [bubble forum post (excerpt)](https://www.kvraudio.com/forum/viewtopic.php?p=7285687), [sparse impulse research (excerpt)](https://acris.aalto.fi/ws/portalfiles/portal/67780224/DAFx20in21_paper_22.pdf).

### B4. Mixing for phone speakers

- Most phone speakers struggle below 200 Hz and are nearly silent below
  100 Hz; many filter out everything below 200 Hz to protect the driver.
  Put "bass" weight in 250 to 700 Hz. Harmonics let the brain infer a
  missing low note. Keep anything below 200 Hz in mono.
- One lab-measured phone stayed within ±3.5 dB from about 230 Hz to
  10 kHz. Many Android outputs cut highs near 10 kHz; watch 4 to 5 kHz,
  where small speakers turn harsh (excerpts).
- Loudness: about -18 LUFS (±2) for mobile in one console maker's
  guidance, -16 LUFS in an industry group's; -24 LUFS for console; peaks
  no higher than -1 dBTP (excerpts).
- Keep the loudness range small on mobile, about 5 to 10 LU, so quiet
  sounds are not lost on a bus or train. One audio director suggests
  adapting to room noise at run time instead of one target (excerpt).

Sources: [LANDR](https://blog.landr.com/make-bass-audible-phone-speakers), [phone measurement (excerpt)](https://www.soundandvision.com/content/htc-one-video-and-audio-measurements-page-2), [phone tests (excerpt)](https://www.audiokinetic.com/en/loudness-and-frequency-response-on-popular-smart-phones/), [mastering (excerpt)](https://audiokinetic.com/en/mastering-a-game-with-wwise-part1), [mix levels (excerpt)](https://www.audiogang.org/wp-content/uploads/2015/04/IESD-Mix-Ref-Levels-v03.02.pdf), [Designing Sound](https://designingsound.org/2013/02/20/different-loudness-ranges-for-console-and-mobile-games), [adaptive loudness (excerpt)](https://audiomediainternational.com/mobile-loudness-an-adaptive-approach/).

### B5. Is music expected?

- Many people play mobile games silent. A 2022 survey of 2,400 found only
  8% play with sound on (excerpt; the page is gone). Older in-app data
  found 73% with sound on, varying by country (excerpt). The figures
  conflict; either way, many players never hear the sound.
- A lab study of the classic falling-block game (CHI PLAY 2024, n = 31): no performance difference
  between liked music, disliked music and silence. Liked music raised
  engagement and enjoyment; disliked music lowered immersion. The authors
  suggest letting players control the music.
- A 2012 thesis found no effect of music tempo on performance in the classic game; a
  small poster found tempo changed arousal and happiness (excerpts).
- The famous speed-up is the 1989 NES edition's fast music near the top. Dr. Mario
  uses a chime instead; the 2018 'Effect' edition ties tempo to progress.
- No source was found on retention without music: unverified.

Sources: [survey (excerpt)](https://blog.tapresearch.com/how-sound-preferences-impact-player-engagement), [in-app data (excerpt)](https://toucharcade.com/?p=144198), [Like It or Not (2024)](https://doi.org/10.1145/3677086), [tempo thesis (excerpt)](https://jyx.jyu.fi/handle/123456789/38129).

## Part C. Pacing and difficulty

### C1. Session length

- Mobile games in 2024: median session 5 to 6 minutes, top quarter 8 to 9;
  about 4 sessions a day; median daily play 22 minutes. Puzzle games are
  among the best for retention; no puzzle session figure was found.
  Juul: low time investment is the barrier that still matters most.
- No source gives a casual player's Marathon length. Expert 150-line runs
  take about 2.5 to 3.5 minutes (excerpt). When a new player usually loses
  is unverified. One blog claims casual players without hold, ghost, bag
  and previews die near 50 lines (anecdote).

Sources: [mobile benchmarks](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks), [Juul](https://www.jesperjuul.net/ludologist/?p=1886), the speedrun board for the 2019 '99' edition (excerpt), [7-bag blog and preprint (excerpt)](https://www.preprints.org/manuscript/202601.2206).

### C2. Speed curves

In the rights holder's guideline, Marathon: seconds per row = (0.8 - (level - 1) x 0.007) raised
to the power (level - 1). Level up every 10 lines; usually capped at level
15, so 150 lines. With "endless" on, speed stops rising at the cap.

| Level | ms per row | Fall of 20 rows |
| ----- | ---------- | --------------- |
| 1     | 1000       | 20.0 s          |
| 3     | 618        | 12.4 s          |
| 5     | 355        | 7.1 s           |
| 7     | 190        | 3.8 s           |
| 9     | 94         | 1.9 s           |
| 10    | 64         | 1.3 s           |
| 12    | 28         | 0.6 s           |
| 15    | 7          | 0.1 s           |

The 1989 NES edition (60.1 fps): level 0 is 48 frames a row (799 ms), level 5 is 23
(383 ms), level 9 is 6 (100 ms), 10 to 12 are 5, 19 to 28 are 2 (33 ms),
29 is 1. Auto-repeat waits 16 frames, then repeats every 6.

- A blog calls level 14 (130 lines) the real spike; runs often fall apart
  between 130 and 150 lines.
- The 2019 '99' edition's 999-line mode rises gently for 50 levels, then fast.
  The 2018 'Effect' edition's Journey raises and lowers speed within a stage.
- Dr. Mario: speed Low, Med or Hi; virus level 0 to 20 sets 4 x level + 4
  viruses. Game Boy and NES "B-Type": clear 25 lines from a chosen height.

Sources: the genre's community wiki, its pages on Marathon and the 1989 NES edition; a gravity guide; Kotaku's review of the 2018 'Effect' edition; [MarioWiki](<https://www.mariowiki.com/Dr._Mario_(game)>); Wikipedia's page on the 1989 NES edition.

### C3. Modes

| Mode                                  | Shape                                                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marathon                              | 150 lines, 15 levels; endless option                                                                                                                            |
| Ultra                                 | 3-minute score attack                                                                                                                                           |
| Sprint                                | 40 lines against the clock                                                                                                                                      |
| 2018 'Effect' edition, Chill Marathon | No instant game over: topping out resets the board and score; goal 150 to 600 lines in steps of 30                                                              |
| 2018 'Effect' edition, Quick Play     | Pick stage, level and line goal (30 to 600); grade every 30 lines                                                                                               |
| 2018 'Effect' edition, Practice       | Early areas with no game over and low gravity                                                                                                                   |
| 2018 'Effect' edition, Focus modes    | 1-minute timer that each success extends                                                                                                                        |
| The classic game's mobile app         | Endless Marathon, a short Quick Play (a reviewer says 3 minutes), hundreds of designed levels with move limits, limited-time events; daily challenges (excerpt) |
| Earlier mobile app                    | "One Touch": shows each possible landing to tap (excerpt)                                                                                                       |

App reviewers: swipe works "most of the time"; on-screen buttons are small
and fixed in place; long unskippable ads are the top complaint (excerpts).

Sources: the genre's community wiki, its page on the 2018 'Effect' edition; [App Store listing](https://apps.apple.com/us/app/-/id1491074310); Pocket Gamer's review of the classic game's mobile app (excerpt).

### C4. Making it kinder without making it dull

| Technique    | Numbers                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Lock delay   | 500 ms after landing; up to 15 move or rotate resets; the count refreshes when the piece steps down a row                           |
| Hold         | One piece; no swap again until the next lock                                                                                        |
| Next queue   | Three in the guideline (excerpt); some games show up to six                                                                         |
| 7-bag        | At most 12 pieces between two I pieces; at most 4 S or Z in a row. Mean I drought 12 versus 44 for plain random (preprint, excerpt) |
| Ghost piece  | Fainter than the piece; cuts misdrops for beginners                                                                                 |
| Relaxed mode | Topping out resets the board instead of ending the game                                                                             |
| Slow setting | Longer entry delay                                                                                                                  |
| Rescue       | Zone as a "lifeline to newcomers"                                                                                                   |

Juul's principle fits: difficulty may rise, but failure should cost little.
No study was found on which of these casual players value most:
unverified.

Sources: the genre's community wiki, its pages on the rights holder's guideline, the random generator, the ghost piece and the 2018 'Effect' edition; [game interface (excerpt)](https://www.harddrop.com/wiki/Game_interface); Kotaku's review of that edition.

### C5. Score displays

- The 2018 'Effect' edition holds Zone points back and adds them when Zone ends, with
  +100 per row cleared in Zone. Quick Play grades every 30 lines.
- Dr. Mario carries score from stage to stage and shows a short
  "CONGRATULATIONS" scene at set levels and speeds. The 1989 NES edition changes
  piece colors at each level, so progress shows.
- Feedback tied to success motivates; uncertain success drives curiosity,
  the strongest predictor of free-choice play (CHI 2024). No source
  compares best score, medals and summaries for casual players: unverified.

Sources: the genre's community wiki, its page on the 2018 'Effect' edition; [MarioWiki](<https://www.mariowiki.com/Dr._Mario_(game)>); Wikipedia's page on the 1989 NES edition; [Kao and others 2024](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d).

## What this suggests for the design

1. Clear timing. Rows hold and pop for 300 ms on a single, plus 50 ms per
   extra row (450 ms for four): the Puyo Puyo crossover edition's scaling, but shorter.
   The rows above drop in 100 ms. Sparkles finish as an overlay that does
   not hold up the next piece.
2. Entry delay 100 ms after a plain lock, the guideline's figure. Buffer a
   move, rotation or hold pressed during any delay and apply it on the
   spawn frame.
3. Lock delay 500 ms with 15 resets in the standard mode, 800 ms in a
   relaxed mode. Hard drop locks at once.
4. Speed. Start at 1000 ms per row and level up every 10 lines on the
   guideline's curve. Cap the standard mode at level 9 (94 ms per row), well
   short of level 13, where steering fails. Cap relaxed at level 5
   (355 ms per row).
5. Show 3 next pieces on phones, 5 on wide screens. One hold. The 7-bag.
6. Ghost: a plain outline or 30% fill in the piece's color, with no eyes or
   fur, so it never reads as placed fuzzballs.
7. Signs of life. Each fuzzball blinks every 2 to 6 s at random: 80 ms
   close, 40 ms hold, 130 ms open. Eyes glance at the falling piece. A
   landing piece squashes to 85% height and 115% width over 60 ms,
   rebounds to 104%, and settles by 200 ms. Neighbors wobble only 2%.
8. Worry state. Within 4 rows of the top, blinks come every 1 to 2 s and
   take 150 ms, and eyes look up. Leave it only below 6 rows, so it never
   flickers.
9. Scale effects to the event. No visual effect on move or rotate; a lock
   gets the squash. Clears: 1 row, a flash and pops; 2, add particles; 3,
   add a 2 px downward kick for 120 ms; 4, a 4 px kick for 200 ms with
   ease-out and a 50 ms hit stop. No shake on ordinary locks.
10. Flash limits. At most 3 flashes a second, each under 20% of the screen,
    no saturated red. Under reduced motion, drop shake, squash and particle
    travel for brightness and opacity changes; keep blinks.
11. Pitch ladder. C major pentatonic from C5: 523, 587, 659, 784, 880,
    1047, 1175, 1319 Hz. Each consecutive piece that clears a row steps one
    note up; a lock with no clear resets it. A four-row clear plays C6, E6
    and G6 as a 250 ms arpeggio.
12. Frequent sounds stay small. Move tick: 25 ms of noise band-passed at
    2 to 3 kHz, 24 dB under the clear chime. Rotate: a 40 ms sine blip at
    700 to 900 Hz. Lock: the thud from B3. Give each 3 variants and ±30
    cents of random pitch; never repeat a variant twice running.
13. Phone mix. No fundamental below 250 Hz; energy between 300 Hz and
    5 kHz; tame 4 to 5 kHz. Aim for about -18 LUFS, peaks at -1 dBTP, and a
    5 to 10 LU range.
14. Sessions, music and scores. Ship no music, and make the game fully
    readable with the sound off. Danger is the worry state plus a soft
    static bed that rises 6 dB. Aim for 3 to 6 minute games (the mobile
    median is 5 to 6). Offer a 3-minute mode, a 150-line Marathon that can
    go on endless, and a relaxed mode where topping out clears the well
    with a soft poof. End each game with a card: score, best, lines, level,
    biggest clear, longest ladder and time, with a medal per 30 lines.
