// Liana's House of Loom's sound lab, which its dev server alone serves, at
// sound-lab/ (`@fz/dev/sound-lab`, in vite.config.ts): every sound of the
// sprite the scene plays, beside the design's own take of it, made in the
// page from the design's recipes (tools/sound-lab/design_take.ts), and the
// design's reels of the sounds the game makes, on both.

import { mountSoundLab } from "@fz/dev/sound-lab-page";
import spritemap from "../src/scene/sounds/sprite.json";
import spriteM4a from "../src/scene/sounds/sprite.m4a?url";
import spriteOgg from "../src/scene/sounds/sprite.ogg?url";
import { SOUND_NAMES, type SoundName } from "../src/view/sounds/sounds";
import { designTake, playsOf } from "./sound-lab/design_take";
import { SCENES } from "./sound-lab/scenes";

mountSoundLab<SoundName, SoundName>({
  game: "Liana's House of Loom",
  sprite: { url: [spriteOgg, spriteM4a], spritemap },
  sounds: SOUND_NAMES.filter((name) => name in spritemap.spritemap).map(
    (name) => ({ name, plays: playsOf(name) }),
  ),
  scenes: SCENES,
  before: designTake(),
});
