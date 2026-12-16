# What the sketch measured

Written by `report.mjs`, 200 games a line for the new and the casual
player and 80 for the steady one, each to its end or to 2500
clumps. "What a shake clears" plays 200 games for every player. The
players are the bots of `bots.mjs`. They were set on the familiar game first
(10 columns, 20 rows, the 7 shapes of 4, whole rows falling, no shake) so
that they last about as long there as people of each sort do. "Rows" is the
median, with the 10th and 90th percentiles after it. Minutes come from a
rough model of pace, so read them against each other and not against a
clock.

## The players

| Rules                 | Player | Rows             | Level | Clumps | Minutes | Shakes |
| --------------------- | ------ | ---------------- | ----- | ------ | ------- | ------ |
| The familiar game     | new    | 16 (6 to 24)     | 2     | 81     | 3.5     | 0      |
| The familiar game     | casual | 38 (21 to 58)    | 4     | 138    | 4.5     | 0      |
| The familiar game     | steady | 88 (56 to 135)   | 9     | 263    | 6.5     | 0      |
| This design           | new    | 40 (23 to 67)    | 5     | 109    | 4.8     | 2.2    |
| This design           | casual | 90 (51 to 138)   | 10    | 217    | 7.2     | 4.2    |
| This design           | steady | 195 (130 to 280) | 20    | 434    | 10.9    | 6.5    |
| This design, no shake | new    | 26 (14 to 40)    | 3     | 80     | 3.6     | 0      |
| This design, no shake | casual | 51 (32 to 78)    | 6     | 134    | 4.5     | 0      |
| This design, no shake | steady | 122 (66 to 168)  | 13    | 284    | 7.2     | 0      |

## The size of the board

Every other rule as designed. Clears are the share that took 1, 2, 3 and
4 rows, for the casual player.

| Board    | New: rows | min | Casual: rows | min | Clears, %       | Steady: rows | min  |
| -------- | --------- | --- | ------------ | --- | --------------- | ------------ | ---- |
| 7 by 12  | 31        | 3.4 | 68           | 4.8 | 82 / 15 / 3 / 0 | 156          | 7.8  |
| 7 by 14  | 39        | 4.1 | 87           | 6.1 | 81 / 15 / 3 / 1 | 213          | 10.4 |
| 7 by 16  | 45        | 4.8 | 102          | 7   | 80 / 16 / 3 / 1 | 231          | 11.4 |
| 8 by 12  | 30        | 3.8 | 70           | 5.6 | 84 / 14 / 2 / 0 | 165          | 9.3  |
| 8 by 14  | 40        | 4.8 | 90           | 7.2 | 83 / 14 / 3 / 0 | 195          | 10.9 |
| 8 by 16  | 44        | 5.3 | 103          | 8.1 | 82 / 14 / 3 / 0 | 221          | 12.4 |
| 9 by 12  | 32        | 4.4 | 70           | 6.3 | 86 / 12 / 2 / 0 | 160          | 10   |
| 9 by 14  | 37        | 5.1 | 94           | 8.3 | 84 / 13 / 3 / 0 | 195          | 12.2 |
| 9 by 16  | 45        | 6.2 | 106          | 9.3 | 84 / 13 / 3 / 0 | 224          | 13.9 |
| 10 by 12 | 30        | 4.7 | 68           | 6.8 | 87 / 11 / 2 / 0 | 174          | 12   |
| 10 by 14 | 38        | 5.9 | 88           | 8.6 | 86 / 11 / 2 / 0 | 188          | 13   |
| 10 by 16 | 48        | 7.2 | 102          | 10  | 86 / 12 / 2 / 0 | 230          | 15.8 |

## The shapes

| Shapes                                                      | New: rows     | Casual: rows    | Steady: rows     |
| ----------------------------------------------------------- | ------------- | --------------- | ---------------- |
| As designed: 5 shapes, hooks at level 2, zigzags at level 3 | 40 (23 to 67) | 90 (51 to 138)  | 195 (130 to 280) |
| All 9 from the start                                        | 28 (6 to 64)  | 88 (39 to 133)  | 203 (137 to 278) |
| The 7 shapes of 4 only                                      | 15 (2 to 37)  | 53 (10 to 91)   | 150 (91 to 206)  |
| The 9 without the zigzags                                   | 51 (20 to 91) | 132 (71 to 186) | 264 (193 to 350) |
| Zigzags held back to level 5                                | 48 (25 to 72) | 92 (54 to 137)  | 209 (135 to 282) |

## What falls after a row clears

"Fell differently" is the share of clears after which some group fell
farther than whole rows would have. A chain is a clear whose fall filled
another row.

