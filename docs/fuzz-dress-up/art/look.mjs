/**
 * A look: one fuzzball's cut, dye, charge and everything it wears, and the
 * drawing of it. Every picture of a dressed fuzzball in this design comes
 * through `dollSvg()` or `stageSvg()`.
 */

import { BACKDROPS, plainBehind } from "./backdrops.mjs";
import { ROOM, roomSvg } from "./room.mjs";
import { body, eyes, sparks } from "./doll.mjs";
import { group, oval, polar, r1 } from "./kit.mjs";
import { dyeOf } from "./palette.mjs";
import { ITEM } from "./wardrobe.mjs";

/** @import { Face } from "./doll.mjs" */
/** @import { Palette } from "./palette.mjs" */
/** @import { Decor, Spot } from "./room-plan.mjs" */
/** @import { Shift as RoomShift } from "./room.mjs" */

/**
 * @typedef {object} Worn One thing worn in a slot.
 * @property {string} id
 * @property {string} [dye] The dye it was given, where not its own.
 */

/**
 * @typedef {object} Clung One clinger and where in the fur it sticks.
 * @property {string} id
 * @property {string} [dye]
 * @property {number} at Degrees clockwise from straight up.
 * @property {number} out Its distance from the middle, as a share of the radius.
 * @property {number} [turn] Degrees it is turned.
 */

/**
 * @typedef {object} Look
 * @property {string} cut
 * @property {string} dye
 * @property {string} [pattern]
 * @property {string} [second]
 * @property {number} charge
 * @property {Worn} [hat]
 * @property {Worn} [glasses]
 * @property {Worn} [neck]
 * @property {Worn} [face]
 * @property {Worn} [seat]
 * @property {Clung[]} [clingers]
 * @property {string} [backdrop]
 */

/**
 * @typedef {object} Shift How one worn thing is moved for a frame, about its
 *   own middle.
 * @property {number} [dx]
 * @property {number} [dy]
 * @property {number} [scale]
 * @property {number} [turn]
 * @property {number} [alpha]
 */

/**
 * @typedef {object} Pose How a look is drawn for one frame.
 * @property {Face} [face]
 * @property {{dx?: number, dy?: number}} [gaze]
 * @property {number} [sway] Degrees the fur leans.
 * @property {number} [charge] The charge shown, where it is between two.
 * @property {number} [sparkTurn]
 * @property {number} [squash] The body's height, as a share. Its width makes up for it.
 * @property {number} [lift] How far the body is off the ground, in units.
 * @property {number} [tilt] Degrees the body leans.
 * @property {number} [dx] How far the body is to one side, in units.
 * @property {Partial<Record<"hat" | "glasses" | "neck" | "face" | "seat", Shift>>} [worn]
 * @property {Shift[]} [clung] A shift for each clinger, in their order.
 * @property {boolean} [unpressed] Leaves the fur under a hat standing.
 */

/** The 8 places a tapped clinger sticks, in the order they fill. */
export const CLING_SPOTS = [
  { at: -62, out: 0.98, turn: -14 },
  { at: 64, out: 0.96, turn: 12 },
  { at: -108, out: 0.92, turn: 8 },
  { at: 112, out: 0.9, turn: -10 },
  { at: -30, out: 1.04, turn: -6 },
  { at: 34, out: 1.04, turn: 9 },
  { at: -146, out: 0.9, turn: 16 },
  { at: 150, out: 0.9, turn: -18 },
];

/** The plain fuzzball every look starts from. */
export const BARE = /** @type {Look} */ ({
  cut: "round",
  dye: "blue",
  pattern: "plain",
  charge: 1,
  clingers: [],
  backdrop: "plain",
});

/**
 * Writes a shift as an SVG transform about a middle.
 *
 * @param {Shift | undefined} shift
 * @param {number} cx
 * @param {number} cy
 * @returns {{transform: string, more: string}}
 */
