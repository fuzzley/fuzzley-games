import { changedSpriteFiles, renderSoundSprite } from "@fz/dev/sounds";
import spritemap from "../src/scene/sounds/sounds.json";
import { SOUNDS } from "../src/view/effects/effects";
import { RECIPES, SPRITE_FOLDER } from "./build-sounds.mjs";

describe("the sounds", () => {
  it("are each made by a recipe of the view's name, in its order", () => {
    expect(RECIPES.map(({ name }) => name)).toEqual(SOUNDS);
  });

  it("loop none, as no key is held to hum", () => {
    expect(
      Object.values(spritemap.spritemap).filter(({ loop }) => loop),
    ).toEqual([]);
  });

  it("are what tools/build-sounds.mjs writes now, to the byte", () => {
    const sprite = renderSoundSprite(RECIPES);

    expect(changedSpriteFiles(sprite, SPRITE_FOLDER)).toEqual([]);
  });
});
