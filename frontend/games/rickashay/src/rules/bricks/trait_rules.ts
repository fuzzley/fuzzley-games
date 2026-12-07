import type { TraitRule, TraitRules } from "../flight/hooks";

/**
 * A hatch holds the fuzzball up, through `hold()`, at each turn that meets
 * it: off its bar's flat coming down, or off a cut end either way (C7).
 */
export const HOLDS_RULE: TraitRule = {
  met: (hooks) => {
    hooks.hold();
  },
};

/** A spring brick earns the flight a floor bounce, through `earn()`, as it breaks (C5). */
export const SPRINGS_RULE: TraitRule = {
  broken: (hooks) => {
    hooks.earn();
  },
};

/**
 * A portal takes a fuzzball whose middle crosses into its eye to the same
 * place in its twin's eye, flying on the same way, as C6 has it.
 *
 * Passing a portal is no turn, and every eye is air until the fuzzball
 * next turns, which are fly()'s; a portal whose twin waits over the
 * ceiling has no eye, which is the faces'; and a portal with no twin takes
 * it nowhere.
 */
export const TELEPORTS_RULE: TraitRule = {
  entered: (hooks, _, { twin }) => {
    if (twin !== null) {
      hooks.teleport(twin);
    }
  },
};

/**
 * A plated brick shields itself from a turn off its plates alone: where
 * every side the turn met it on is plated, the strike takes nothing.
 *
 * A strike that met no side of it, which no face of a plated brick gives,
 * takes its hit, rather than being shielded by an empty match.
 */
export const PLATED_RULE: TraitRule = {
  struck: (struck) => {
    const { sides, brick } = struck;
    if (sides !== 0 && (brick.plates & sides) === sides) {
      struck.shield = "plate";
    }
  },
};

/**
 * A lock is shut by its bolts, 1 to 3, its tint as the legend writes it,
 * read as the flight starts (C4).
 *
 * The rest is fly()'s: it draws a bolt back on every lock in the field at
 * every `FlightRules.boltTurns`th turn while one is still shut, shields a
 * lock that is, and strikes one that isn't, which breaks it at its one hit.
 */
export const BOLTED_RULE: TraitRule = {
  bolts: ({ tint }) => tint,
};

/**
 * What each brick trait does at the moments of a flight, typed so a trait
 * without its rule fails to compile.
 *
 * A rule with no moments does nothing at them: never breaking is the
 * catalog's, read by `takesStrikes()`, a ramp's and a gem's slants are
 * their faces', and moss grows back between rounds (`WALL_RULES`).
 */
export const TRAIT_RULES: TraitRules = {
  never: {},
  slants: {},
  holds: HOLDS_RULE,
  springs: SPRINGS_RULE,
  faceted: {},
  teleports: TELEPORTS_RULE,
  plated: PLATED_RULE,
  regrows: {},
  bolted: BOLTED_RULE,
};
