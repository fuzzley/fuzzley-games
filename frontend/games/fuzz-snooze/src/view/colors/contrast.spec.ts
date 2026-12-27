import path from "node:path";
import { colorNumber, mixColors } from "@fz/phaser/color";
import { FUZZBALL } from "@fz/style/fuzzball";
import { stylesheetPalettes } from "@fz/style/testing";
import { against, holdContrast } from "@fz/style/testing/contrast";
import { FUZZBALLS } from "../art/fuzzballs";
import { PINNED_FEEL } from "../feel";
import { ART_ROLES, artPalette } from "./art_palette";

/** The game's palettes, as its global stylesheet sets them. */
const PALETTES = stylesheetPalettes(
  // Built from `import.meta.dirname`, since jsdom's `URL` isn't Node's.
  path.join(import.meta.dirname, "../../app/styles/global.scss"),
);

/** The eyes every fuzzball wears, as the house's fuzzball has them. */
const EYES = colorNumber(FUZZBALL.ink);

/** The least contrast the rug keeps against the sky, a shade, so its edge never fades into it. */
const SHADE = 1.1;

// Everything the player must tell from the ground it lies on keeps 3:1, the
// bar for graphics, in every palette: each fuzzball's fur, which its tufts
// take too, against the sky, where a flock sleeps, tumbles and floats off,
// and against the rug, where you slide and the nappers lie; a yawn, which
// drifts down over both; static, a spark, a ring and a bolt, which runs
// along the rug as well; and the eyes against each fur. The furs and static
// keep it against the page too, which a flock comes in over and floats off
// to, and a spark flies out over. The puff as you turn drowsy keeps it
// against the sky even as faint as it starts.
//
// What passes over the fuzzballs can't keep 3:1 against every fur. A yawn
// does, so it wears a rim of the sky's color, which it and every fur keep
// 3:1 against. A ring or a bolt crosses the sky as well, and what it marks
// shows on the sleeper itself, by its fur and its eyes. A fuzzball over
// another is told by its outline and its eyes.
//
// Some keep less, which a player needn't tell apart. The sky's edge, the
// rug's bands, its zigzags and its fringe, and the sky's specks only
// decorate: each is a thin line or a dot, so a fuzzball or a yawn over one
// is still told by all the rest of what it lies on. And the rug against the
// sky, which keeps a shade alone, as every fur keeps 3:1 against both. What
// fades as it goes, a woken sleeper, a tuft, a ring or a bolt, keeps it as
// it starts.
describe("the art's contrast", () => {
  holdContrast(({ id, mode }) => {
    const palette = artPalette(PALETTES.rolesIn(id, ART_ROLES), mode);
    const furs = FUZZBALLS.map(
      (fuzzball) => [`${fuzzball} fur`, palette.fur[fuzzball]] as const,
    );
    const flying = [...furs, ["static", palette.static] as const];
    const marks = [...flying, ["yawn", palette.yawn] as const];
    const page = colorNumber(PALETTES.role(id, "page"));
    const puff = mixColors(palette.yawn, palette.ground, PINNED_FEEL.puffAlpha);
    return [
      ...against("page", page, flying),
      ...against("sky", palette.ground, [...marks, ["puff", puff]]),
      ...against("rug", palette.rug, marks),
      ...against("sky", palette.ground, [["rug", palette.rug]], SHADE),
      ...furs.flatMap(([name, fur]) => against(name, fur, [["eyes", EYES]])),
    ];
  });
});