function shifted(shift, cx, cy) {
  if (!shift) return { transform: "", more: "" };
  const { dx = 0, dy = 0, scale = 1, turn = 0, alpha = 1 } = shift;
  return {
    transform: `translate(${r1(cx + dx)} ${r1(cy + dy)}) rotate(${r1(turn)}) scale(${r1(scale * 100) / 100}) translate(${r1(-cx)} ${r1(-cy)})`,
    more: alpha < 1 ? `opacity="${r1(alpha * 100) / 100}"` : "",
  };
}

/**
 * Draws a fuzzball and everything it wears, its disc's middle at the origin.
 *
 * @param {Look} look
 * @param {Palette} palette
 * @param {Pose} [pose]
 * @returns {string}
 */
export function dollSvg(look, palette, pose = {}) {
  const charge = pose.charge ?? look.charge;
  /**
   * @param {"hat" | "glasses" | "neck" | "face" | "seat"} slot
   * @param {"draw" | "behind"} layer
   * @returns {string}
   */
  const worn = (slot, layer) => {
    const wear = look[slot];
    if (!wear) return "";
    const item = ITEM[wear.id];
    const draw = item[layer];
    if (!draw) return "";
    const { transform, more } = shifted(
      pose.worn?.[slot],
      item.view[0],
      item.view[1],
    );
    return group(
      transform,
      draw(dyeOf(palette, wear.dye ?? item.dye), palette),
      more,
    );
  };
  const hat = look.hat ? ITEM[look.hat.id] : undefined;
  const pressed =
    hat?.press && !pose.unpressed && !pose.worn?.hat ? [hat.press] : [];
  const fur = body(
    {
      cut: look.cut,
      charge: look.charge,
      dye: dyeOf(palette, look.dye),
      pattern: look.pattern ?? "plain",
      second: dyeOf(palette, look.second ?? "cotton"),
    },
    { sway: pose.sway ?? 0, charge, pressed },
  );
  const clung = (look.clingers ?? [])
    .map((clinger, i) => {
      const item = ITEM[clinger.id];
      const [x, y] = polar(clinger.out * 100, clinger.at);
      const shift = pose.clung?.[i] ?? {};
      return group(
        `translate(${r1(x + (shift.dx ?? 0))} ${r1(y + (shift.dy ?? 0))}) rotate(${r1((clinger.turn ?? 0) + (shift.turn ?? 0))}) scale(${r1((shift.scale ?? 1) * 150) / 100})`,
        item.draw(dyeOf(palette, clinger.dye ?? item.dye), palette),
        (shift.alpha ?? 1) < 1 ? `opacity="${shift.alpha}"` : "",
      );
    })
    .join("");
  const squash = pose.squash ?? 1;
  const stand = `translate(${r1(pose.dx ?? 0)} ${r1(100 - (pose.lift ?? 0))}) rotate(${r1(pose.tilt ?? 0)}) scale(${r1((1 / Math.sqrt(squash)) * 1000) / 1000} ${r1(squash * 1000) / 1000}) translate(0 -100)`;
  return (
    group("translate(0 12)", worn("seat", "behind")) +
    group(
      stand,
      worn("neck", "behind") +
        fur +
        worn("neck", "draw") +
        eyes(pose.face ?? "rest", palette, pose.gaze) +
        worn("face", "draw") +
        worn("glasses", "draw") +
        worn("hat", "draw") +
        clung +
        (charge > 2.4
          ? sparks(
              palette,
              Math.min(1, (charge - 2.4) / 0.6),
              pose.sparkTurn ?? 0,
            )
          : ""),
    ) +
    group("translate(0 12)", worn("seat", "draw"))
  );
}

let stages = 0;

/** How the doll is set on its stage: its scale, and the ground it is scaled about. */
export const ON_STAGE = { scale: 0.8, ground: 124, standing: 4, seated: -8 };

/** How the doll stands in a room being decorated: its scale, and how far below the stage's ground. */
export const IN_ROOM = { scale: 0.42, drop: 38 };

