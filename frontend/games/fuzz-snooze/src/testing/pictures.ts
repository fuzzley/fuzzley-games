// Pictures of the fuzzballs as the scene hands them to the shell, for the
// shell's specs, each a `data:` URL that names its atlas frame, as no
// canvas draws one in a spec.

import { recordOf } from "@fz/core/records";
import { SLEEPER_KINDS } from "../rules/flocks/kinds";
import { PICTURE_FRAMES, type Pictures } from "../view/art/pictures";

/** Returns a picture of a frame, as a `data:` URL holding its name. */
function pictureOf(frame: string): string {
  return `data:text/plain,${frame}`;
}

/** A picture of each frame `PICTURE_FRAMES` names. */
export const PICTURES: Pictures = {
  sleepers: recordOf(SLEEPER_KINDS, (kind) =>
    pictureOf(PICTURE_FRAMES.sleepers[kind]),
  ),
  you: pictureOf(PICTURE_FRAMES.you),
};
