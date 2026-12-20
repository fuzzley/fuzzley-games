# What the sketch measured

Written by `node sketch/report.mjs`, which took 325 seconds. Each bot played 300 games of the design and 120 of each rule tried, up to 40 minutes a game. The bots are in [bots.mjs](bots.mjs) and the rules in [engine.mjs](engine.mjs).

The bots are not people. They show how one rule compares with another, not how long a person will last.

## The design

"Wave" is the wave a game ended in: the middle game, then 1 game in 10 at each end. "Lowest" is how near the rug a flock came before it was all awake, on average, in widths. A flock starts 7.5 widths up.

| Player | Wave | 1 in 10 below | 1 in 10 above | Minutes | Score  | Drowsy | Jolts | Woken a jolt | Tumblers landed | Pushed awake | Sparks that met a sleepyhead | Lowest |
| ------ | ---- | ------------- | ------------- | ------- | ------ | ------ | ----- | ------------ | --------------- | ------------ | ---------------------------- | ------ |
| New    | 17   | 12            | 18            | 6.5     | 26,280 | 9.4    | 3.7   | 2            | 33.7            | 3.7          | 61%                          | 3.8    |
| Casual | 20   | 18            | 24            | 6.5     | 33,630 | 11.4   | 3     | 3.4          | 45.8            | 4.8          | 81%                          | 4.3    |
| Steady | 30   | 20            | 30            | 8.2     | 66,560 | 12.3   | 4.5   | 3.7          | 50.5            | 7            | 94%                          | 4.5    |

## Each flock

"Lands in" is how long the flock takes to reach the rug at its own wave if no sleepyhead is woken and no sinker pulls. The last 3 columns are how long each bot took to wake it with the sinking turned off, so they are slower than in a game, where a nearer flock is quicker to reach.

| Wave | Flock                | Sleepyheads | Sparks | Lands in, s | New, s | Casual, s | Steady, s |
| ---- | -------------------- | ----------- | ------ | ----------- | ------ | --------- | --------- |
| 1    | Two pillows          | 14          | 14     | 38          | 24     | 20        | 14        |
| 2    | First yawn           | 12          | 12     | 32          | 22     | 16        | 13        |
| 3    | Bunk beds            | 16          | 20     | 44          | 41     | 32        | 23        |
| 4    | Rolling over         | 11          | 11     | 27          | 14     | 13        | 12        |
| 5    | The big yawn         | 14          | 16     | 33          | 30     | 26        | 19        |
| 6    | Lead weight          | 15          | 15     | 29          | 23     | 19        | 17        |
| 7    | Patchwork quilt      | 18          | 22     | 37          | 32     | 28        | 25        |
| 8    | Hammock              | 14          | 16     | 27          | 29     | 25        | 18        |
| 9    | Heart of the night   | 20          | 22     | 32          | 36     | 32        | 26        |
| 10   | Stairs to bed        | 12          | 14     | 22          | 17     | 15        | 13        |
| 11   | Two clouds           | 18          | 20     | 27          | 27     | 25        | 23        |
| 12   | Tossing and turning  | 19          | 23     | 28          | 34     | 31        | 26        |
| 13   | New moon             | 16          | 20     | 24          | 29     | 29        | 21        |
| 14   | Curtains             | 21          | 24     | 25          | 34     | 27        | 23        |
| 15   | Diamond in the fluff | 13          | 15     | 17          | 18     | 19        | 17        |
| 16   | Picket fence         | 24          | 30     | 27          | 42     | 37        | 33        |
| 17   | Down we go           | 16          | 23     | 20          | 32     | 30        | 26        |
| 18   | Bookends             | 20          | 26     | 21          | 39     | 32        | 30        |
| 19   | Snore choir          | 17          | 20     | 16          | 33     | 27        | 22        |
| 20   | The whole dorm       | 32          | 38     | 26          | 54     | 47        | 43        |

## Where games ended

The share of each bot's 300 games that ended in a wave.

| Wave | New | Casual | Steady |
| ---- | --- | ------ | ------ |
| 2    | 0%  | 0%     | 0%     |
| 5    | 0%  | 0%     | 0%     |
| 8    | 2%  | 0%     | 0%     |
| 11   | 1%  | 0%     | 0%     |
| 12   | 15% | 0%     | 0%     |
| 13   | 2%  | 0%     | 0%     |
| 14   | 18% | 1%     | 0%     |
| 15   | 0%  | 0%     | 0%     |
| 16   | 7%  | 0%     | 0%     |
| 17   | 6%  | 1%     | 0%     |
| 18   | 41% | 31%    | 3%     |
| 19   | 6%  | 13%    | 0%     |
| 20   | 1%  | 24%    | 16%    |
| 21   | 0%  | 3%     | 0%     |
| 22   | 0%  | 1%     | 0%     |
| 23   | 0%  | 9%     | 0%     |
| 24   | 0%  | 12%    | 5%     |
| 25   | 0%  | 1%     | 2%     |
| 26   | 0%  | 3%     | 4%     |
| 27   | 0%  | 0%     | 0%     |
| 28   | 0%  | 1%     | 3%     |
| 29   | 0%  | 0%     | 5%     |
| 30   | 0%  | 0%     | 60%    |
| 31   | 0%  | 0%     | 2%     |
| 32   | 0%  | 0%     | 1%     |

## Rules tried against the design

Each row changes one rule and leaves the rest. A cell is the wave the middle game ended in, and its minutes.

