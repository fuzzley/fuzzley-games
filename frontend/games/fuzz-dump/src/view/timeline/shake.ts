// A shake: every fuzzball of the pile stands on end, wide-eyed, while the
// board rattles at its widest; then each that tumbles lets go at a moment
// of its own and drops straight down into the first gap under it, turning
// as it goes; and the rows that fill clear as one wave, what they cut
// loose falling.

import { hashShareOf } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { type Beats, groupFallMsOf } from "../../rules/beats/beats";
import type { ShakeRecord } from "../../rules/game/records";
import { PINNED_TIMING } from "../../rules/timing";
import type { Tray } from "../../rules/tray/tray";
import { playClear } from "./clear";
import type { Draft } from "./draft";
import { fallDown, playFalls } from "./fall";
import { land } from "./landing";

/** Salts the draw of when a tumbling fuzzball lets go. */
const LET_GO_SALT = 0x6c657467;

/** Salts the draw of which way a tumbling fuzzball turns. */
const WAY_SALT = 0x77617973;

/** Salts the draw of how high a tumble's sound plays. */
const RUNG_SALT = 0x72756e67;

/**
 * Plays a shake into a draft, by its beats, every fuzzball of the pile
 * standing on end until the rattle is over: those the record moves, and
 * the rest where the tray, as the shake found it or left it, has them.
 */
export function playShake(
  draft: Draft,
  record: ShakeRecord,
  beats: Beats,
  tray: Tray,
): void {
  const { feel } = draft;
  const { rattleMs, letGoWithinMs } = PINNED_TIMING;
  // Each fuzzball's track begins where it stood before the shake: one that
  // tumbled where its fall starts, one that the rows took or that settled
  // after them where it stood once the pile had tumbled, and the rest
  // where the tray has them still.
  const pile = [
    ...record.falls.flatMap(({ cells }) => cells),
    ...record.cleared,
    ...record.settle.flatMap(({ cells }) => cells),
  ].map((placed) => draft.trackOf(placed));
  for (const track of new Set([...pile, ...draft.trackEach(tray)])) {
    draft.key(track, "lift", { atMs: 0, ms: 0, to: 1, easing: "linear" });
    draft.face(track, 0, "eep");
    draft.key(track, "lift", {
      atMs: rattleMs,
      ms: 0,
      to: 0,
      easing: "linear",
    });
    draft.face(track, rattleMs, "rest");
  }
  draft.shake(0, feel.shakeCssPx, rattleMs);
  record.falls.forEach(({ cells, by }, index) => {
    const ms = groupFallMsOf(by);
    let landedMs = 0;
    for (const placed of cells) {
      const { id } = placed.cell;
      const track = draft.trackOf(placed);
      const letGoMs =
        rattleMs + hashShareOf(id, by, index, LET_GO_SALT) * letGoWithinMs;
      const way = hashShareOf(id, by, index, WAY_SALT) < 0.5 ? -1 : 1;
      const landMs = letGoMs + ms;
      draft.key(track, "turn", {
        atMs: letGoMs,
        ms: 0,
        to: way * feel.tumbleTurnPerRow * by,
        easing: "linear",
      });
      draft.key(track, "turn", { atMs: letGoMs, ms, to: 0, easing: "linear" });
      fallDown(draft, track, { fromMs: letGoMs, landMs }, by);
      land(draft, track, landMs, feel.fallWeight);
      landedMs = Math.max(landedMs, landMs);
    }
    draft.endAt(landedMs);
    const { id } = itemAt(cells, 0).cell;
    tumbleCue(draft, landedMs, index, hashShareOf(id, by, index, RUNG_SALT));
  });
  beats.waves.forEach((waveBeats) => {
    playClear(draft, record, 0, waveBeats);
    playFalls(draft, record.settle, waveBeats.falls);
  });
}

/**
 * Cues the sound of a fall of a shake as it lands, by its place among the
 * shake's falls: each of the first few, then every so many more quietly,
 * a share drawn for it picking its rung.
 */
function tumbleCue(
  draft: Draft,
  atMs: number,
  index: number,
  share: number,
): void {
  const { feel } = draft;
  const rung = 1 + Math.floor(share * feel.tumbleRungs);
  if (index < feel.loudTumbles) {
    draft.cue({ atMs, sound: "tumble", rung, gain: feel.tumbleGain });
  } else if (index % feel.quietTumbleEvery === 0) {
    draft.cue({ atMs, sound: "tumble", rung, gain: feel.quietTumbleGain });
  }
}
