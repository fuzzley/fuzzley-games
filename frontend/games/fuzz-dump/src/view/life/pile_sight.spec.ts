import { shownGame } from "../../rules/game/shown";
import { SCENES, type SceneName, gameOfScene } from "../../testing/scenes";
import { type PileSight, sightOf } from "./pile_sight";
import { SPEC_LIFE } from "./testing/spec_life";

/** Returns what the fuzzballs at rest see of the pile on one of the design's boards, as its page set it up. */
function sightOn(name: SceneName): PileSight {
  return sightOf(shownGame(gameOfScene(name)).tray, SPEC_LIFE);
}

describe("sightOf()", () => {
  it("finds the gap of each row 1 short of full, as the design's looking board has them", () => {
    const { gaps } = sightOn("looking");

    expect([...gaps].map(([y, x]) => ({ x, y }))).toEqual(
      SCENES.looking.says.gaps,
    );
  });

  it("has as many top rows as the feel says worry, the pile near the rim", () => {
    const { worriedTo } = sightOn("near-the-rim");

    expect(worriedTo).toBe(5);
  });

  it("has no row worry where the pile stands lower", () => {
    const { worriedTo } = sightOn("looking");

    expect(worriedTo).toBeNull();
  });
});
