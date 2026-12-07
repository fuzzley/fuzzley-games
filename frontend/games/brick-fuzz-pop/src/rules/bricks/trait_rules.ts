import type { TraitRules } from "../flight/hooks";
import { MOST_CHARGE } from "../tuning";
import { PLATED_RULE } from "./plated";

/** What each brick trait does in a flight, typed so a trait without its rule fails to compile. */
export const TRAIT_RULES: TraitRules = {
  // Never breaks: takes no hit from anything (a zap/blast passes steel by).
  never: {
    struck: (struck) => {
      struck.hurts = false;
    },
  },
  // Takes the charge of a striking fuzzball (`strike()` keeps a hot shot's).
  earths: {
    struck: (struck) => {
      struck.earths = true;
    },
  },
  // A zapper or bomb, on break, queues a zap or blast half a unit later.
  zaps: {
    broken: (hooks, cell, _ball, { pattern, hits, reach }) => {
      hooks.zap(cell, pattern, hits, reach);
    },
  },
  // Wool charges a striking fuzzball to the most, and again as it breaks.
  recharges: {
    struck: (struck) => {
      if (struck.by === "fuzzball") {
        struck.charge = MOST_CHARGE;
      }
    },
    broken: (hooks, cell, ball) => {
      hooks.recharge(ball, cell);
    },
  },
  // A cage, on break, frees the friend in its tint.
  frees: {
    broken: (hooks, cell, _ball, _trait, tint) => {
      hooks.free(cell, tint);
    },
  },
  // A bumper kicks a fuzzball meeting its disc straight away from its center.
  kicks: {
    met: (hooks, ball, nx, ny) => {
      hooks.kick(ball, nx, ny);
    },
  },
  // A prism, on break, splits the striking fuzzball by its angle either way.
  splits: {
    broken: (hooks, cell, ball, { cos, sin }) => {
      hooks.split(ball, cell, cos, sin);
    },
  },
  // A portal sends a fuzzball crossing into its cell out of its twin's center.
  teleports: {
    entered: (hooks, ball, cell, twin) => {
      if (twin !== null) {
        hooks.teleport(ball, cell, twin);
      }
    },
  },
  plated: PLATED_RULE,
  // A shell brick is hurt only by charge, a zap or a blast, earthing nothing.
  shelled: {
    struck: (struck) => {
      if (struck.by === "fuzzball" && struck.charge === 0) {
        struck.hurts = false;
      }
    },
  },
  // Moss regrows only between rounds (`regrow()` in `src/rules/wall/wall.ts`).
  regrows: {},
};