/**
 * Draws a look on its backdrop: a square 400 units a side with round corners,
 * its middle at the origin.
 *
 * @param {Look} look
 * @param {Palette} palette
 * @param {Pose} [pose]
 * @param {object} [options]
 * @param {number} [options.corner]
 * @param {string} [options.fx] Drawings over the fuzzball, in its units.
 * @param {{look: Look, fromY: number}} [options.wipe] A second look drawn
 *   over the first, below a height in the fuzzball's units.
 * @param {Record<string, Decor>} [options.house] The house's rooms as they
 *   are decorated, for a look whose backdrop is one of them.
 * @param {Decor} [options.room] A room to draw in place of the backdrop.
 * @param {Partial<Record<Spot, RoomShift>>} [options.shifts] How a moment
 *   has moved the room's things.
 * @param {boolean} [options.small] Whether the fuzzball stands small in the
 *   room, as it does while the room is decorated.
 * @param {string} [options.roomFx] Drawings over the room and behind the
 *   fuzzball, in the room's units.
 * @returns {string}
 */
export function stageSvg(look, palette, pose = {}, options = {}) {
  const id = `fz-stage-${++stages}`;
  const roomId = look.backdrop?.startsWith("room:")
    ? look.backdrop.slice(5)
    : undefined;
  const decor =
    options.room ??
    (roomId ? (options.house?.[roomId] ?? ROOM[roomId]?.decor) : undefined);
  const fur = dyeOf(palette, look.dye).main;
  const backdrop = BACKDROPS[look.backdrop ?? "plain"] ?? BACKDROPS.plain;
  const behind = decor
    ? roomSvg(decor, palette, options.shifts, fur)
    : backdrop.id === "plain"
      ? plainBehind(palette, fur)
      : backdrop.draw(palette);
  const scale = options.small ? IN_ROOM.scale : ON_STAGE.scale;
  const drop = options.small ? IN_ROOM.drop : 0;
  const seated = Boolean(look.seat);
  const shade = palette.mode === "dark" ? "#050a14" : "#3a4658";
  const off = seated ? ON_STAGE.seated : ON_STAGE.standing;
  const near = Math.max(0.5, 1 - (pose.lift ?? 0) / 150);
  const wipe = options.wipe
    ? `<clipPath id="${id}-wipe"><rect x="-260" y="${r1(options.wipe.fromY)}" width="520" height="520"/></clipPath>` +
      group(
        "",
        dollSvg(options.wipe.look, palette, pose),
        `clip-path="url(#${id}-wipe)"`,
      )
    : "";
  return (
    `<clipPath id="${id}"><rect x="-200" y="-200" width="400" height="400" rx="${options.corner ?? 30}"/></clipPath>` +
    group(
      "",
      behind +
        (options.roomFx ?? "") +
        group(
          `translate(0 ${ON_STAGE.ground + drop}) scale(${scale}) translate(0 ${-ON_STAGE.ground})`,
          oval(
            pose.dx ?? 0,
            seated ? 172 : 110,
            (seated ? 104 : 84) * near,
            (seated ? 9 : 11) * near,
            shade,
            0,
            'opacity="0.22"',
          ) +
            group(
              `translate(0 ${off})`,
              dollSvg(look, palette, pose) + wipe + (options.fx ?? ""),
            ),
        ),
      `clip-path="url(#${id})"`,
    )
  );
}

/**
 * Says in words what a look is, for a screen reader and for a picture's
 * caption.
 *
 * @param {Look} look
 * @param {Palette} palette
 * @returns {string}
 */
export function lookWords(look, palette) {
  const worn = /** @type {const} */ (["hat", "glasses", "neck", "face", "seat"])
    .map((slot) => look[slot])
    .filter((wear) => wear !== undefined)
    .map((wear) => ITEM[wear.id].name.toLowerCase());
  const clung = (look.clingers ?? []).map((c) => ITEM[c.id].name.toLowerCase());
  const things = [...worn, ...clung];
  const dye = dyeOf(palette, look.dye).name.toLowerCase();
  const a = /^[aeiou]/.test(dye) ? "An" : "A";
  return `${a} ${dye} fuzzball${things.length ? ", wearing: " + things.join(", ") : ""}.`;
}
