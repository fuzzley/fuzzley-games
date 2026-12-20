# How far apart the colors stay

Written by `node art/make-art.mjs`. Each number is the smallest distance between 2 of the 6 fur colors, or between the spark and the yawn, as that kind of eye sees them. The distance is CIE76: about 2 is the least a good eye can see, and under 10 is hard to tell at a glance. Outline, not color, is what tells the kinds apart.

| Palette       | Eyes           | Nearest 2 furs | Their distance | Spark and yawn |
| ------------- | -------------- | -------------- | -------------- | -------------- |
| Midnight blue | Full color     | y and you      | 43             | 74             |
| Midnight blue | No red cones   | s and you      | 22             | 77             |
| Midnight blue | No green cones | t and k        | 11             | 74             |
| Midnight blue | No blue cones  | s and k        | 13             | 27             |
| Midnight blue | No color       | y and t        | 0              | 6              |
| Classic felt  | Full color     | s and y        | 34             | 69             |
| Classic felt  | No red cones   | s and y        | 7              | 64             |
| Classic felt  | No green cones | s and y        | 6              | 67             |
| Classic felt  | No blue cones  | s and k        | 17             | 45             |
| Classic felt  | No color       | s and t        | 0              | 6              |

The letters are the kinds: `s` sleepyhead, `y` yawner, `d` deep sleeper, `t` tumbler, `k` sinker, and `you`.

## Contrast

WCAG asks 4.5 of words against what is behind them, and 3 of a thing a player has to see. The specks in the sky and the rug's own bands are decoration, and are not held to it.

| Palette       | What                  | Against          | Contrast | Asked |
| ------------- | --------------------- | ---------------- | -------- | ----- |
| Midnight blue | Words                 | the page         | 15.9     | 4.5   |
| Midnight blue | Words                 | a panel          | 13.5     | 4.5   |
| Midnight blue | Quiet words           | the page         | 6.9      | 4.5   |
| Midnight blue | Quiet words           | a panel          | 5.8      | 4.5   |
| Midnight blue | The Jolt ready line   | the page         | 13.5     | 4.5   |
| Midnight blue | Words on a lit button | the static color | 14.1     | 4.5   |
| Midnight blue | A spark               | the sky          | 12.1     | 3     |
| Midnight blue | A yawn                | the sky          | 10.3     | 3     |
| Midnight blue | Fur, s                | the sky          | 7.9      | 3     |
| Midnight blue | Fur, s                | the rug          | 4.9      | 3     |
| Midnight blue | Eyes on fur, s        | its fur          | 9.5      | 3     |
| Midnight blue | Fur, y                | the sky          | 5        | 3     |
| Midnight blue | Fur, y                | the rug          | 3.1      | 3     |
| Midnight blue | Eyes on fur, y        | its fur          | 6.1      | 3     |
| Midnight blue | Fur, d                | the sky          | 8.2      | 3     |
| Midnight blue | Fur, d                | the rug          | 5.1      | 3     |
| Midnight blue | Eyes on fur, d        | its fur          | 9.9      | 3     |
| Midnight blue | Fur, t                | the sky          | 5        | 3     |
| Midnight blue | Fur, t                | the rug          | 3.1      | 3     |
| Midnight blue | Eyes on fur, t        | its fur          | 6        | 3     |
| Midnight blue | Fur, k                | the sky          | 7.1      | 3     |
| Midnight blue | Fur, k                | the rug          | 4.4      | 3     |
| Midnight blue | Eyes on fur, k        | its fur          | 8.7      | 3     |
| Midnight blue | Fur, you              | the sky          | 5.5      | 3     |
| Midnight blue | Fur, you              | the rug          | 3.4      | 3     |
| Midnight blue | Eyes on fur, you      | its fur          | 6.7      | 3     |
| Classic felt  | Words                 | the page         | 15.4     | 4.5   |
| Classic felt  | Words                 | a panel          | 16.8     | 4.5   |
| Classic felt  | Quiet words           | the page         | 5.1      | 4.5   |
| Classic felt  | Quiet words           | a panel          | 5.6      | 4.5   |
| Classic felt  | The Jolt ready line   | the page         | 4.7      | 4.5   |
| Classic felt  | Words on a lit button | the static color | 5.1      | 4.5   |
| Classic felt  | A spark               | the sky          | 4        | 3     |
| Classic felt  | A yawn                | the sky          | 3.3      | 3     |
| Classic felt  | Fur, s                | the sky          | 3.8      | 3     |
| Classic felt  | Fur, s                | the rug          | 4.6      | 3     |
| Classic felt  | Eyes on fur, s        | its fur          | 3.8      | 3     |
| Classic felt  | Fur, y                | the sky          | 3.8      | 3     |
| Classic felt  | Fur, y                | the rug          | 4.5      | 3     |
| Classic felt  | Eyes on fur, y        | its fur          | 3.8      | 3     |
| Classic felt  | Fur, d                | the sky          | 3.5      | 3     |
| Classic felt  | Fur, d                | the rug          | 4.2      | 3     |
| Classic felt  | Eyes on fur, d        | its fur          | 4.2      | 3     |
| Classic felt  | Fur, t                | the sky          | 3.9      | 3     |
| Classic felt  | Fur, t                | the rug          | 4.6      | 3     |
| Classic felt  | Eyes on fur, t        | its fur          | 3.7      | 3     |
| Classic felt  | Fur, k                | the sky          | 3.9      | 3     |
| Classic felt  | Fur, k                | the rug          | 4.6      | 3     |
| Classic felt  | Eyes on fur, k        | its fur          | 3.8      | 3     |
| Classic felt  | Fur, you              | the sky          | 3.8      | 3     |
| Classic felt  | Fur, you              | the rug          | 4.5      | 3     |
| Classic felt  | Eyes on fur, you      | its fur          | 3.8      | 3     |

Every pair meets what is asked.
