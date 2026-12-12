import type {
  CompleteGameDocumentation,
  GameDocumentationRegistry,
} from "./load_game_documentation";
import { KLONDIKE_FAMILY_DOCS } from "./families/klondike/klondike_docs";
import { FREECELL_FAMILY_DOCS } from "./families/freecell/freecell_docs";
import { SPIDER_FAMILY_DOCS } from "./families/spider/spider_docs";
import { YUKON_FAMILY_DOCS } from "./families/yukon/yukon_docs";
import { FORTY_THIEVES_FAMILY_DOCS } from "./families/forty_thieves/forty_thieves_docs";
import { GOLF_FAMILY_DOCS } from "./families/golf/golf_docs";
import { FAN_FAMILY_DOCS } from "./families/fan/fan_docs";
import { PAIRING_FAMILY_DOCS } from "./families/pairing/pairing_docs";
import { CANFIELD_FAMILY_DOCS } from "./families/canfield/canfield_docs";
import { CASTLE_FAMILY_DOCS } from "./families/castle/castle_docs";
import { OTHER_FAMILY_DOCS } from "./families/other/other_docs";

/** Each family's rules pages, under the id of the family they are for. */
export const FAMILY_DOCUMENTATION = {
  klondike: KLONDIKE_FAMILY_DOCS,
  freecell: FREECELL_FAMILY_DOCS,
  spider: SPIDER_FAMILY_DOCS,
  yukon: YUKON_FAMILY_DOCS,
  fortythieves: FORTY_THIEVES_FAMILY_DOCS,
  golf: GOLF_FAMILY_DOCS,
  fan: FAN_FAMILY_DOCS,
  pairing: PAIRING_FAMILY_DOCS,
  canfield: CANFIELD_FAMILY_DOCS,
  castle: CASTLE_FAMILY_DOCS,
  other: OTHER_FAMILY_DOCS,
} as const satisfies Readonly<Record<string, GameDocumentationRegistry>>;

/**
 * The rules page of every game in the catalog, which
 * `LOAD_GAME_DOCUMENTATION` loads apart from the first download.
 */
export const GAME_DOCUMENTATION_REGISTRY: GameDocumentationRegistry &
  CompleteGameDocumentation = {
  ...FAMILY_DOCUMENTATION.klondike,
  ...FAMILY_DOCUMENTATION.freecell,
  ...FAMILY_DOCUMENTATION.spider,
  ...FAMILY_DOCUMENTATION.yukon,
  ...FAMILY_DOCUMENTATION.fortythieves,
  ...FAMILY_DOCUMENTATION.golf,
  ...FAMILY_DOCUMENTATION.fan,
  ...FAMILY_DOCUMENTATION.pairing,
  ...FAMILY_DOCUMENTATION.canfield,
  ...FAMILY_DOCUMENTATION.castle,
  ...FAMILY_DOCUMENTATION.other,
};
