import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { svgCssImageOf } from "@fz/phaser/shapes";
import { render, screen } from "@testing-library/angular";
import { weaveShape } from "../../view/art/felt";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { FeltClothDirective } from "./felt_cloth.directive";

/** Holds a cloth, as a component's template would. */
@Component({
  imports: [FeltClothDirective],
  template: `<div appFeltCloth data-testid="cloth"></div>`,
})
class ClothHostComponent {}

/** Renders a cloth, the view's parts arrived unless they're still loading, and returns its element. */
async function renderCloth(
  kit: "arrived" | "loading" = "arrived",
): Promise<HTMLElement> {
  const { fixture } = await render(ClothHostComponent, {
    providers:
      kit === "loading"
        ? [{ provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) }]
        : [],
  });
  if (kit === "arrived") {
    await TestBed.inject(ViewKitService).arrived;
    await fixture.whenStable();
  }
  return screen.getByTestId("cloth");
}

describe("FeltClothDirective", () => {
  it("prints its host with the view's weave, as a mask", async () => {
    const cloth = await renderCloth();

    expect([
      cloth.style.getPropertyValue("--felt-weave"),
      cloth.classList.contains("felt-woven"),
    ]).toEqual([svgCssImageOf(weaveShape()), true]);
  });

  it("prints no weave while the view's parts load", async () => {
    const cloth = await renderCloth("loading");

    expect(cloth).not.toHaveClass("felt-woven");
  });
});
