// Asteroid Breaker's sound lab, which its dev server alone serves, at
// sound-lab/ (`@fz/dev/sound-lab`, in vite.config.ts): the uplift's sprite,
// played by the game's mix or plainly, each sound with its takes, beside the
// sprite the game played before; and scenes as the game plays them, each
// moment's events heard by the view's own `FieldSounds`, beside the same
// moments as the game played them before.

import { type LabSound, mountSoundLab } from "@fz/dev/sound-lab-page";
import spritemap from "../src/scene/sounds/sprite.json";
import spriteM4a from "../src/scene/sounds/sprite.m4a?url";
import spriteOgg from "../src/scene/sounds/sprite.ogg?url";
import {
  SOUNDS,
  SOUND_NAMES,
  type SoundName,
} from "../src/view/effects/audio/sounds";
import {
  BEFORE_PLAYS,
  BEFORE_SOUNDS,
  BEFORE_SPRITE,
  type BeforeName,
} from "./sound-lab/before";
import { PLAYS } from "./sound-lab/plays";
import { SCENES } from "./sound-lab/scenes";

const sounds: readonly LabSound<SoundName>[] = SOUND_NAMES.map((name) => ({
  name,
  plays: PLAYS[name],
}));

const beforeSounds: readonly LabSound<BeforeName>[] = BEFORE_SOUNDS.map(
  (name) => ({ name, plays: BEFORE_PLAYS[name] }),
);

mountSoundLab<SoundName, BeforeName>({
  game: "Asteroid Breaker",
  sprite: { url: [spriteOgg, spriteM4a], spritemap },
  sounds,
  scenes: SCENES,
  mix: SOUNDS,
  before: { sprite: BEFORE_SPRITE, sounds: beforeSounds },
});
