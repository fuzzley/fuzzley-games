# Fuzz Snooze: a design

The game is built, and has been live on the site since 2026-12-27. It was marked
"In development" until 12-28. It was built by
[`implementation-plan.md`](implementation-plan.md). Where the two disagree, the
plan is the newer, and its §2 says why at each point. Its "As built", at its
top, says where the build departed from the plan. This design was written before
the build, so below it speaks of the game as not yet built.

A fixed shooter for Fuzzley Games in which nothing is shot. A flock of sleeping
fuzzballs sinks toward your rug. You slide along the rug and send up sparks of
static, and each spark wakes the first sleepyhead it meets, which floats off
with a smile. Wake the whole flock and the next one comes. If a sleepyhead in
the flock reaches your rug, the game is over.

What makes it this site's game is that the targets are alive and stay alive.
They breathe, yawn, stir, rock and roll over. Your own fur is the meter: it
stands up as you slide, and a jolt spends it.

This is a design. Nothing here is built into the site, and nothing here is a
build plan. The owner chose the name Fuzz Snooze on 2026-12-20.

## What was asked, and where it is answered

| Asked                   | Answered                                                                                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Design a fixed shooter  | This file                                                                                                                                                                                |
| With the fuzzball theme | [The game in brief](#the-game-in-brief), [Look](#look) and [What the fuzzballs do](#what-the-fuzzballs-do)                                                                               |
| Don't look at any code  | [How this was made](#how-this-was-made)                                                                                                                                                  |
| Don't copy any assets   | Every picture is drawn from numbers by [art/fuzz.mjs](art/fuzz.mjs), and every sound is made from numbers by [sound/synth.mjs](sound/synth.mjs)                                          |
| Must be original        | [Things kept out](#things-kept-out-and-what-the-game-does-instead), and [research/law-and-names.md](research/law-and-names.md) on what a new game may and may not take from an old genre |

The request did not ask for research, a rules sketch, mocks, sounds or names.
They are here because the site's earlier designs had them, and because a game
of reflexes cannot be judged from prose alone.

## The game in brief

- **The screen** is a night sky 9 fuzzballs wide and 14 tall, with your rug
  along the bottom. Every length below is in widths: 1 width is 1 fuzzball.
- **You** are a pink fuzzball with 2 tufts. You slide left and right along the
  rug, and you never leave it.
- **A flock** is up to 7 columns by 5 rows of sleeping fuzzballs. It comes in
  whole from above, then sinks at a steady speed while it sways. There are 20
  flocks, each with a name and a shape.
- **A spark** climbs straight up from you. It wakes the first sleepyhead it
  meets. Only 1 spark is in the air at a time, so a miss costs you up to 1.4
  seconds and a near flock is quicker to work on than a far one.
- **A woken sleepyhead** is not destroyed. Its fur stands on end, its eyes go
  wide, and it floats up and away smiling. It scores 10 to 50: more the higher
  it was.
- **There are 5 kinds**, and each kind is one color and one outline. A
  Light sleeper wakes with 1 spark. A Yawner sends down yawns. A Deep sleeper
  takes 2 sparks. A Tumbler rolls out of the flock and lands on your rug. A
  Sinker pulls the flock down faster until you wake it.
- **Static** builds only while you slide: 12 seconds of sliding fills it. Your
  fur stands up as it builds. When it is full, **Jolt** spends it all. Static
  leaps to the first sleepyhead above you and runs on through every one of its
  kind touching it, and each of them scores double.
- **A yawn** drifts down. A spark pops it. If it reaches you, you are drowsy
  for 1.2 seconds: you slide at half speed, send no sparks and lose your
  static.
- **The last 3** of every flock rock and roll out one after another, so no
  wave ends in a hunt for one last target.
- **There are no lives.** The one way to lose is the flock landing.

The picture below is a moment of wave 9, drawn by the rules sketch itself.

![A phone screen in play: a flock of blue, purple, green and yellow sleepyheads, one waking, a spark climbing and a yawn and a tumbler on their way down to the pink fuzzball on the rug](mocks/screens/phone.webp)

## Things kept out, and what the game does instead

The genre is free to build on. One game's particular choices are not, and a
new theme alone is no shield: the law note has the cases. So this list is the
design's own, made from the hallmarks of the four landmark fixed shooters of
1978 to 1981.

| Kept out                                                                           | What this game does instead                                                                                                                                 |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A rigid block that steps sideways and drops a row at each wall                     | A flock sinks steadily and sways in one of 3 ways: together, as a ripple up its rows, or with rows going opposite ways. It never touches a wall             |
| Targets that speed up as fewer are left                                            | A flock's speed is set when it comes in and never rises as it thins. A Sinker is the only thing that hurries it, and waking the Sinker takes the hurry away |
| A march loop that quickens with the targets                                        | No music. A run of wakes climbs an 8-note ladder, which follows what you do, not how near the flock is                                                      |
| Shelters that erode                                                                | Nothing stands between you and the flock                                                                                                                    |
| A bonus craft crossing the top                                                     | No bonus target. The bonus is a tumbler woken in the air: 100                                                                                               |
| Each new wave starting lower                                                       | Every flock starts at the same height. Later flocks have less time to land                                                                                  |
| Divers that peel off, swoop in arcs, fire as they come and fly back to their place | A tumbler rocks, rolls out asleep, falls once and stays on your rug until you wake it. It fires nothing and never goes back                                 |
| A capture beam, and a captured craft that joins you as a twin                      | Nothing takes you, and there is only ever one of you                                                                                                        |
| A crawler winding down through a field of obstacles                                | No obstacles in the sky, and nothing splits                                                                                                                 |
| Lives, spare craft, and a player that is destroyed                                 | No lives. A yawn makes you drowsy for a moment. At the end you nod off                                                                                      |
| Explosions, and targets that are destroyed                                         | A wake: fur on end, wide eyes, a float upward and a few tufts of fluff                                                                                      |
| Pixel aliens, craft and outer space                                                | Fuzzballs, a rug and a night sky                                                                                                                            |
| Enemy shots                                                                        | Yawns. They are slow, they sway, they come from Yawners only, and a spark pops one                                                                          |

## The owner's choices

Seven choices were put to the owner, each with a recommendation. On
2026-12-20 the owner took all seven: "Go with recommendations." Each is below
with what the other way would do. The numbers are the sketch's: the wave the
middle game of 3 bots ended in. They were measured again on 2026-12-27, once
the sketch was made exact, and here and below each that moved is followed by
what it was. The reason given for each choice still holds.

1. **The name is Fuzz Snooze.** [Names](#names) has the others.
2. **1 spark in the air, not 2.** It is what makes aim and distance matter,
   and it keeps the screen quiet. The research note suggests 2, because a miss
   with 1 is dead time. With 2, the bots end at waves 20, 30 and 32 (were 21,
   29 and 32) in place of 17, 20 and 30, so 2 would also need faster flocks.
3. **A yawn takes all your static,** not half and not none. It is what makes
   a yawn worth dodging. The bots end within 1 wave of the design either way:
   at 18, 20 and 30 with half taken, and the same with none. What changes is
   jolts a game: 3.8 (was 3.7) for the New bot at all, 5.5 (was 5.3) at half,
   7.7 at none.
4. **Sleepyheads on your rug wake when the flock is done.** The other way is
   that they stay for the next wave. That costs the bots 3, 2 and 4 waves
   (were 1, 2 and 4), and it leaves a chore between waves.
5. **No lives.** With 3 lives the New bot's middle game ends on wave 7 after
   2.6 minutes, and with 5 on wave 10 (was 9).
6. **A game's length stays, to be decided after playing.** The bots' middle
   games last 6.4 (was 6.5) to 8.2 minutes. The research note suggests 3 to 5,
   to fit one sitting on a phone. One number sets it: each wave's flock has 94%
   of the time of the wave before.
7. **A Slow speed is in the first build,** with its own best. On Slow the
   bots end at waves 20, 26 and 31 (were 20, 28 and 31).

## Names

The owner chose **Fuzz Snooze**. The others are kept for the record.

All were searched on 2026-12-20 on the App Store, Google Play, Steam and
itch.io, and as an exact phrase on the web. No trademark register was
searched. [research/law-and-names.md](research/law-and-names.md) has what
turned up for each.

| Name                                          | For it                                                                                         | Against it                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Fuzz Snooze**                               | Says the theme in 2 words. Sits beside Fuzz Flux and Fuzz Dump. Nothing of that name was found | "A snooze" can mean a bore                                     |
| Rise and Fuzz                                 | The pun reads cleanly. Nothing found                                                           | Does not start with "Fuzz", so it sorts away from its siblings |
| Fuzz Nap                                      | Short. "Nap" is also the fuzzy pile of a fabric, which fits a rug. Nothing found               | Sounds like the fuzzballs' idea, not yours                     |
| Static Snooze                                 | Names the mechanic. Nothing found                                                              | No "Fuzz" in it                                                |
| Wakey Fuzz                                    | Friendly. Nothing exact                                                                        | Many games are called "Wakey Wakey"                            |
| Fuzz Yawn, Fuzz Doze, Fuzz Slumber, Fuzz Dawn | Nothing exact found                                                                            | Each says less than Fuzz Snooze                                |

Something near exists for Fuzz Jolt (a large indie-game site), Sleepy Fuzz, Nap
Zap, Fuzz Zap and Wake the Fuzz. Leave alone Fuzz Alarm, Fuzz Rouse, Fuzz Stir
and Fuzz Nod, for how they read. "Fuzz" is also slang for the police, which is
true of the site's other Fuzz games too.

## Decisions

Each is a choice the design makes, with the reason. Where the sketch measured
it, the numbers are the wave the middle game ended in for the New, Casual and
Steady bots, against 17, 20 and 30 for the design.

1. **Waking, not shooting.** It fits fuzzballs, which this site never
   destroys, and it sets the game apart from the genre's landmarks. No
   released fixed shooter built on waking its targets was found.
2. **One losing condition.** The flock landing is the clock and the only loss.
   It is one rule to learn, and it has precedent in the genre. Lives were
   tried: 7, 9 and 12 (were 7, 7 and 12) with 3 lives.
3. **1 spark in the air.** See the owner's choices.
4. **Time to land is set from the flock's size.** A flock lands after
   (sparks it needs + 6) × 1.9 seconds, times 0.94 for each wave before it, up
   to wave 28. A big flock and a small one then ask about the same of you.
   Before the "+ 6", sparse flocks were walls: the New bot ended at wave 12 in
   most games.
5. **A flock never speeds up as it thins.** It is a hallmark kept out, and it
   is the dislike players name most. Tried: 11, 16 and 18 with a flock twice
   as fast when 1 is left.
6. **The last 3 roll out.** The end of a wave becomes 3 falling targets worth
   100 each. Tried without it: 14, 19 and 30, with fewer drowsy spells, so the
   rule helps new players most and makes the end of a wave busier.
7. **A yawn slows you; it does not freeze you.** The research found that
   stuns anger players more than a loss does, and that slows are tolerated.
   Tried as a freeze: 16, 20 and 30 (were 18, 20 and 30). The bots hardly
   mind a freeze, so this choice rests on the research.
8. **Drowsy lasts 1.2 seconds, then you are wide awake for 1.5.** Nothing can
   make you drowsy while you are wide awake, and no tell starts while you are
   drowsy, so spells never stack. Tried at 0.8 and 1.8 seconds: no bot moved
   by more than 1 wave.
9. **Static builds only while you slide.** It rewards moving and never takes
   the spark away from a player who stands still. No fixed shooter was found
   that charges its shot this way.
10. **12 seconds of sliding fills static.** That is 3.1 to 4.8 jolts a game
    (was 3 to 4.5). Tried at 8 seconds: 5.9 to 8.6 jolts (was 5.7 to 8.5). At
    18: 1.2 to 2 (was 1.1 to 2.1).
11. **A jolt runs through touching sleepyheads of one kind.** It makes the
    shape of a flock matter, and it is why each flock is drawn so that its
    biggest group of one kind is 4 to 7. An early flock was one group of 17,
    and a jolt woke all of it.
12. **The jolt is for score.** With no jolt at all the bots end at 18, 20 and
    30 (were 17, 20 and 30), so it does not decide how far you get. It pays
    double for what it wakes, and it clears your rug. The bots score little by
    it: without it they scored 27,280, 32,300 and 65,820 (were 25,870, 33,300
    and 65,760). That is a risk as well as a decision: see
    [Risks](#risks-and-what-is-not-verified).
13. **A tumbler on the rug blocks you, and a push wakes it.** You wake it by
    doing the thing it stops you doing. A push takes 0.8 seconds. Tried at 0.4
    and 1.6: 17, 20, 30 and 14, 19, 29 (was 17, 20, 26).
14. **Each sleeping Sinker adds 25% to the flock's speed.** Tried at nothing:
    19, 24 and 30 (were 19, 24 and 31). At 50%: 14, 18 and 20.
15. **No pickups, and no upgrades.** Static is the one power, and you make it
    yourself.
16. **20 flocks, then 9 to 20 again.** After wave 20 the game goes round
    flocks 9 to 20, each faster than before until wave 28.
17. **"Wave" is the word for a stage.** The site's other shooter uses it.
    "Flock" is the word for what a wave brings.

## Design reference

### The screen

The sky is 9 widths across and 14 tall. The rug is its bottom width. On a
phone held upright 1 width is 40 pixels, so the sky is 360 by 560. On a small
phone it is 30 pixels, and on a wide screen 48.

Under the sky on a phone is a thumb strip 108 pixels tall, with the Jolt button
at its right. Your thumb works there, below the rug, and never covers a
fuzzball. Above the sky are Score, Wave and Best. On a wide screen they move
to a panel at the left, and the Jolt button and the keys to a panel at the
right.

![The wide layout: Score, Wave and Best at the left, the sky in the middle, the Jolt button and the keys at the right](mocks/screens/wide.webp)

### The kinds

| Kind          | Color and outline                   | What it does                                                                        | First wave |
| ------------- | ----------------------------------- | ----------------------------------------------------------------------------------- | ---------- |
| Light sleeper | Blue, round                         | Wakes with 1 spark                                                                  | 1          |
| Yawner        | Purple, with a fringe hanging below | Sends down yawns. Wakes with 1 spark                                                | 2          |
| Deep sleeper  | Yellow, with a top-knot             | Wakes with 2 sparks, and scores double. It stirs at the first: one eye opens        | 3          |
| Tumbler       | Red, spiky                          | Rocks for 0.8 seconds, rolls out and falls toward where you were. Lands on your rug | 4          |
| Sinker        | Green, curly, drawn a little low    | Each one asleep makes the flock sink 25% faster                                     | 6          |

"Kind" is the site's word for a color and an outline together. No two kinds
share an outline, so they can be told apart with no color at all. "Sleepyhead"
is the word for any of them, so the plain blue kind has a name of its own: a
Light sleeper, beside the Deep sleeper.

![The 5 kinds and you, each asleep, stirring, woken and floating off](art/kinds-midnight.webp)

### Sliding and sparks

- You slide at 6 widths a second, so the rug takes 1.3 seconds end to end.
  There is no build-up to full speed and no slide after you let go.
- A spark climbs at 10 widths a second. A new flock is 8 widths above you, so
  a spark takes 0.8 seconds to reach it, and under 0.2 when the flock is low.
- Only 1 spark is in the air. The next leaves when it has woken something,
  popped a yawn or left the sky, and never sooner than 0.3 seconds after the
  last.
- A spark reaches a sleepyhead it comes within 0.46 widths of, and pops a
  yawn within 0.4. It meets yawns first, then tumblers in the air, then the
  flock.
- Sparks fly while you hold Space or keep a finger on the screen. With
  **Always spark** on, they fly on their own.

![A spark wakes a sleepyhead, in 4 pictures](mocks/storyboards/a-spark.webp)

### Static and the jolt

- Static builds only while you slide, and only while you are not drowsy. 12
  seconds of sliding fills it. It does not drain.
- Your fur is the meter. It lies flat with none and stands straight out when
  full. The Jolt button fills from the bottom as well, and says "Jolt ready"
  under the sky.
- **Jolt** works only when static is full, and spends all of it.
- Static leaps to the lowest sleepyhead within 0.6 widths of straight above
  you, and of 2 level with each other to the one nearer to straight above. It
  runs on through every sleepyhead of that kind that touches it: middles within
  1.2 widths, as they are drawn at that moment. It takes 70 milliseconds a step,
  and each wakes for double. A Deep sleeper wakes at once.
- A jolt reaches a flock that is still coming in. A sleepyhead that static is on
  its way to keeps its place in the flock, and sinks and sways with it. It does
  not yawn or roll out, and a spark that meets it is spent.
- Static also runs along the whole rug, and wakes every sleepyhead on it for
  10 each. It pops every yawn within 0.6 widths of straight above you, however
  high, and wakes every tumbler in the air there for 200.
- A jolt with nothing above you still spends your static. The rug is still
  cleared.

![Sliding builds static, and a jolt spends it, in 5 pictures](mocks/storyboards/static-and-a-jolt.webp)

### Yawns and being drowsy

- A Yawner squeezes its eyes shut and stretches tall for 0.45 seconds, then
  lets a yawn go. That is its tell, and a tell is a promise: it always ends in
  a yawn, unless you wake the Yawner first.
- A Yawner starts its tell only when its yawn may go. When the yawns in the
  air and the tells already begun are as many as the sky may hold, or you are
  drowsy, it waits for its next turn and shows nothing.
- On wave 2 each Yawner yawns every 4 to 8 seconds. The gap shortens by 4% a
  wave, down to every 2.2 to 4.4 seconds from wave 17.
- At most 2 yawns are in the air on waves 1 to 3, 3 on waves 4 to 7 and 4 from
  wave 8.
- A yawn drifts down at 2.1 widths a second on wave 2, up to 2.75 from wave 15. It sways 0.35 widths to each side. It is a pale ring with 3 short marks
  above it, and no letters.
- A spark pops a yawn. A yawn that reaches the rug away from you is gone.
- A yawn within 0.62 widths of you makes you **drowsy** for 1.2 seconds. You
  slide at half speed, send no sparks, and your static is gone.
- Then you are **wide awake** for 1.5 seconds, and nothing can make you
  drowsy. No tell starts while you are drowsy.

![A yawn makes you drowsy, in pictures](mocks/storyboards/a-yawn.webp)

### Tumblers and the rug

- On wave 4 a Tumbler starts to rock every 6 seconds, and the first after 3.6.
  The gap shortens by 4% a wave, down to 3.3 seconds from wave 19.
- It rocks for 0.8 seconds. Then it rolls out and falls toward where you were
  at the moment it let go, swinging 1.1 widths to one side on the way. It
  falls at 3.2 widths a second on wave 4, up to 4.2 from wave 20.
- A spark wakes it in the air for 100.
- If it lands within 0.82 widths of you, you are drowsy, as with a yawn.
- It sleeps where it landed, or in the nearest free place. You cannot slide
  past it. Push against it for 0.8 seconds and it wakes for 10. A jolt wakes
  everything on the rug.
- When the flock is all awake, everything left on the rug wakes too, for
  nothing.

![A tumbler rolls out and lands in your way, in 5 pictures](mocks/storyboards/a-tumbler.webp)

### The last 3

When 3 or fewer of a flock are left, they rock and roll out one after another,
0.45 seconds apart, whatever their kind. Each falls as a Tumbler does and
scores 100 if you wake it in the air. The wave is cleared when the flock is
gone and nothing is left in the air.

![The last 3 of a flock roll out](mocks/storyboards/the-last-3.webp)

### Sinking and the 3 ways to sway

- A flock comes in from above at 4 widths a second, and stops with its bottom
  row 9 widths up. It lands when its lowest sleepyhead is 1.45 widths up, just
  over the rug.
- With no Sinker, flock 1 lands in 38 seconds, flock 10 in 22 and flock 19 in 16. [sketch/results.md](sketch/results.md) has every flock.
- **Together:** the whole flock sways as one. **Ripple:** each row is an
  eighth of a sway behind the row under it. **Counter:** each row sways
  against the one under it. A sway is 0.5 to 0.8 widths to each side and takes
  3.8 to 5 seconds.

![The 3 ways a flock sways](mocks/storyboards/three-ways-to-sway.webp)

### Score

| What                                                      | Score                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------- |
| A sleepyhead woken by a spark                             | 10 to 50. 50 in the top band, and 10 less for each 1.7 widths lower |
| A Deep sleeper                                            | Double                                                              |
| Anything woken by a jolt                                  | Double again                                                        |
| A tumbler woken in the air                                | 100, or 200 by a jolt                                               |
| A sleepyhead woken on the rug, by a push or a jolt        | 10                                                                  |
| A sleepyhead that wakes on the rug when the flock is done | 0                                                                   |
| A wave cleared                                            | 100 for each wave so far: 100, 200, 300                             |

Waking a flock early, while it is high, is what scores. The middle games of
the 3 bots scored 26,040, 33,990 and 66,960 (were 26,280, 33,630 and 66,560).

### The waves

There are 20 flocks in [levels/flocks.mjs](levels/flocks.mjs), each a few rows
of letters. The kinds come in at waves 1, 2, 3, 4 and 6. After wave 20 the
game goes round flocks 9 to 20. Each flock's biggest group of one kind is 4 to
7 sleepyheads, which the file checks.

![The 20 flocks, each with its name and its sway](levels/flocks.webp)

### The end of a game

When a sleepyhead in the flock reaches the rug, everything stops. The flock
settles on the rug, you nod off too, and a 4-note lullaby plays. After 1.2
seconds a card shows the score and the wave. Nobody is hurt: the night simply
won.

![The flock lands](mocks/storyboards/the-flock-lands.webp)

### Controls

| You   | Keys       | Touch          |
| ----- | ---------- | -------------- |
| Slide | ← → or A D | Drag           |
| Spark | Hold Space | Touch and hold |
| Jolt  | X or ↑     | Jolt           |
| Pause | P or Esc   | Pause          |

- **Drag** works from anywhere on the sky or the thumb strip. It moves you as
  far as your finger moves, not to where your finger is, so your thumb can stay
  low. **Drag speed** sets how far: Slow is half your finger's travel, Normal
  is all of it and Fast is 1.5 times it.
- **Buttons** is the second way to slide by touch: a left and a right button
  fill the thumb strip. **Tap** is the third: you slide to where you tap. One
  of them is needed, since a game may not ask for a drag alone.
- No tilt control. The research found it tires and misfires.
- A mouse drags as a finger does.
- Keys are read by where they sit on the keyboard, so A and D work on any
  layout. Single letters act only while the sky has the focus.
- Nothing moves until your first key or touch. The game pauses when the page
  is hidden or loses the focus. After Resume, nothing moves until your next
  key or touch.

![Touch buttons in place of the drag strip](mocks/screens/touch-buttons.webp)

### Feel in numbers

| What                                              | Number                                                                                                                      |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| The rules' step                                   | 1/60 of a second. Every length of time is counted in whole steps, to the nearest                                            |
| Your slide                                        | 6 widths a second, at once                                                                                                  |
| A spark                                           | 10 widths a second. At least 0.3 seconds between 2                                                                          |
| A wake                                            | Fur on end and eyes wide for 0.26 seconds, growing to 1.12 of its size, then a float upward that gathers speed              |
| Fluff at a wake                                   | 4 tufts that fly 0.9 widths and fade in 0.5 seconds. 1 with Less motion                                                     |
| A ring at a wake, a stir or a landing             | Grows for 0.3 seconds                                                                                                       |
| A Yawner's tell                                   | 0.45 seconds, and 0.6 on Slow                                                                                               |
| A Tumbler's tell                                  | 0.8 seconds, and 1.07 on Slow, rocking 16 degrees each way about 3 times a second                                           |
| Tell to reaching you, at the least, for a tumbler | From 3 widths up, from wave 20: 0.8 seconds of rocking and 0.6 of falling                                                   |
| A yawn's fall                                     | About 4 seconds from a new flock on wave 2                                                                                  |
| Tell to reaching you, at the least, for a yawn    | A Yawner 3 widths up, from wave 15: 0.45 seconds of tell and 0.55 of falling                                                |
| Drowsy, then wide awake                           | 1.2 seconds, then 1.5                                                                                                       |
| A jolt                                            | 70 milliseconds a step. The bolt shows for 0.16 seconds. One shake of 0.12 widths that dies away, and none with Less motion |
| Between waves                                     | 1.6 seconds, then 1.4 for the flock to come in                                                                              |

Nothing flashes more than once. A jolt is one bolt and one shake.

### Look

- Flat color. No outlines, no gradients, no glow.
- A fuzzball is a body in its kind's outline, and 2 dark oval eyes with a
  glint each. It has no mouth. A smile is drawn with the eyes.
- 2 palettes, Midnight blue and Classic felt. [art/sight.md](art/sight.md) has
  how far apart the colors stay for 4 kinds of color blindness, and the
  contrast of every pair that matters. Every one meets what WCAG asks.
- The sky has a few still specks. The rug has 2 bands, a zigzag and a fringe.
- A spark is a short yellow zigzag. A yawn is a pale ring. Nothing else in the
  game is shaped like either.

![The same moment in Classic felt](mocks/screens/phone-light.webp)

### What the fuzzballs do

Eyes follow the game and never the pointer.

- **Asleep:** eyes shut as 2 low arcs. Each breathes on its own beat, 2% wider
  and narrower.
- **A Yawner about to yawn:** eyes squeezed tight, body 10% taller.
- **A Deep sleeper after 1 spark:** one eye open, fur a little raised.
- **A Tumbler about to roll:** it rocks.
- **Woken:** fur straight out, eyes wide, then eyes curved in a smile as it
  floats up, swaying a little, fading out at the top of the sky.
- **You:** eyes look up, and toward the way you slide. You lean into a slide
  by up to 10 degrees. Your fur rises with your static. Drowsy, one eye shuts,
  your fur drops and you sag 10%. Wide awake, your eyes go wide. Pushing,
  you lean into the sleepyhead, and its fur rises as it nears waking.
- **On the rug:** a sleepyhead sags a little and leans away as you push.
- **At the end:** you sleep.

### Sound

29 short sounds, all made from numbers by [sound/synth.mjs](sound/synth.mjs)
from the recipes in [sound/sounds.mjs](sound/sounds.mjs).
[sound/measures.md](sound/measures.md) has the length and loudness of each,
and the 7 checks they pass.

- **A spark** is the quietest sound, since it plays all the time: 65
  milliseconds, 7 decibels under a wake.
- **A wake** is a soft rising chirp. A wake within 1.5 seconds of the last
  plays the next of 8 notes, so a run of wakes climbs, and a jolt's chain
  plays up the ladder by itself.
- **The jolt** is the loudest sound, and a rare one.
- **Tells have their own sounds:** a yawn is a falling sigh, a Tumbler's
  rocking is 3 knocks, and its roll is a falling whistle.
- **The end** is a slow falling lullaby of 4 notes.
- **No music.** There is nothing that quickens as the flock comes down. One
  sound, 2 low pulses, plays once a wave when the flock comes within 2 widths
  of landing.
- Every sound has a picture that says the same thing, so the game plays the
  same with sound off.

![The 29 sounds, each as its shape](sound/sheet.webp)

### Cards, the bar and the words

Every word a player reads is in [words.mjs](words.mjs), which the mocks and
the page to play take them from. The page's note about itself and its switch
between the 2 palettes are the page's own.

- **The bar:** the name, Pause and Menu. Menu holds Settings, How to play and
  New game.
- **Readouts:** Score, Wave, Best.
- **Before the first move:** "Press ← or → to start." or "Drag to start."
- **Under the sky:** "Wave 4: Rolling over" as a flock comes in, "Jolt ready",
  "Wave 4 cleared!"
- **Paused:** "Paused", with Resume and New game.
- **The end:** "Game over", "A sleepyhead landed on wave 12.", "Score 16,200",
  with Try again. With a new best the headline is "New best!"
- **Asking first:** "Start a new game?" "You'll lose the game in progress."
  New game, Cancel.
- **The card on the site:** "Wake the sleepyheads before they land on your
  rug."
- **For a search engine:** "A gentle arcade game with fuzzballs, free in your
  browser. Wake the sleeping flock with sparks of static before it lands on
  your rug."

How to play is 53 words, the controls table, the 5 kinds, 3 short sections
(Static, Yawns and The last 3) and Score, whose 6 numbers are set out as a
table.

![How to play](mocks/screens/how-to-play.webp)

"Sleepyhead" is already a word in Fuzz Flux, and "spark" and "static" in
other games here. Each game keeps its own words, so that is allowed, and a
build adds this game's to the word list: sleepyhead, flock, rug, spark,
static, jolt, yawn, drowsy, Light sleeper, Yawner, Deep sleeper, Tumbler,
Sinker.

### Settings

| Setting        | Choices            | The line under it                                                                                      |
| -------------- | ------------------ | ------------------------------------------------------------------------------------------------------ |
| Play sounds    | On, Off            | None                                                                                                   |
| Speed          | Normal, Slow       | On Slow, the sleepyheads move at 3/4 speed. Changing this starts a new game.                           |
| Touch controls | Drag, Buttons, Tap | Buttons shows a left and a right button. Tap slides you to where you tap.                              |
| Always spark   | Off, On            | Sparks fly on their own.                                                                               |
| Drag speed     | Normal, Slow, Fast | Slow moves you half as far as your finger. Fast moves you 1.5 times as far.                            |
| Less motion    | Off, On            | The sky doesn't shake and you don't lean. A woken sleepyhead floats straight up and leaves less fluff. |

On Slow, the sleepyheads take 4/3 as long over what they do: sinking, a sway,
a tell, the wait before a yawn or a roll, and the fall of a yawn or a Tumbler.
You, your sparks and your static are as on Normal, and Slow keeps its own
best. Changing Speed while a game is in play asks first, with the "Start a new
game?" card, since the flocks of a game all move at one speed.

Less motion starts on where the device asks for reduced motion. With it on, a
jolt does not shake the sky, a wake leaves 1 tuft, nothing sways as it floats
and you do not lean.

![Settings](mocks/screens/settings.webp)

### Accessibility

- The sky is one board with the role `application`, since it moves by itself.
  Its label names the keys.
- A screen reader hears states, not the action: the wave and how many
  sleepyheads it has, "Jolt ready.", "Drowsy. Static lost.", "The flock is
  low.", a wave cleared, the pause and the end. `SPOKEN` in
  [words.mjs](words.mjs) has each line. The game cannot be played by ear
  alone, and the design does not claim it can.
- Everything can be done with keys, and nothing needs 2 keys at once but
  sliding while you spark. Always spark removes that.
- Nothing needs a drag: Buttons and Tap are there.
- Touch targets are 44 pixels or more. The Jolt button is 108 tall.
- Kinds differ by outline, and tells by movement and sound, never by color
  alone.
- The game pauses when it loses the focus, and waits for you after Resume.
- Slow speed gives more time, and no rule has a time limit of its own.
- It plays upright or on its side, and does not lock either.

### Fuzzley flavor

- Nobody is destroyed. A woken sleepyhead is the happiest thing on the screen.
- Fluff, not debris: a wake leaves tufts.
- No praise words. A record says "New best!" and stops.
- The flocks have names a person would give them: Two pillows, Bunk beds,
  Hammock, Snore choir, The whole dorm.
- An aside for How to play, if the owner wants one: "Sleepyheads are not
  cross about being woken. They were going to float off anyway."

## The sketch, and what it measured

[sketch/engine.mjs](sketch/engine.mjs) is the rules as plain functions, with
fixed steps and its own dice, so a game with one seed always plays the same. It
keeps to the arithmetic of [sketch/exact.mjs](sketch/exact.mjs), which comes out
the same in every browser, bit for bit.
[sketch/bots.mjs](sketch/bots.mjs) is 3 players made of dice: New, Casual and
Steady. They differ in how often they look, how well they line up, how far
ahead they notice a yawn and when they jolt.
[sketch/report.mjs](sketch/report.mjs) plays 300 games each of the design and
120 of each of 21 other rules, and writes [sketch/results.md](sketch/results.md).
It shares the games out by [sketch/crew.mjs](sketch/crew.mjs) to processes that
each run [sketch/hand.mjs](sketch/hand.mjs).
[sketch/golden.mjs](sketch/golden.mjs) records games for a build of the rules to
be held to: a whole one for each bot at each speed, played with the keys alone,
and what each bot came to in 20 more at each speed, sliding to a place as a
finger does.

| Bot    | Wave the middle game ended in | 1 game in 10 ended by | Minutes      | Score              | Drowsy spells  | Jolts        | Woken a jolt | Sparks that met a sleepyhead |
| ------ | ----------------------------- | --------------------- | ------------ | ------------------ | -------------- | ------------ | ------------ | ---------------------------- |
| New    | 17                            | 12                    | 6.4, was 6.5 | 26,040, was 26,280 | 9.0, was 9.4   | 3.8, was 3.7 | 2.1, was 2.0 | 61%                          |
| Casual | 20                            | 18                    | 6.6, was 6.5 | 33,990, was 33,630 | 11.7, was 11.4 | 3.1, was 3.0 | 3.4          | 81%                          |
| Steady | 30                            | 20                    | 8.2          | 66,960, was 66,560 | 12.3           | 4.8, was 4.5 | 3.8, was 3.7 | 94%                          |

The last column is the share of the sparks a bot sent that reached a
sleepyhead, in the flock or in the air.

What the numbers say:

- **Nobody loses early.** Of the New bot's 300 games, 2 ended before wave 8.
- **Games are about the same length for everyone, and the score tells players
  apart.** The Steady bot plays 1.8 (was 1.7) minutes longer than the New bot
  and scores 2.6 (was 2.5) times as much.
- **Some flocks are walls.** 39% (was 41%) of the New bot's games end on wave
  18, Bookends, and 67% (was 60%) of the Steady bot's on wave 30, which is
  Bookends again. Its 2 Sinkers sit at the top of columns of 5.
- **The jolt does not decide how far a bot gets.** See decision 12.
- **Yawns and tumblers do not decide it either.** With neither, the bots end at
  14, 20 and 28. The New bot does worse, since a Tumbler that rolls out is one
  fewer to spark, and the last 3 no longer roll out. What yawns and tumblers
  cost is static and room to move.

The bots are not people. They show how one rule compares with another, not how
long a person will last.

## The mocks

Every sky in every picture is a game of the sketch, drawn by
[mocks/view.mjs](mocks/view.mjs). A picture cannot show what the rules do not
do. [mocks/make-mocks.mjs](mocks/make-mocks.mjs) writes them.

| Screens, in [mocks/screens/](mocks/screens/)                   | Shows                                   |
| -------------------------------------------------------------- | --------------------------------------- |
| `phone.webp`, `phone-light.webp`                               | A phone at 390 by 844 in each palette   |
| `small-phone.webp`                                             | A phone at 360 by 640                   |
| `wide.webp`, `wide-light.webp`                                 | A screen at 1280 by 800 in each palette |
| `touch-buttons.webp`                                           | The Buttons way to slide                |
| `start.webp`, `paused.webp`, `game-over.webp`, `new-best.webp` | The cards                               |
| `jolt-ready.webp`                                              | Static full                             |
| `how-to-play.webp`, `settings.webp`                            | The help and the settings               |

| Storyboards, in [mocks/storyboards/](mocks/storyboards/) | Shows                                           |
| -------------------------------------------------------- | ----------------------------------------------- |
| `a-spark.webp`                                           | A spark waking a sleepyhead                     |
| `static-and-a-jolt.webp`                                 | Static building, and a jolt through 7           |
| `a-yawn.webp`                                            | A yawn, drowsy, then wide awake                 |
| `a-tumbler.webp`                                         | A tumbler from its tell to its waking by a push |
| `a-deep-sleeper.webp`                                    | 2 sparks for a Deep sleeper                     |
| `the-last-3.webp`                                        | The last 3 rolling out                          |
| `the-flock-lands.webp`                                   | The end of a game                               |
| `three-ways-to-sway.webp`                                | Together, ripple and counter                    |

**[mocks/play.html](mocks/play.html) is the sketch as a page to play.** It is
one file with no server and no network behind it:
[mocks/make-play.mjs](mocks/make-play.mjs) puts the rules, the drawing, the
sounds and the words into it. It has keys, drag, the Jolt button, pause,
sound, Slow, Always spark, Less motion and both palettes. It leaves out the
Buttons and Tap ways to slide, Drag speed and the wide layout, and it starts
a new game at once when Speed changes, where the game would ask. It is the only
way to feel the game before a build, and nobody has played it yet but a
script.

## The assets

| What                                                                                   | Where                                                        | Made by                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| The fuzzballs, the spark, the yawn, the bolt and the tuft, as shapes                   | [art/fuzz.mjs](art/fuzz.mjs)                                 | Written by hand, as numbers              |
| Each kind asleep and woken, you, the spark and the yawn, in each palette: 28 SVG files | [art/svg/](art/svg/)                                         | `node art/make-art.mjs`                  |
| A sheet of the kinds in each palette                                                   | `art/kinds-midnight.webp`, `art/kinds-felt.webp`             | The same                                 |
| How the colors read to color-blind eyes, and the contrast table                        | `art/sight.webp`, [art/sight.md](art/sight.md)               | The same                                 |
| The 20 flocks                                                                          | [levels/flocks.mjs](levels/flocks.mjs), `levels/flocks.webp` | By hand, and `node mocks/make-mocks.mjs` |
| The 29 sounds as one sprite, and where each is in it                                   | `sound/sprite.m4a`, [sound/sprite.json](sound/sprite.json)   | `node sound/make-sounds.mjs`             |
| What each sound measures, and a sheet of their shapes                                  | [sound/measures.md](sound/measures.md), `sound/sheet.webp`   | The same                                 |
| Every word a player reads or hears                                                     | [words.mjs](words.mjs)                                       | By hand                                  |

A build would draw the fuzzballs its own way from these shapes, and would
likely take the sounds as they are.

## Risks, and what is not verified

- **Nobody has played it.** Every number about difficulty comes from bots.
  The page to play exists so that a person can.
- **The jolt may feel weak.** It pays double, and it clears the rug, but the
  bots get no further with it and score little more. If it should save you as
  well, the plain fix is for a jolt to lift the flock a little. That is not
  designed here.
- **A jolt that finds nothing still spends 12 seconds of sliding.** That may
  sting. The other way is to keep the static when nothing is above you and
  the rug is empty. It was not tried.
- **Bookends is a wall**, for the reason given above. A build should look at
  it first.
- **A game may be too long for a phone.** See the owner's choice 6.
- **1 spark in the air may feel slow** to someone who expects a stream. See
  the owner's choice 2.
- **Nobody has heard the sounds.** They are measured, not listened to.
- **Touch is not tried on a phone.** The page's drag was tried by a script in
  a desktop browser at a phone's size.
- **The colors are computed, not seen** by anyone color-blind.
- **The names were not searched in a trademark register.**
- **The law note is a reading of public sources, not legal advice.** The
  court opinions themselves would not open, so the cases rest on summaries.
- **The Tumbler is the nearest thing here to another game's hallmark**: one of
  the formation leaving it and coming down at the player. The idea is the
  genre's. What is kept out is the way one game did it: the swoop, the fire,
  the return.

## Not in this design

- A build plan, a framework or a file layout. The site's default for a game
  drawn on a canvas is Phaser, and nothing here needs anything else.
- Music.
- A bonus wave with no yawns, which the research note suggests.
- Stars, medals or a table of scores. Best is one number for each speed.
- A daily flock, or flocks made by dice.
- A level editor.

## What other games teach

The 3 notes in [research/](research/) have the sources. In short:

- **The law:** courts have treated the fixed shooter as a free idea since 1982. What belongs to a maker is one game's characters, the particular way
  its formation moves, its sounds, its name and its many small choices taken
  together. A new theme on the same choices is not safe.
- **One shot in the air** is the rule of 1978, and its cost is dead time
  after a miss. Two later landmarks loosened it.
- **The slow hunt for the last target** is the dislike players name most.
- **Stuns anger players more than a loss does.** Slows are tolerated.
- **Tells:** a simple reaction takes about 0.23 seconds and a choice about
  0.55. A phone adds up to 0.14.
- **The classics level off** after about 8 rounds. Easier versions of a game
  are played longer.
- **Feedback** works best in the middle: some, not the most. Shake should be
  rare and have a switch.
- **A sound heard hundreds of times** should vary, and one well-loved game
  steps each hit up a scale.
- **Touch:** dragging from anywhere, moving as far as the finger moves, was
  the most accurate control in the one study found. The thumb should not
  cover the player.
- **Access:** a drag needs another way, flashes stay under 3 a second, a game
  that moves by itself must pause, and a hazard differs by shape and sound.

Where the design does not follow the notes: it has 1 spark, not 2. Its flock
does not speed up as it thins. Its yawns are not aimed down fixed columns. It
has no bonus target and no bonus wave. Its game is longer than 3 to 5 minutes.
The first two are deliberate. The rest are open.

## How this was made

- **No code was read for this design** as it was first made. Not the site's, not
  another game's, and not the scripts in other designs' folders. What was read:
  the repository's rules for agents, its skills for player text and
  accessibility, the prose of two earlier designs, and 3 of their finished
  pictures, for the house's look and words. The colors of the 2 palettes were
  sampled from those pictures. The folder names under `frontend/` were listed,
  and not opened.
- **One thing came before the rule.** The request before this one asked for
  game ideas. To answer it, the site's list of games, `games.json`, was read,
  and 2 files beside it were searched for game names. Nothing from them is
  used here.
- **No asset was copied.** Every fuzzball is a few lines of numbers in
  [art/fuzz.mjs](art/fuzz.mjs). Every sound is a recipe of tones and hiss.
- **The research** was done from public web pages by 3 helpers, each of which
  wrote one note. They were told to keep the site's name and its owner's out
  of every search, and reported that they did.
- **The sketch was made exact on 2026-12-27,** so that a build can hold the game
  to it. Its times are counted in whole steps, and its steps and dice are
  reckoned as the site's own library reckons them. That library's code was read
  for it. Six faults in it were mended on the way: static could reach an empty
  place, a jolt passed through a flock still coming in, the first Tumbler on
  Slow rocked too soon, a jolt between 2 level sleepyheads took the first in its
  list, points did not follow a change to where a flock lands, and the first
  flock came unannounced. Its games were then played again.
- **Checks run:** `faults()` in the flocks file returns nothing. The sounds'
  7 checks hold. Every contrast pair meets what is asked. The page to play
  was opened in headless Chrome at 390 by 844 and driven by a script: keys,
  drag, a jolt, pause and resume, and a game to its end, with no error in the
  console. The folder passes `prettier --check`.

To make everything again, from this folder:

```sh
node art/make-art.mjs        # the sheets, sight.md and the SVG files
node sketch/report.mjs       # about a minute in 12 processes: results.md and results.json
node sound/make-sounds.mjs   # needs ffmpeg: the sprite, measures.md, the sheet
node mocks/make-mocks.mjs    # the screens, the storyboards, the flocks sheet
node mocks/make-play.mjs     # play.html
```

`node sketch/golden.mjs <folder>` records the games into a folder you name. They
are not kept here.

The scripts take `sharp` and `prettier` from `frontend/node_modules`, so the
repository's packages have to be installed.
