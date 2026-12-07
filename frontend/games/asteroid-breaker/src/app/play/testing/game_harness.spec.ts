import { TestBed } from "@angular/core/testing";
import { provideSpecWaves } from "../../../testing/play";
import { GameService } from "../game.service";
import { takenUp } from "./game_harness";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("takenUp()", () => {
  it("throws when the saved game cannot be taken up", () => {
    const game = TestBed.inject(GameService);

    expect(() => takenUp(game, null)).toThrow(
      "The run kept can't be taken up.",
    );
  });
});
