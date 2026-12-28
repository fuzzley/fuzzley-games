# Genre rules and feel: what fixed shooters teach a wake-the-flock game

## Summary

- The landmarks of 1978 to 1981 share one frame: targets whose descent is the clock, a tight cap on player shots, enemy fire read from fixed tables, a timed bonus target, and difficulty that steps up for about eight rounds and then repeats.
- The complaints on record are the slow hunt for the last target, shots that blend into the scene, dead time when the player cannot fire, and losing control.
- Measured reactions run near 0.22 s for a simple response and 0.55 s for a choice, and a phone adds 0.04 to 0.14 s. Games that publish their numbers give warnings of 0.34 s to 1.8 s.
- A single losing condition and a theme where nothing dies both have hit precedents. I found no released shooter built on waking its targets.
- In a controlled study, medium feedback beat both none and extreme. Sound cannot carry anything the player needs.

A plain link is a page I opened. "(search result)" marks a page seen only through search snippets, so it is less sure.

## 1. How the landmark fixed shooters work

**Space Invaders (1978).** Fifty-five invaders march sideways and drop 8 pixels at each edge. The program moves one invader per update, so a full step takes 55 updates at the start and 1 at the end. The designer kept this side effect, and the march sound quickens with it ([shmups wiki](https://shmups.wiki/library/Space_Invaders), [Wikipedia](https://en.wikipedia.org/wiki/Space_Invaders)). The player has one shot in the air, and a miss costs about 62 frames, roughly a second. Enemy fire needs no AI: three shot types, one aimed at the player's column and two that walk a fixed list of columns, always from the lowest invader ([disassembly notes](https://computerarcheology.com/Arcade/SpaceInvaders/Code.html)). The reload delay falls in five steps with score, from 48 ticks to 7. Shots get 25% faster below nine invaders, and enemy fire stops for a moment after the player is hit. Round 1 starts highest, rounds 2 to 9 start 3 to 7 rows lower, and round 10 returns to round 2's height. A saucer crosses about every 25.6 s and stops once fewer than eight invaders remain. A landing ends the game at once, whatever lives remain. Critics credit the tension to the descent acting as the timer and to the quickening march.

**Galaxian (1979)** kept one shot but let enemies peel off and dive. A flagship with two escorts pays a bonus if all three are hit. Its designer aimed for a game anyone could play: two enemy types, a constant enemy count, and no sudden spikes ([Wikipedia](https://en.wikipedia.org/wiki/Galaxian)).

**Galaga (1981)** added the capture beam. A player can lose a ship to it on purpose, shoot the captor as it dives, and fight on with two ships and a wider body. Stage 3 and every fourth stage after are bonus stages on preset paths with no enemy fire ([Wikipedia](https://en.wikipedia.org/wiki/Galaga)). Player guides give two shots per ship (search result: [forum](https://racketboy.com/forum/viewtopic.php?p=99331); no primary source opened).

**Centipede (1981)** has one shot in the air that repeats while the button is held (search result, not opened). A flea drops through and reseeds mushrooms when the player's zone has few, and a spider pays 300, 600 or 900 by how close it is shot. Each new centipede is one segment shorter with a faster loose head, until all are heads and the cycle restarts ([Wikipedia](<https://en.wikipedia.org/wiki/Centipede_(video_game)>)).

**Later takes.** Space Invaders Extreme (2008) was praised for chain scoring by color and shape, pulsed to the music (search result: [review roundup](https://gamedeveloper.com/game-platforms/critical-reception-taito-s-i-space-invaders-extreme-i-)). Space Invaders Infinity Gene (2009) scored 91 on iOS with drag-to-move and automatic fire; critics faulted white shots among white enemies and short levels ([Wikipedia](https://en.wikipedia.org/wiki/Space_Invaders_Infinity_Gene)). The indie Titan Attacks! (74 on PS4) was called fun but thin ([Wikipedia](https://en.wikipedia.org/wiki/Titan_Attacks!)).

## 2. What players dislike

- **The last target.** Fans list the lone fast invader as the game's notorious flaw (search result: [TV Tropes](https://tvtropes.org/YMMV/SpaceInvaders)). Brick-breakers fix the same problem by ending the level at a threshold, such as the last 8 bricks, or by giving the player more control (search result: [Game Developer](https://gamedeveloper.com/design/shatter-solved-the-breakout-problem-please-don-t-keep-making-the-same-mistake-)).
- **Shots that are hard to see.** This was Infinity Gene's main complaint. Shooter guides say to draw enemy shots above everything, in high contrast, and unlike the player's (search result: [Game Developer](https://gamedeveloper.com/design/the-anatomy-of-a-shmup)).
- **Being unable to shoot.** A one-shot cap turns each miss into a second of waiting; Galaga and Centipede both loosened it. In Missile Command a player out of missiles can only watch the level end ([Wikipedia](https://en.wikipedia.org/wiki/Missile_Command)).
- **Loss of control.** A 2010 essay argues that stuns anger players more than dying does, because a death ends cleanly, and that slows and partial limits are tolerated far better ([Game Developer](https://www.gamedeveloper.com/design/an-issue-of-feelings-and-not-mechanical-balance-fears-stuns-and-armor-lock)). Galaga's capture is visible, avoidable and can be turned into a reward.
- **Unfair losses.** Canabalt's maker shrank hitboxes and kept at least 0.6 s of sight at top speed, against an assumed reflex of 0.3 s ([Game Developer](https://gamedeveloper.com/design/tuning-canabalt)).

## 3. Scripted threats, tells and fair speeds

Space Invaders shows that a list of columns plus one aimed shot reads as intent. A tell should stack animation, sound and a flash before any harm lands ([Game Developer](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing)).

- Simple reaction: mean 231 ms, or 213 ms after hardware correction, in 1,469 adults aged 18 to 65 (abstract via search: [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455)).
- Choice reaction (which of two buttons, by what appeared): about 550 ms, rising 2.8 ms per year of age ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4407573)).
- Phones: 35 to 140 ms from touch to display across 26 models (search result: [study](https://www.pubmed.gov/35953659/)).
- A Dark Souls 3 analysis: tell plus attack of at least 340 ms for a known move, longer for a new one ([Game Developer](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3)).
- osu!: a target is visible for 1,800 ms at the easiest setting, 1,200 ms mid-scale and 450 ms at the hardest (search result: [osu! wiki](https://osu.ppy.sh/wiki/en/Beatmap/Approach_rate)).

I found no published figure for a fair falling speed on a phone. Adding the parts (0.55 s to choose, about 0.1 s of device lag, then time to slide clear) points to about 1.5 s from first tell to contact for a casual player, and never under 1 s. That is my arithmetic, not a finding.

## 4. Pace

- The median mobile session was 4 to 5 minutes in 2019 and 5 to 6 in 2024; the top quarter of games reach 8 to 9 (search results: [2019 report](https://www.pocketgamer.biz/five-key-takeaways-gameanalytics-h1-2019-mobile-benchmark-report/), [2025 report](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)).
- A hyper-casual publisher asks for very short sessions, no stress and nothing that needs full concentration; one of its hits cannot be lost at all ([GameAnalytics](https://www.gameanalytics.com/blog/voodoo-guide-mobile-game-design-keep-things-simple)). A level length of 40 to 45 s credited to the same publisher was on a page I could not open.
- The first level should be nearly impossible to fail (search result: [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes)). I found no figure for when a first loss should come.
- Two experiments with about 10,000 and 70,000 players found that easier versions were played longer in almost every case, against the idea that moderate challenge holds players best ([CHI 2013 abstract](https://repository.tudelft.nl/record/uuid:c41dac0c-5700-4404-97f9-40fcf2844290)).
- Caps: Space Invaders repeats its start heights, Centipede cycles, Missile Command's multiplier stops at 6×, and Galaxian avoided spikes. The classics level off.

## 5. Shooters where nothing is destroyed

A critic's list of bloodless shooters runs from Missile Command (pure defense) to Pokémon Snap (photos; dismissed at launch as shallow, later a cult favorite) ([AV Club](https://www.avclub.com/a-bloodless-war-10-non-violent-shooters)). Splatoon's makers say they wanted teams to achieve something together instead of defeating enemies (search result: [Iwata Asks](https://iwataasks.nintendo.com/interviews/wiiu/splatoon/0/3/)). Waking or healing the targets turned up only in game-jam entries. I found no released example and no critic's view of one.

A single losing condition has strong precedents beyond the Space Invaders landing rule. Missile Command has no player lives, only six cities with at most three lost per level, and it was an instant hit ([Wikipedia](https://en.wikipedia.org/wiki/Missile_Command)). Puzzle Bobble ends when the bubbles cross the bottom line and was Japan's second-highest-earning arcade board of 1995; I could not confirm that it has no lives ([Wikipedia](https://en.wikipedia.org/wiki/Puzzle_Bobble)).

## 6. Feel

- A study of 3,018 players compared four versions of one game. No "juice" and extreme juice both cut play time, enjoyment and performance against medium and high (abstract via search: [paper](https://dblp.uni-trier.de/rec/journals/entcom/Kao20.html)).
- A survey of 200 sources says the job of juice (flashes, particles, squash, shake) is to signal how much an event matters ([arXiv](https://arxiv.org/abs/2011.09201)). So routine hits get little and rare events get more.
- Space Invaders freezes the formation for 16 frames on every hit. Modern guides suggest 2 to 4 frames for light hits (blog-level, search result).
- Platform guidance: avoid camera shake or let players turn it off (search result: [Xbox guideline 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)).
- For a sound heard hundreds of times, guides vary pitch by about 2 semitones either way (blog-level, search result). Peggle steps each hit up the scale of the music then playing, built from five samples ([PopCap audio team](https://www.audiogang.org/?p=3095)).
- Silent play: the estimates disagree. Analytics from 2013 found 73% of players at 10% volume or more (search result: [Destructoid](https://destructoid.com/73-of-mobile-gamers-play-with-the-volume-on)). In a 2022 survey of 2,400 people, over 91% said sound off ([page gone when I tried](https://blog.tapresearch.com/how-sound-preferences-impact-player-engagement)). A figure of about half, credited to a large casual studio, is unverified.

## 7. Movement as a resource

I found no fixed shooter where sideways movement charges the shot. The nearest cases:

- Kirby's Plasma ability charges as the player works the direction pad and fires bigger shots at higher charge (search result: [fan wiki](https://wikirby.com/wiki/Plasma)); reception not found.
- Downwell reloads on landing. Its designer found that plain limited ammo slowed the game (search result: [talk report](https://www.thumbsticks.com/gdc-2016-ojiro-fumoto-on-polishing-downwells-gun-boots/)).
- Doom (2016): its designers removed anything that made the player stop (search result: [GDC](https://gdcvault.com/play/1024940/Embracing-Push-Forward-Combat-in)).
- Crossy Road ends the run if the player lingers in one spot ([games.gg](https://games.gg/crossy-road/)). The aimed shot in Space Invaders is a softer rule against camping.
- Superhot, where time advances with movement, scored 82 (search result: [Metacritic](https://legacy.prod.metacritic.com/game/pc/superhot/critic-reviews)).

Rewarding movement is well received. Blocking the basic action is what slows a game.

## What this suggests for the design

Numbers marked * are my inference, not published values.

- **Shots:** drag to move with automatic fire, and cap sparks in the air at 2. A cap of 1 makes each miss a second of dead time.
- **Flock:** 40* to 55 sleepers that sink faster as they thin, with the top speed capped. When 3* or fewer remain, have them roll out and tumble down so no wave ends in a hunt.
- **Yawns:** read them from a fixed list of columns, at most 3 falling at once, with one aimed at the player's column so camping is unsafe. Draw them on the top layer, in a shape and color no spark shares.
- **Tell and speed:** a tell of at least 0.5 s* (inhale, glow, sound), then a fall of at least 1.5 s* on wave 1 and never under 1.0 s* at the cap.
- **Doze:** slow the player instead of freezing them, keep it under 1 s*, send no yawn during a doze or for 1 s* after, and never let dozes stack.
- **Bonus target:** one crossing about every 25 s. Pay more for a roller woken close to the rug, as the spider's 300, 600 and 900 do.
- **Waves:** make wave 1 nearly impossible to lose. Raise start height and yawn rate over 8 or 9 waves, then hold or cycle. Give a no-yawn bonus wave at wave 3 and every fourth after.
- **Length:** aim the median whole game at 3 to 5 minutes* so it fits one 4-to-6-minute session.
- **One losing condition:** keep it. Show the landing line, and let the music's tempo follow the flock's height.
- **Feedback:** medium, not maximal. Squash and a few particles on each wake, a pause of 2 to 4 frames at most, and shake only for a landing or a cleared wave, with a setting to turn it off.
- **Sound:** a short soft wake note varied by about 2 semitones, stepping up a scale in key on a streak. Every tell must also read with the sound off.
- **Static from movement:** let sliding build a stronger or wider spark, but never take away the basic spark for standing still.
