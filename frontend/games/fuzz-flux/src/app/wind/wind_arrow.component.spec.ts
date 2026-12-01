import { TestBed } from "@angular/core/testing";
import { type RenderResult, render } from "@testing-library/angular";
import type { Wind } from "../../rules/board/board";
import { SettingsService } from "../settings/settings.service";
import { WindArrowComponent } from "./wind_arrow.component";

/** Renders the arrow of a wind that blows a way: its `container` is the arrow's own element. */
function renderArrow(blows: Wind): Promise<RenderResult<WindArrowComponent>> {
  return render(WindArrowComponent, { inputs: { blows } });
}

/** Sets Less motion as the player would, and has a rendered arrow take it up. */
function setLessMotion(
  { fixture }: RenderResult<WindArrowComponent>,
  lessMotion: boolean,
): void {
  TestBed.inject(SettingsService).update({ lessMotion });
  fixture.detectChanges();
}

describe("WindArrowComponent", () => {
  it.each([
    ["down", "0deg"],
    ["right", "-90deg"],
    ["up", "-180deg"],
    ["left", "90deg"],
  ] as const)(
    "turns its arrow, which points down, the way a wind blowing %s blows",
    async (blows, rotate) => {
      const { container: arrow } = await renderArrow(blows);

      expect(arrow).toHaveStyle({ rotate });
    },
  );

  it("turns the short way round as the wind turns, a quarter at a time", async () => {
    const { fixture, container: arrow } = await renderArrow("left");
    const turns: string[] = [];

    for (const blows of ["down", "right", "up", "left"] as const) {
      fixture.componentRef.setInput("blows", blows);
      fixture.detectChanges();
      turns.push(arrow.style.getPropertyValue("rotate"));
    }

    expect(turns).toEqual(["0deg", "-90deg", "-180deg", "-270deg"]);
  });

  it("lets its lines of wind drift with Less motion off", async () => {
    const rendered = await renderArrow("down");

    setLessMotion(rendered, false);

    expect(rendered.container).toHaveClass("drifting");
  });

  it("holds its lines of wind still with Less motion on", async () => {
    const rendered = await renderArrow("down");

    setLessMotion(rendered, true);

    expect(rendered.container).not.toHaveClass("drifting");
  });
});
