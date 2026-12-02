// The four sets of requests, in the order they are played, each read from
// its file in this folder, the design's own.

import set1 from "./set-1-opening-day.json";
import set2 from "./set-2-static.json";
import set3 from "./set-3-picky-customers.json";
import set4 from "./set-4-the-fuzz-ball.json";
import { type RequestSet, requestSetOf } from "./visit_files";

/** Every set of requests, in the order they are played. */
export const REQUEST_SETS: readonly RequestSet[] = [set1, set2, set3, set4].map(
  (file) => requestSetOf(file),
);
