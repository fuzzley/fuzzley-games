import type { ZoneSpec } from "@/engine/tableau/zones/zone";
import { OPEN_COLUMN_LAYOUT } from "../common/pile_layouts";
import { cellRow, columnRow, foundationRow } from "../common/zone_presets";
import {
  EightOffRole,
  EIGHT_OFF_CELL_RULE,
  EIGHT_OFF_FOUNDATION_RULE,
  EIGHT_OFF_COLUMN,
} from "@/games/eight_off/eight_off_rules";

/** The number of holding cells. */
export const CELL_COUNT = 4;

/** The number of suit foundation piles. */
export const FOUNDATION_COUNT = 4;

/** The number of tableau columns. */
export const TABLEAU_COUNT = 10;

/** The grid column the leftmost foundation sits in, at the right of the row. */
export const FOUNDATION_COLUMN_OFFSET = TABLEAU_COUNT - FOUNDATION_COUNT;

/** Returns the eighteen zones of a Seahaven Towers board. */
export function seahavenZoneSpecs(): readonly ZoneSpec[] {
  return ZONES;
}

const ZONES: readonly ZoneSpec[] = [
  ...cellRow({
    count: CELL_COUNT,
    column: 0,
    row: 0,
    role: EightOffRole.CELL,
    accept: EIGHT_OFF_CELL_RULE,
  }),
  ...foundationRow({
    count: FOUNDATION_COUNT,
    column: FOUNDATION_COLUMN_OFFSET,
    row: 0,
    role: EightOffRole.FOUNDATION,
    accept: EIGHT_OFF_FOUNDATION_RULE,
  }),
  ...columnRow({
    count: TABLEAU_COUNT,
    column: 0,
    row: 1,
    role: EightOffRole.TABLEAU,
    ...EIGHT_OFF_COLUMN,
    layout: OPEN_COLUMN_LAYOUT,
    face: "always-up",
  }),
];

/** Re-exported: Seahaven Towers plays by Eight Off's rules and roles. */
export { EightOffRole };
