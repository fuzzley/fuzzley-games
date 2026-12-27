import { Component, signal } from "@angular/core";
import {
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { ThumbButtonDirective } from "./thumb_button.directive";

@Component({
  imports: [ThumbButtonDirective],
  template: `
    <button
      type="button"
      appThumbButton
      [able]="able()"
      (handBack)="heard.push('handBack')"
      (landed)="heard.push('landed')"
      (lifted)="heard.push('lifted'); heldMs.push($event)"
      (clicked)="heard.push('clicked')"
    >
      Jolt
    </button>
  `,
})
class ThumbButtonHostComponent {
  readonly able = signal(true);
  /** What the button said, in order. */
  readonly heard: string[] = [];
  /** How long each finger or mouse was there as it lifted, in order. */
  readonly heldMs: number[] = [];
}

/** Tells the button of a finger, by its id, at a time in milliseconds. */
function touch(
  button: HTMLElement,
  kind: "pointerDown" | "pointerUp" | "pointerCancel",
  { finger = 1, at = 0 }: { readonly finger?: number; readonly at?: number },
): void {
  const event = createEvent[kind](button, { button: 0, pointerId: finger });
  Object.defineProperty(event, "timeStamp", { value: at });
  fireEvent(button, event);
}

/** Renders a button to play by, and returns it with what it says. */
async function renderButton(
  able = true,
): Promise<{ button: HTMLElement; heard: string[]; heldMs: number[] }> {
  const { fixture } = await render(ThumbButtonHostComponent);
  fixture.componentInstance.able.set(able);
  fixture.detectChanges();
  return {
    button: screen.getByRole("button"),
    heard: fixture.componentInstance.heard,
    heldMs: fixture.componentInstance.heldMs,
  };
}

describe("ThumbButtonDirective", () => {
  it("acts as a finger lands, and once more as it lifts", async () => {
    const { button, heard } = await renderButton();

    await userEvent.pointer([
      { keys: "[TouchA>]", target: button },
      { keys: "[/TouchA]", target: button },
    ]);

    expect(heard).toEqual(["handBack", "landed", "lifted"]);
  });

  it("acts as a mouse slides off, which lets go of it", async () => {
    const { button, heard } = await renderButton();

    await userEvent.pointer([
      { keys: "[MouseLeft>]", target: button },
      { target: document.body },
    ]);

    expect(heard).toEqual(["handBack", "landed", "lifted"]);
  });

  it("says how long a finger was there as it lifts", async () => {
    const { button, heldMs } = await renderButton();

    touch(button, "pointerDown", { at: 1000 });
    touch(button, "pointerUp", { at: 1250 });

    expect(heldMs).toEqual([250]);
  });

  it("lets go of a finger the browser takes over", async () => {
    const { button, heard } = await renderButton();

    touch(button, "pointerDown", {});
    touch(button, "pointerCancel", {});

    expect(heard).toEqual(["handBack", "landed", "lifted"]);
  });

  it("holds on for the finger that landed first, whatever a second does", async () => {
    const { button, heard, heldMs } = await renderButton();
    touch(button, "pointerDown", { finger: 1, at: 1000 });
    touch(button, "pointerDown", { finger: 2, at: 1100 });
    touch(button, "pointerUp", { finger: 2, at: 1200 });
    const whileFirstStays = [...heard];

    touch(button, "pointerUp", { finger: 1, at: 1300 });

    expect({ whileFirstStays, heldMs }).toEqual({
      whileFirstStays: ["handBack", "landed", "handBack"],
      heldMs: [300],
    });
  });

  it("leaves the focus where it was as a finger or a mouse lands", async () => {
    const { button } = await renderButton();

    const unprevented = fireEvent.pointerDown(button, { button: 0 });

    expect(unprevented).toBe(false);
  });

  it.each(["{Enter}", " "])(
    "acts at a press of %o, keeping the focus",
    async (key) => {
      const { button, heard } = await renderButton();
      button.focus();

      await userEvent.keyboard(key);

      expect({ heard, focused: document.activeElement }).toEqual({
        heard: ["clicked"],
        focused: button,
      });
    },
  );

  it("acts once at Enter held down", async () => {
    const { button, heard } = await renderButton();
    button.focus();

    await userEvent.keyboard("{Enter>3/}");

    expect(heard).toEqual(["clicked"]);
  });

  it("keeps its keys from the board around it", async () => {
    const { button } = await renderButton();
    const heard = vi.fn();
    document.addEventListener("keydown", heard);
    onTestFinished(() => {
      document.removeEventListener("keydown", heard);
    });
    button.focus();

    await userEvent.keyboard(" ");

    expect(heard).not.toHaveBeenCalled();
  });

  it("passes over a mouse's other buttons", async () => {
    const { button, heard } = await renderButton();

    await userEvent.pointer({ keys: "[MouseRight]", target: button });

    expect(heard).toEqual([]);
  });

  describe("dim", () => {
    it("says so, and can still be reached", async () => {
      const { button } = await renderButton(false);

      expect({
        dim: button.getAttribute("aria-disabled"),
        disabled: button.hasAttribute("disabled"),
      }).toEqual({ dim: "true", disabled: false });
    });

    it("only hands the board the focus as a finger lands", async () => {
      const { button, heard } = await renderButton(false);

      await userEvent.pointer({ keys: "[TouchA]", target: button });

      expect(heard).toEqual(["handBack"]);
    });

    it("does nothing at a press from the keyboard", async () => {
      const { button, heard } = await renderButton(false);
      button.focus();

      await userEvent.keyboard("{Enter}");

      expect(heard).toEqual([]);
    });
  });
});