| Rule                    | Player | Rows             | Fell differently | Chains per 100 clears | Longest chain |
| ----------------------- | ------ | ---------------- | ---------------- | --------------------- | ------------- |
| What is cut loose falls | new    | 40 (23 to 67)    | 9.9%             | 5.7                   | 4             |
| What is cut loose falls | casual | 90 (51 to 138)   | 9.5%             | 6.2                   | 4             |
| What is cut loose falls | steady | 195 (130 to 280) | 9%               | 5.8                   | 4             |
| Whole rows fall         | new    | 35 (20 to 56)    | 0%               | 0                     | 1             |
| Whole rows fall         | casual | 81 (43 to 125)   | 0%               | 0                     | 1             |
| Whole rows fall         | steady | 188 (112 to 245) | 0%               | 0                     | 1             |

## The shake

A full meter is the static in the first column. A single row gives 1, 2
rows 3, 3 rows 5 and 4 rows 8, and each wave of a chain after the first 2
more.

| Full meter | New: rows | shakes | Casual: rows | shakes | rows a shake | Steady: rows | shakes |
| ---------- | --------- | ------ | ------------ | ------ | ------------ | ------------ | ------ |
| No shake   | 26        | 0      | 51           | 0      |              | 122          | 0      |
| 8          | 47        | 3.4    | 104          | 5.8    | 18           | 222          | 9.7    |
| 10         | 43        | 2.8    | 93           | 4.7    | 20           | 203          | 7.6    |
| 12         | 40        | 2.2    | 90           | 4.2    | 21           | 195          | 6.5    |
| 16         | 37        | 1.5    | 79           | 3.1    | 25           | 186          | 5.1    |
| 20         | 35        | 1.2    | 75           | 2.5    | 30           | 178          | 4.5    |

## What a shake clears

The bots shake when the pile is within 4 rows of the rim or has 8 holes.

| Player | Shakes | Rows a shake clears | Holes a shake closes | Shakes that cleared none |
| ------ | ------ | ------------------- | -------------------- | ------------------------ |
| new    | 444    | 2.7                 | 7                    | 8%                       |
| casual | 834    | 2.6                 | 6.9                  | 11%                      |
| steady | 1345   | 2.5                 | 7.1                  | 13%                      |

## The dealer

The wait is the longest run of clumps without a stick of 4 that 95% of
the steady player's games stayed under.

| Dealer                                                                      | New: rows     | Casual: rows   | Steady: rows     | Wait for a stick of 4 |
| --------------------------------------------------------------------------- | ------------- | -------------- | ---------------- | --------------------- |
| As designed: a crowd, joined by a new set when those left are all one shape | 40 (23 to 67) | 90 (51 to 138) | 195 (130 to 280) | 23                    |
| A shuffled bag of each shape, refilled when empty                           | 41 (22 to 68) | 91 (50 to 136) | 206 (155 to 284) | 16                    |
| Any shape, any time                                                         | 37 (17 to 63) | 81 (43 to 131) | 189 (112 to 257) | 60                    |

## A player who never slips

The careful bot uses the pocket and never slips. Like every player, it
is not shown the clump that comes next. 12 games, each stopped at 1,000
clumps.

| Rules       | Games ended | Rows | Shakes | Clears of 1 / 2 / 3 / 4, % |
| ----------- | ----------- | ---- | ------ | -------------------------- |
| As designed | 0%          | 471  | 0.1    | 93 / 6 / 0 / 0             |
| No shake    | 0%          | 471  | 0      | 93 / 6 / 0 / 0             |

## The speed

How long a clump takes to fall 1 row on its own, and to fall the whole
board, at each level.

| Level | ms a row | Top to bottom | Rows cleared |
| ----- | -------- | ------------- | ------------ |
| 1     | 1000     | 15.0 s        | 0            |
| 2     | 840      | 12.6 s        | 10           |
| 3     | 706      | 10.6 s        | 20           |
| 4     | 593      | 8.9 s         | 30           |
| 5     | 498      | 7.5 s         | 40           |
| 6     | 418      | 6.3 s         | 50           |
| 7     | 351      | 5.3 s         | 60           |
| 8     | 295      | 4.4 s         | 70           |
| 9     | 248      | 3.7 s         | 80           |
| 10    | 208      | 3.1 s         | 90           |
| 11    | 175      | 2.6 s         | 100          |
| 12    | 147      | 2.2 s         | 110          |
| 13    | 123      | 1.8 s         | 120          |
| 14    | 104      | 1.6 s         | 130          |
| 15    | 87       | 1.3 s         | 140          |
