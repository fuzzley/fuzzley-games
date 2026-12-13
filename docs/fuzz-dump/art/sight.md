# How far apart the 6 kinds' colors stay

Written by `make-art.mjs`. Each line gives the 2 kinds whose colors come
closest for one sort of eyes, and how far apart they are in CIE L\*a\*b\*
(the plain 1976 distance). About 2 is the least a careful eye can tell
apart side by side, and a game wants far more. The colors are put
through the matrices of Machado, Oliveira and Fernandes (2009) for eyes
that lack one kind of cone altogether, which is the hardest case. Where
a pair comes close, the 2 kinds' outlines are what tells them apart:
`sight.webp` shows them.

| Palette       | Eyes           | Closest pair                        | Distance |
| ------------- | -------------- | ----------------------------------- | -------- |
| Midnight blue | Full color     | purple, fringed and pink, two tufts | 43       |
| Midnight blue | No red cones   | blue, round and pink, two tufts     | 22       |
| Midnight blue | No green cones | red, spiky and green, curly         | 12       |
| Midnight blue | No blue cones  | blue, round and green, curly        | 13       |
| Midnight blue | No color       | red, spiky and purple, fringed      | 0        |
| Classic felt  | Full color     | blue, round and purple, fringed     | 34       |
| Classic felt  | No red cones   | blue, round and purple, fringed     | 7        |
| Classic felt  | No green cones | blue, round and purple, fringed     | 6        |
| Classic felt  | No blue cones  | blue, round and green, curly        | 17       |
| Classic felt  | No color       | blue, round and green, curly        | 0        |
