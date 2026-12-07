// Liana's House of Loom's sound lab, which its dev server alone serves, at
// sound-lab/ (`gameConfig({ soundLab: true })` in vite.config.ts): every sound of the
// sprite the scene plays and the game's listening reels.

import { mountSoundLab } from "@fz/dev/sound-lab-page";
import spritemap from "../src/scene/sounds/sprite.json";
import spriteM4a from "../src/scene/sounds/sprite.m4a?url";
import spriteOgg from "../src/scene/sounds/sprite.ogg?url";
import { SOUND_NAMES, type SoundName } from "../src/view/sounds/sounds";
import { PLAYS } from "./sound-lab/plays";
import { SCENES } from "./sound-lab/scenes";

mountSoundLab<SoundName>({
  game: "Liana's House of Loom",
  sprite: { url: [spriteOgg, spriteM4a], spritemap },
  sounds: SOUND_NAMES.map((name) => ({ name, plays: PLAYS[name] })),
  scenes: SCENES,
});
