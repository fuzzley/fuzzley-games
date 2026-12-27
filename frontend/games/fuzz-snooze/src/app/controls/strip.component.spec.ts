import { TestBed } from "@angular/core/testing";
import {
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import type { HeldWays } from "../../view/input/held_ways";
import type { TouchWay } from "../../view/input/touch";
import { SHARED_HELD_WAYS } from "./held_ways";
import { StripComponent } from "./strip.component";

/** What a spec gets back from rendering the strip. */
interface RenderedStrip {
  readonly held: HeldWays;
  readonly handBack: ReturnType<typeof vi.fn>;
  readonly change: (inputs: {
    readonly way?: TouchWay;
    readonly inPlay?: boolean;
  }) => void;
  readonly destroy: () => void;
}

/** Renders the strip for a way to slide by touch. */
async function renderStrip(
  way: TouchWay,
  inPlay = true,
): Promise<RenderedStrip> {
  const handBack = vi.fn();
  const { fixture } = await render(StripComponent, {
    inputs: { way, inPlay },
    on: { handBack },
  });
  return {
    held: TestBed.inject(SHARED_HELD_WAYS),
    handBack,
    change: (inputs) => {
      for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
      }
      TestBed.tick();
    },
    destroy: () => {
      fixture.destroy();
    },
  };
}

/** Returns the button that slides you right. */
function right(): HTMLElement {
  return screen.getByRole("button", { name: "Slide right" });
}

/** Lands a finger, by its id, on the button that slides you right. */
function landRight(finger = 1): void {
  fireEvent.pointerDown(right(), { button: 0, pointerId: finger });
}

/** Presses the button that slides you right for so long, by the time each event says it came, which is no time apart in a spec. */
function pressRightFor(heldMs: number): void {
  const landing = createEvent.pointerDown(right(), { button: 0 });
  const lifting = createEvent.pointerUp(right());
  Object.defineProperty(landing, "timeStamp", { value: 1000 });
  Object.defineProperty(lifting, "timeStamp", { value: 1000 + heldMs });
  fireEvent(right(), landing);
  fireEvent(right(), lifting);
}

describe("StripComponent", () => {
  it.each([
    ["drag", "Drag to slide"],
    ["tap", "Tap where to go"],
  ] as const)(
    "says what a finger does on it, and leaves it to the board: %s",
    async (way, words) => {
      await renderStrip(way);

      expect({
        words: screen.getByRole("paragraph").textContent.trim(),
        buttons: screen.queryAllByRole("button").length,
      }).toEqual({ words, buttons: 0 });
    },
  );

  describe("with the buttons", () => {
    it.each([
      ["Slide left", -1],
      ["Slide right", 1],
    ])(
      "slides you while a finger holds %s, sending up sparks",
      async (name, side) => {
        const { held } = await renderStrip("buttons");

        fireEvent.pointerDown(screen.getByRole("button", { name }), {
          button: 0,
        });

        expect({ side: held.side, sparks: held.sparks }).toEqual({
          side,
          sparks: true,
        });
      },
    );

    it("stops as the finger lifts", async () => {
      const { held } = await renderStrip("buttons");

      pressRightFor(200);

      expect({ side: held.side, sparks: held.sparks }).toEqual({
        side: 0,
        sparks: false,
      });
    });

    it("slides you no step more for a finger held there", async () => {
      const { held } = await renderStrip("buttons");

      pressRightFor(200);

      expect(held.takeNudges()).toBe(0);
    });

    it.each([
      ["Slide left", -1],
      ["Slide right", 1],
    ])("slides you a step at Enter on %s", async (name, step) => {
      const { held } = await renderStrip("buttons");
      screen.getByRole("button", { name }).focus();

      await userEvent.keyboard("{Enter}");

      expect(held.takeNudges()).toBe(step);
    });

    it("slides you a step for a press too short for the game to see, as a screen reader's", async () => {
      const { held } = await renderStrip("buttons");

      pressRightFor(1);
      fireEvent.click(right(), { detail: 1 });

      expect({ side: held.side, step: held.takeNudges() }).toEqual({
        side: 0,
        step: 1,
      });
    });

    it("hands the board the focus as a finger lands", async () => {
      const { handBack } = await renderStrip("buttons");

      landRight();

      expect(handBack).toHaveBeenCalledOnce();
    });

    it("is dim while the game takes no steering, as under a card", async () => {
      await renderStrip("buttons", false);

      expect(right()).toHaveAttribute("aria-disabled", "true");
    });

    it("lets go of a button held as the game stops", async () => {
      const { held, change } = await renderStrip("buttons");
      landRight();

      change({ inPlay: false });

      expect(held.side).toBe(0);
    });

    it("hears the next finger once the game goes on, though the last one's lift was lost", async () => {
      const { held, change } = await renderStrip("buttons");
      landRight(1);
      change({ inPlay: false });
      change({ inPlay: true });

      landRight(2);

      expect(held.side).toBe(1);
    });

    it("lets go of a button held as the buttons go", async () => {
      const { held, change } = await renderStrip("buttons");
      landRight();

      change({ way: "drag" });

      expect(held.side).toBe(0);
    });

    it("lets go of a button held as the strip goes", async () => {
      const { held, destroy } = await renderStrip("buttons");
      landRight();

      destroy();

      expect(held.side).toBe(0);
    });
  });
});
