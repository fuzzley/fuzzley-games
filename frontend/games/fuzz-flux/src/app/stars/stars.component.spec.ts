import type { ComponentFixture } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { render } from "@testing-library/angular";
import { StarsComponent } from "./stars.component";

/** Describes a star as the row shows it: the icon it draws, and whether it is marked lit. */
interface StarShown {
  readonly icon: IconName;
  readonly lit: boolean;
}

/** A star lit. */
const LIT: StarShown = { icon: "star", lit: true };

/** A star not lit. */
const OUT: StarShown = { icon: "star-outline", lit: false };

/** Returns each star as the row shows it, in order. */
function starsShown(fixture: ComponentFixture<StarsComponent>): StarShown[] {
  return fixture.debugElement
    .queryAll(By.directive(IconComponent))
    .map((star) => ({
      icon: star.injector.get(IconComponent).name(),
      lit: star.classes["lit"] === true,
    }));
}

describe("StarsComponent", () => {
  it.each([
    [0, [OUT, OUT, OUT]],
    [2, [LIT, LIT, OUT]],
    [3, [LIT, LIT, LIT]],
  ])(
    "shows each of the most stars a level earns, the first %i lit",
    async (lit, shown) => {
      const { fixture } = await render(StarsComponent, { inputs: { lit } });

      expect(starsShown(fixture)).toEqual(shown);
    },
  );

  it("puts a star out in the star's own element, so it eases out", async () => {
    const { fixture } = await render(StarsComponent, { inputs: { lit: 3 } });
    const last = document.querySelector("fz-icon:last-child");

    fixture.componentRef.setInput("lit", 2);
    fixture.detectChanges();

    expect(starsShown(fixture)).toEqual([LIT, LIT, OUT]);
    expect(document.querySelector("fz-icon:last-child")).toBe(last);
  });
});
