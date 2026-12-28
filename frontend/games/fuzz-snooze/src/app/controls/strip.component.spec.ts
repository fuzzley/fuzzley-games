import { TestBed } from "@angular/core/testing";
import {
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import type { HeldWays, Presses } from "../../view/input/held_ways";
import type { TouchWay } from "../../view/input/touch";
import { SHARED_HELD_WAYS } from "./held_ways";
import { StripComponent } from "./strip.component";

/** Describes what a player asks for: the way held, and what was pressed since the last frame. */
interface Asked {
  readonly side: number;
  readonly presses: Presses;
}

/** What a player who holds nothing and pressed nothing asks for. */
const NOTHING: Asked = {
  side: 0,
  presses: { jolt: false, sparks: false, nudges: 0 },
};

/** Returns what a frame reads the player as asking for. */
function askedOf(held: HeldWays): Asked {
  return { side: held.side, presses: held.takePresses() };
}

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

/** Presses the button that slides you right for so long, by the time each event says it came, with a frame between the two. */
function pressRightFor(heldMs: number, held: HeldWays): void {
  const landing = createEvent.pointerDown(right(), { button: 0 });
  const lifting = createEvent.pointerUp(right());
  Object.defineProperty(landing, "timeStamp", { value: 1000 });
  Object.defineProperty(lifting, "timeStamp", { value: 1000 + heldMs });
  fireEvent(right(), landing);
  held.takePresses();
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

      pressRightFor(200, held);

      expect({ side: held.side, sparks: held.sparks }).toEqual({
        side: 0,
        sparks: false,
      });
    });

    it("asks for nothing more as a finger held there lifts", async () => {
      const { held } = await renderStrip("buttons");

      pressRightFor(200, held);

      expect(askedOf(held)).toEqual(NOTHING);
    });

    it.each([
      ["Slide left", -1],
      ["Slide right", 1],
    ])(
      "nudges you and sends up a spark at Enter on %s",
      async (name, nudges) => {
        const { held } = await renderStrip("buttons");
        screen.getByRole("button", { name }).focus();

        await userEvent.keyboard("{Enter}");

        expect(held.takePresses()).toMatchObject({
          sparks: true,
          nudges,
        });
      },
    );

    it("does as much for a press too short for a finger's, as a screen reader's, though a frame came in it", async () => {
      const { held } = await renderStrip("buttons");

      pressRightFor(1, held);
      fireEvent.click(right(), { detail: 1 });

      expect(held.takePresses()).toMatchObject({ sparks: true, nudges: 1 });
    });

    it("counts such a press once where no frame came in it", async () => {
      const { held } = await renderStrip("buttons");

      landRight();
      fireEvent.pointerUp(right(), { pointerId: 1 });
      fireEvent.click(right(), { detail: 1 });

      expect(held.takePresses()).toMatchObject({ sparks: true, nudges: 1 });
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

      expect(askedOf(held)).toEqual(NOTHING);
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

      expect(askedOf(held)).toEqual(NOTHING);
    });

    it("lets go of a button held as the strip goes", async () => {
      const { held, destroy } = await renderStrip("buttons");
      landRight();

      destroy();

      expect(askedOf(held)).toEqual(NOTHING);
    });
  });
});