| Rule                                          | New         | Casual      | Steady      | Drowsy             | Jolts           |
| --------------------------------------------- | ----------- | ----------- | ----------- | ------------------ | --------------- |
| The design                                    | 17, 6.5 min | 20, 6.5 min | 30, 8.2 min | 9.4 / 11.4 / 12.3  | 3.7 / 3 / 4.5   |
| 2 sparks in the air at once                   | 21, 6.2 min | 29, 7.2 min | 32, 7.3 min | 9 / 11.7 / 12.2    | 4.4 / 3.4 / 5.2 |
| 3 sparks in the air at once                   | 24, 6.2 min | 30, 6.8 min | 36, 7.7 min | 7.6 / 11.1 / 13    | 5.1 / 3.9 / 7.2 |
| No jolt at all                                | 17, 6.7 min | 20, 6.8 min | 30, 8.4 min | 9.3 / 12.4 / 12.9  | 0 / 0 / 0       |
| Static full after 8 s of sliding              | 18, 6.5 min | 20, 6.5 min | 30, 8.2 min | 9.6 / 12.1 / 12.4  | 7.5 / 5.7 / 8.5 |
| Static full after 18 s of sliding             | 17, 6.6 min | 20, 6.6 min | 30, 8.3 min | 9.3 / 11.5 / 12.6  | 1.7 / 1.1 / 2.1 |
| Being drowsy takes half your static           | 18, 6.6 min | 20, 6.5 min | 30, 8.2 min | 9.7 / 11.7 / 12.6  | 5.3 / 4.2 / 6.5 |
| Being drowsy takes none of your static        | 18, 6.6 min | 20, 6.5 min | 30, 8.1 min | 9.7 / 12.1 / 12.4  | 7.7 / 7.2 / 9.4 |
| Drowsy for 0.8 s                              | 17, 6.4 min | 20, 6.6 min | 30, 8.2 min | 9.1 / 11.8 / 12.9  | 3.8 / 2.8 / 4.7 |
| Drowsy for 1.8 s                              | 18, 6.5 min | 20, 6.5 min | 30, 8.3 min | 9.2 / 11 / 11.8    | 3.8 / 2.8 / 4.4 |
| Sleepyheads stay on the rug from wave to wave | 16, 6.2 min | 18, 6.1 min | 26, 7.4 min | 9.3 / 10 / 11.4    | 2.9 / 2.6 / 3.8 |
| A push of 0.4 s wakes one on the rug          | 17, 6.5 min | 20, 6.7 min | 30, 8.3 min | 9.6 / 12.4 / 12.7  | 3.8 / 2.9 / 4.6 |
| A push of 1.6 s wakes one on the rug          | 17, 6.4 min | 20, 6.5 min | 26, 7.5 min | 9.1 / 11.9 / 11.1  | 3.6 / 2.7 / 4.1 |
| Sinkers that pull nothing                     | 19, 7.4 min | 24, 8.3 min | 31, 8.9 min | 12.3 / 15.1 / 16.2 | 4.5 / 3.4 / 5.4 |
| Sinkers that each pull 50% faster             | 14, 5.2 min | 18, 5.8 min | 20, 5.6 min | 7.8 / 9.2 / 8.6    | 3.4 / 2.6 / 3.6 |
| A flock twice as fast when 1 is left          | 11, 3.9 min | 16, 4.9 min | 18, 5 min   | 5.8 / 7.4 / 6.7    | 1.9 / 2.3 / 3.5 |
| A yawn freezes you for 1.2 s, as a stun would | 18, 6.6 min | 20, 6.5 min | 30, 8.2 min | 9.2 / 11.7 / 12.5  | 4 / 2.8 / 4.4   |
| The last 3 of a flock stay where they are     | 14, 6.4 min | 19, 6.7 min | 30, 8.1 min | 4.4 / 6.5 / 9.9    | 6.9 / 4.8 / 5.6 |
| 3 yawns or bumps end the game                 | 7, 2.6 min  | 7, 2.3 min  | 12, 3.2 min | 3 / 3 / 3          | 2.1 / 1.4 / 2.2 |
| 5 yawns or bumps end the game                 | 9, 3.7 min  | 12, 3.6 min | 16, 4.6 min | 4.9 / 4.9 / 5      | 2.8 / 2 / 2.9   |
| No yawns and no tumblers                      | 14, 6.6 min | 20, 7.2 min | 28, 7.3 min | 0 / 0 / 0          | 9.2 / 7.9 / 8.9 |
| Speed set to Slow                             | 20, 8.2 min | 28, 9.5 min | 31, 9.4 min | 11.5 / 13.3 / 12.5 | 5.4 / 4.4 / 6.9 |

## The bots

| Bot    | Looks every | Lines up within | Allows for the swing | Slides at   | Notices what is coming | Notices it this long ahead | Stands idle  | Sparks                      | Jolts at  | Goes for sinkers |
| ------ | ----------- | --------------- | -------------------- | ----------- | ---------------------- | -------------------------- | ------------ | --------------------------- | --------- | ---------------- |
| New    | 0.6 s       | 0.4 widths      | 0%                   | 40% of full | 45%                    | 0.9 s                      | 30% of looks | All the time                | 1 or more | No               |
| Casual | 0.36 s      | 0.22 widths     | 50%                  | 65% of full | 72%                    | 1.2 s                      | 12% of looks | Within 0.7 widths of a line | 3 or more | No               |
| Steady | 0.24 s      | 0.13 widths     | 90%                  | 85% of full | 92%                    | 1.5 s                      | 3% of looks  | Within 0.4 widths of a line | 4 or more | Yes              |
