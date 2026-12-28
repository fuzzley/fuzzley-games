import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { SHARED_HELD_WAYS } from "./held_ways";
import { JoltComponent } from "./jolt.component";

/** Renders Jolt with some of your static built, and counts its hand-backs. */
async function renderJolt(
  charge: number,
  inPlay = true,
): Promise<{ handBack: ReturnType<typeof vi.fn> }> {
  const handBack = vi.fn();
  await render(JoltComponent, { inputs: { charge, inPlay }, on: { handBack } });
  return { handBack };
}

/** Returns the button, whatever its name says of your static. */
function jolt(): HTMLElement {
  return screen.getByRole("button", { name: /^Jolt/ });
}

describe("JoltComponent", () => {
  it("is named for how much static you have, dim until it is full", async () => {
    await renderJolt(40);

    expect(
      screen.getByRole("button", { name: "Jolt, static 40%" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("is ready once your static is full", async () => {
    await renderJolt(100);

    expect(screen.getByRole("button", { name: "Jolt ready" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
  });

  it("isn't while the game takes no steering, as under a card", async () => {
    await renderJolt(100, false);

    expect(
      screen.getByRole("button", { name: "Jolt, static 100%" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("fills its meter as far as your static goes", async () => {
    await renderJolt(40);

    // The meter is only drawn: the name says how much.
    expect(jolt().querySelector(".static")).toHaveStyle({ width: "40%" });
  });

  it.each([
    [99, "fz-button-secondary"],
    [100, "fz-button-warning"],
  ])("wears its tone at %s%% of your static: %s", async (charge, tone) => {
    await renderJolt(charge);

    expect(jolt()).toHaveClass(tone);
  });

  it("asks for a jolt as a finger lands, and hands the board the focus", async () => {
    const { handBack } = await renderJolt(100);

    await userEvent.pointer({ keys: "[TouchA>]", target: jolt() });

    expect({
      asked: TestBed.inject(SHARED_HELD_WAYS).takePresses().jolt,
      handedBack: handBack.mock.calls.length,
    }).toEqual({ asked: true, handedBack: 1 });
  });

  it("asks for a jolt at Enter", async () => {
    await renderJolt(100);
    jolt().focus();

    await userEvent.keyboard("{Enter}");

    expect(TestBed.inject(SHARED_HELD_WAYS).takePresses().jolt).toBe(true);
  });

  it("asks for none while dim", async () => {
    await renderJolt(99);

    await userEvent.click(jolt());

    expect(TestBed.inject(SHARED_HELD_WAYS).takePresses().jolt).toBe(false);
  });
});
