import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { svgCssImageOf } from "@fz/phaser/shapes";
import { resize, watchResizes } from "@fz/phaser/testing";
import { render, screen } from "@testing-library/angular";
import { DROP, TUCK, trimShape, waveShape } from "../../view/art/felt";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { FeltPatchDirective } from "./felt_patch.directive";

/** The radius a spec's patch rounds its corners to, in CSS pixels. */
const CORNER = 12;

/** Holds a felt patch, its corners rounded, as a component's template would. */
@Component({
  imports: [FeltPatchDirective],
  template: `<div appFeltPatch data-testid="patch" style="border-radius: 12px">
    <p>Anything goes</p>
  </div>`,
})
class PatchHostComponent {}

/** Describes a patch rendered: its element, and a function that lays it out at a size. */
interface RenderedPatch {
  readonly patch: HTMLElement;
  readonly layOut: (width: number, height: number) => Promise<void>;
}

/** Renders a patch, the view's parts arrived unless they're still loading. */
async function renderPatch(
  kit: "arrived" | "loading" = "arrived",
): Promise<RenderedPatch> {
  const { fixture } = await render(PatchHostComponent, {
    providers:
      kit === "loading"
        ? [{ provide: LOAD_VIEW_KIT, useValue: () => new Promise(() => null) }]
        : [],
  });
  if (kit === "arrived") await TestBed.inject(ViewKitService).arrived;
  const patch = screen.getByTestId("patch");
  return {
    patch,
    layOut: async (width, height) => {
      resize(patch, width, height);
      await fixture.whenStable();
    },
  };
}

/** Returns what a custom property of an element's own style holds. */
function own(element: HTMLElement, property: string): string {
  return element.style.getPropertyValue(property);
}

describe("FeltPatchDirective", () => {
  watchResizes();

  it("cuts the trim and the wave to the patch as it is laid out, its corners as rounded", async () => {
    const { patch, layOut } = await renderPatch();

    await layOut(300, 124);

    expect([own(patch, "--felt-trim"), own(patch, "--felt-wave")]).toEqual([
      svgCssImageOf(trimShape(300, CORNER)),
      svgCssImageOf(waveShape(300, 124, CORNER)),
    ]);
  });

  it("cuts them again as the patch's size changes", async () => {
    const { patch, layOut } = await renderPatch();
    await layOut(300, 124);

    await layOut(308, 600);

    expect(own(patch, "--felt-wave")).toBe(
      svgCssImageOf(waveShape(308, 600, CORNER)),
    );
  });

  it("shows the trim and the wave once the patch is measured", async () => {
    const { patch, layOut } = await renderPatch();

    await layOut(300, 124);

    expect(patch).toHaveClass("felt-shaped");
  });

  it("shows neither before the patch is measured", async () => {
    const { patch } = await renderPatch();

    expect(patch).not.toHaveClass("felt-shaped");
  });

  it("cuts neither while the view's parts load", async () => {
    const { patch, layOut } = await renderPatch("loading");

    await layOut(300, 124);

    expect(patch).not.toHaveClass("felt-shaped");
  });

  it("hangs the trim as far below the patch as the view draws it", async () => {
    const { patch, layOut } = await renderPatch();

    await layOut(300, 124);

    expect([
      own(patch, "--felt-drop"),
      own(patch, "--felt-trim-height"),
    ]).toEqual([`${String(DROP)}px`, `${String(TUCK + DROP)}px`]);
  });
});
