// What the open shelf says over its tiles, as the design's drawShelf() has
// it: over a part of its own, the thing worn and its styles, or "Nothing
// on", or how many clingers are in the fur; then the part's line, such as
// the cut's, or, where a swatch can dye what the shelf has on, the dye in
// use, with the swatches that dye it. A backdrop's shelf says only of a room, as
// a backdrop's name is on its tile, ringed.

import { isBackdropId } from "../../rules/catalog/backdrops";
import { CHARGES, CHARGE_WORDS } from "../../rules/catalog/charges";
import { CUTS } from "../../rules/catalog/cuts";
import { DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import { PATTERNS } from "../../rules/catalog/patterns";
import { ROOMS } from "../../rules/catalog/rooms";
import { STYLE_NAMES } from "../../rules/catalog/styles";
import { WARDROBE } from "../../rules/catalog/wardrobe";
import type { Part } from "../../rules/game/game";
import { secondOf } from "../../rules/look/fur";
import {
  CLING_SPOTS,
  type Look,
  type Worn,
  roomOf,
} from "../../rules/look/look";

/** Describes the row over a shelf whose tab has no other part: what it has on, in bold, and its styles, dimmed. */
export interface ShelfTitle {
  readonly name: string;
  readonly styles: string;
}

/** Describes what the open shelf's swatches dye: the dye in use and its name, and the name of their group. */
export interface ShelfDye {
  readonly id: DyeId;
  /** The dye's name, shown beside the swatches. */
  readonly name: string;
  /** What names the swatches, such as "Beanie color". */
  readonly label: string;
}

/** Describes what the open shelf says over its tiles. */
export interface ShelfWords {
  /** The row over a shelf whose tab has no other part, or null for one whose tab shows its parts there. */
  readonly title: ShelfTitle | null;
  /** The part's line, or null where its swatches show in its place. */
  readonly line: string | null;
  /** What a swatch would dye, which the swatches show in place of the line, or null where no swatch can dye anything. */
  readonly dye: ShelfDye | null;
  /** Whether Shake off shows: on the clingers' shelf, while one is in the fur. */
  readonly shake: boolean;
}

/** What the title of a worn slot's shelf says while it holds nothing. */
export const NOTHING_ON = "Nothing on";

/** What names the swatches on the pattern's shelf, which dye its second color. */
const PATTERN_COLOR = "Pattern color";

/** Returns what the swatches dye with a dye: its name, and what names them. */
function dyeing(id: DyeId, label: string): ShelfDye {
  return { id, name: DYE_NAMES[id], label };
}

/** Returns what the swatches dye a thing with: the dye it shows, and its name. */
function dyeOf(worn: Worn): ShelfDye {
  const thing = WARDROBE[worn.id];
  return dyeing(worn.dye ?? thing.dye, `${thing.name} color`);
}

/** Returns what a part's shelf says over its tiles, for a look. */
export function shelfWords(part: Part, look: Look): ShelfWords {
  const said = { title: null, line: null, dye: null, shake: false };
  switch (part) {
    case "cut":
      return { ...said, line: CUTS[look.cut].line };
    case "dye":
      return { ...said, line: `${DYE_NAMES[look.dye]} fur.` };
    case "pattern":
      return look.pattern === "plain"
        ? { ...said, line: PATTERNS.plain.line }
        : { ...said, dye: dyeing(secondOf(look), PATTERN_COLOR) };
    case "charge":
      return {
        ...said,
        line: `${CHARGE_WORDS[CHARGES[look.charge]].line} Hold the fuzzball to charge its fur.`,
      };
    case "backdrop":
      return isBackdropId(look.backdrop)
        ? said
        : {
            ...said,
            line: `The ${ROOMS[roomOf(look.backdrop)].name.toLowerCase()}, as it is now.`,
          };
    case "clingers": {
      const last = look.clingers.at(-1);
      const count = look.clingers.length;
      return {
        ...said,
        title: {
          name: `${String(count)} of ${String(CLING_SPOTS.length)} in the fur`,
          styles: "",
        },
        dye: last === undefined ? null : dyeOf(last),
        shake: count > 0,
      };
    }
    case "seat": {
      const worn = look.seat;
      return worn === undefined ? said : { ...said, dye: dyeOf(worn) };
    }
    case "face":
    case "hat":
    case "glasses":
    case "neck": {
      const worn = look[part];
      if (worn === undefined) {
        return { ...said, title: { name: NOTHING_ON, styles: "" } };
      }
      const thing = WARDROBE[worn.id];
      return {
        ...said,
        title: {
          name: thing.name,
          styles: thing.styles.map((style) => STYLE_NAMES[style]).join(", "),
        },
        dye: dyeOf(worn),
      };
    }
  }
}
