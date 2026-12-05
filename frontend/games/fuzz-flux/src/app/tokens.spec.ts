import { TestBed } from "@angular/core/testing";
import { ELEMENT_RULES, WIND_RULE } from "../rules/elements/element_rules";
import { LEVELS } from "../rules/levels/levels";
import { DebugMenuComponent } from "./debug/debug_menu.component";
import { LOAD_DEBUG_MENU } from "./debug/load_debug_menu";
import { HelpComponent } from "./help/help.component";
import { LOAD_HELP } from "./help/load_help";
import { GAME_LEVELS, GAME_RULES } from "./tokens";

describe("the game's tokens", () => {
  it("play the game's levels", () => {
    expect(TestBed.inject(GAME_LEVELS)).toBe(LEVELS);
  });

  it("play each move by the game's own elements and wind", () => {
    expect(TestBed.inject(GAME_RULES)).toEqual({
      elements: ELEMENT_RULES,
      wind: WIND_RULE,
    });
  });

  it("load the debug menu, but in specs", async () => {
    await expect(TestBed.inject(LOAD_DEBUG_MENU)()).resolves.toBe(
      DebugMenuComponent,
    );
  });

  it("load How to play, but in specs", async () => {
    await expect(TestBed.inject(LOAD_HELP)()).resolves.toBe(HelpComponent);
  });
});
