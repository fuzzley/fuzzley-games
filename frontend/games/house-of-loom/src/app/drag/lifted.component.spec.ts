import { TestBed } from "@angular/core/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { SettingsService } from "../play/settings.service";
import { ViewKitService } from "../play/view_kit.service";
import { LiftedComponent } from "./lifted.component";
import { LIFT_CSS_PX, TileDragService } from "./tile_drag.service";

/** The address of the spec's tile's picture. */
const PICTURE = "data:image/png;base64,AA==";

/** Where the fuzzball lies on the spec's page: right of this, a drop lands on it. */
const FUZZBALL_LEFT = 300;

/** Describes the lifted picture rendered, and how a spec settles it. */
interface Rendered {
  readonly settle: () => Promise<void>;
}

/**
 * Renders the lifted picture over a tile 40 CSS px a side at 10 across
 * and 20 down, the view's parts loaded and the game played at full motion,
 * and presses the tile there with a finger, which a spec moves.
 */
async function renderLifted(): Promise<Rendered> {
  const { fixture } = await render(LiftedComponent);
  await TestBed.inject(ViewKitService).arrived;
  TestBed.inject(SettingsService).update({ lessMotion: false });
  const picture = document.createElement("img");
  picture.src = PICTURE;
  vi.spyOn(picture, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, 20, 40, 40),
  );
  TestBed.inject(TileDragService).begin(
    new PointerEvent("pointerdown", { pointerId: 1, clientX: 30, clientY: 40 }),
    picture,
    {
      landing: () => (x) => x > FUZZBALL_LEFT,
      wear: () => undefined,
      scrolls: false,
    },
  );
  return { settle: () => fixture.whenStable() };
}

/** Moves the spec's finger to a point of the page. */
function moveTo(x: number, y: number): void {
  fireEvent.pointerMove(window, { pointerId: 1, clientX: x, clientY: y });
}

/** Returns the picture lifted, as the page shows it. */
function lifted(): HTMLElement {
  return screen.getByRole("presentation");
}

describe("LiftedComponent", () => {
  it("shows nothing while no picture is lifted", async () => {
    const { settle } = await renderLifted();

    moveTo(30 + LIFT_CSS_PX, 40);
    await settle();

    expect(screen.queryByRole("presentation")).not.toBeInTheDocument();
  });

  it("shows the tile's picture lifted, as large as the tile shows it, its middle on the pointer", async () => {
    const { settle } = await renderLifted();

    moveTo(130, 140);
    await settle();

    expect([
      lifted().getAttribute("src"),
      lifted().style.width,
      lifted().style.height,
      lifted().style.translate,
    ]).toEqual([PICTURE, "40px", "40px", "110px 120px"]);
  });

  it("marks the picture over the fuzzball, where it grows", async () => {
    const { settle } = await renderLifted();

    moveTo(FUZZBALL_LEFT + 10, 140);
    await settle();

    expect(lifted()).toHaveAttribute("data-over", "true");
  });

  it("flies the picture home to its tile, over the time a thing taken off flies home in", async () => {
    const { settle } = await renderLifted();
    const { FEEL } = await TestBed.inject(ViewKitService).arrived;
    moveTo(130, 140);

    fireEvent.pointerUp(window, { pointerId: 1, clientX: 130, clientY: 140 });
    await settle();

    expect([
      lifted().classList.contains("home"),
      lifted().style.translate,
      lifted().style.getPropertyValue("--home-ms"),
    ]).toEqual([true, "10px 20px", `${String(FEEL.flyBackMs)}ms`]);
  });
});
