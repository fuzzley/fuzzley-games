import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { LessMotionSettingComponent } from "./less_motion_setting.component";

/** The line a game projects under the box, in its own words. */
const LINE =
  "Stops the shaking. If your device is set to reduce motion, this starts on.";

/** Renders the setting as a game's drawer shows it, Less motion on or off, and returns the list each change it emits is kept in. */
async function renderSetting(on: boolean): Promise<boolean[]> {
  const changes: boolean[] = [];
  await render(
    `<fz-less-motion-setting [on]="on" (changed)="changes.push($event)">
      ${LINE}
    </fz-less-motion-setting>`,
    {
      imports: [LessMotionSettingComponent],
      componentProperties: { on, changes },
    },
  );
  return changes;
}

/** Returns the setting's box. */
function box(): HTMLElement {
  return screen.getByRole("checkbox", { name: "Less motion" });
}

describe("LessMotionSettingComponent", () => {
  it("is a box named Less motion, described by the game's line", async () => {
    await renderSetting(false);

    expect(box()).toHaveAccessibleDescription(LINE);
  });

  it.each([true, false])(
    "checks the box as Less motion is on: %s",
    async (on) => {
      await renderSetting(on);

      expect(box()).toHaveProperty("checked", on);
    },
  );

  it.each([
    [false, true],
    [true, false],
  ])(
    "emits, for a box checked %s, %s as the player clicks it",
    async (on, changed) => {
      const changes = await renderSetting(on);

      await userEvent.click(box());

      expect(changes).toEqual([changed]);
    },
  );

  it("describes each box on a page by its own line", async () => {
    await render(
      `<fz-less-motion-setting [on]="false">The first.</fz-less-motion-setting>
      <fz-less-motion-setting [on]="false">The second.</fz-less-motion-setting>`,
      { imports: [LessMotionSettingComponent] },
    );

    expect(screen.getAllByRole("checkbox", { name: "Less motion" })).toEqual([
      expect.toHaveAccessibleDescription("The first.") as unknown,
      expect.toHaveAccessibleDescription("The second.") as unknown,
    ]);
  });
});
