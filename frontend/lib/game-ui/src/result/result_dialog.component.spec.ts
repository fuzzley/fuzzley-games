import { Component, input } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { figures } from "@fz/ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { ResultDialogComponent, type ResultFigure } from "./index";

/** Two figures as a paired card shows them. */
const TWO_FIGURES: readonly ResultFigure[] = [
  { term: "Score", value: "1,250" },
  { term: "Best", value: "2,400" },
];

/** Three figures as a 3-column card shows them. */
const THREE_FIGURES: readonly ResultFigure[] = [
  ...TWO_FIGURES,
  { term: "Length", value: "18" },
];

/** Four figures as a 2-by-2 card shows them. */
const FOUR_FIGURES: readonly ResultFigure[] = [
  { term: "Score", value: "4,560" },
  { term: "Best", value: "9,000" },
  { term: "Cleared", value: "2" },
  { term: "Stars", value: "5" },
];

/** Configures the test host around `<fz-result-dialog>`. */
interface RenderOptions {
  readonly open?: boolean;
  readonly title?: string;
  readonly subtitle?: string | null;
  readonly badges?: readonly string[];
  readonly description?: string | null;
  readonly icon?: IconName | null;
  readonly figures?: readonly ResultFigure[];
  readonly dismissible?: boolean;
  readonly closeLabel?: string | null;
  readonly body?: string | null;
}

/** Hosts `<fz-result-dialog>` with projected body and action buttons. */
@Component({
  selector: "fz-test-result-host",
  imports: [ResultDialogComponent],
  template: `
    <fz-result-dialog
      [open]="open()"
      [title]="title()"
      [subtitle]="subtitle()"
      [badges]="badges()"
      [description]="description()"
      [icon]="icon()"
      [figures]="figures()"
      [dismissible]="dismissible()"
      [closeLabel]="closeLabel()"
      (closed)="closed()"
      (enter)="entered()"
    >
      @if (body(); as text) {
        <p fzResultBody>{{ text }}</p>
      }
      <button fzResultActions type="button" (click)="restarted()">
        New game
      </button>
      <button fzResultActions type="button" (click)="closed()">Close</button>
    </fz-result-dialog>
  `,
})
class ResultHostComponent {
  readonly open = input(true);
  readonly title = input("Game over");
  readonly subtitle = input<string | null>(null);
  readonly badges = input<readonly string[]>([]);
  readonly description = input<string | null>(null);
  readonly icon = input<IconName | null>(null);
  readonly figures = input<readonly ResultFigure[]>(THREE_FIGURES);
  readonly dismissible = input(true);
  readonly closeLabel = input<string | null>(null);
  readonly body = input<string | null>(null);
  readonly closed = vi.fn();
  readonly entered = vi.fn();
  readonly restarted = vi.fn();
}

/** What a spec gets back from rendering `<fz-result-dialog>`. */
interface RenderedResult {
  readonly fixture: ComponentFixture<ResultHostComponent>;
  readonly host: ResultHostComponent;
  readonly user: UserEvent;
}

/** Renders the result dialog host with the given options. */
async function renderResult(
  options: RenderOptions = {},
): Promise<RenderedResult> {
  const { fixture } = await render(ResultHostComponent, { inputs: options });
  await fixture.whenStable();
  return { fixture, host: fixture.componentInstance, user: userEvent.setup() };
}

/** Returns the card's heading, which receives initial focus. */
function heading(): HTMLElement {
  return screen.getByRole("heading", { level: 2 });
}

describe("ResultDialogComponent", () => {
  it("stays shut when open is false", async () => {
    await renderResult({ open: false });

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("opens as an alertdialog named by its title", async () => {
    await renderResult({ title: "Field cleared!" });

    const dialog = screen.getByRole("alertdialog", { name: "Field cleared!" });
    expect(
      within(dialog).getByRole("heading", { level: 2, name: "Field cleared!" }),
    ).toBeVisible();
  });

  it("focuses the heading rather than an action button on open", async () => {
    await renderResult();

    expect(heading()).toHaveFocus();
    expect(screen.getByRole("button", { name: "New game" })).not.toHaveFocus();
  });

  it("ignores Space on open so a held key from play cannot trigger restart", async () => {
    const { host, user } = await renderResult();

    await user.keyboard(" ");

    expect(host.restarted).not.toHaveBeenCalled();
    expect(host.entered).not.toHaveBeenCalled();
    expect(host.closed).not.toHaveBeenCalled();
  });

  it("ignores releasing a Space key that was held before the dialog opened", async () => {
    const user = userEvent.setup();
    await user.keyboard("{ >}");
    const { host } = await renderResult();

    await user.keyboard("{/ }");

    expect(host.restarted).not.toHaveBeenCalled();
    expect(host.entered).not.toHaveBeenCalled();
  });

  it("emits enter on a fresh unmodified Enter press while the heading is focused", async () => {
    const { host, user } = await renderResult();

    await user.keyboard("{Enter}");

    expect(host.entered).toHaveBeenCalledOnce();
  });

  it("ignores repeated Enter presses held from before the dialog opened", async () => {
    const { host } = await renderResult();

    fireEvent.keyDown(heading(), { key: "Enter", repeat: true });

    expect(host.entered).not.toHaveBeenCalled();
  });

  it.each([
    ["Control", "{Control>}{Enter}{/Control}"],
    ["Shift", "{Shift>}{Enter}{/Shift}"],
  ])("ignores %s+Enter on the heading", async (_, keys) => {
    const { host, user } = await renderResult();

    await user.keyboard(keys);

    expect(host.entered).not.toHaveBeenCalled();
  });

  it("activates a focused action button on Enter without emitting heading enter", async () => {
    const { host, user } = await renderResult();
    screen.getByRole("button", { name: "New game" }).focus();

    await user.keyboard("{Enter}");

    expect(host.restarted).toHaveBeenCalledOnce();
    expect(host.entered).not.toHaveBeenCalled();
  });

  it("describes the dialog by subtitle when given", async () => {
    await renderResult({ subtitle: "Lost on level 3, Gravel" });

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Lost on level 3, Gravel",
    );
  });

  it.each([null, ""])(
    "omits aria-describedby when subtitle is %s and no description is given",
    async (subtitle) => {
      await renderResult({ subtitle, description: "" });

      expect(screen.getByRole("alertdialog")).not.toHaveAttribute(
        "aria-describedby",
      );
    },
  );

  it("prefers hidden description over subtitle for aria-describedby", async () => {
    await renderResult({
      subtitle: "Wave 12, Normal speed",
      description: "Wave 12, Normal speed. Score 1,250. New best.",
    });

    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
      "Wave 12, Normal speed. Score 1,250. New best.",
    );
    expect(screen.getByText("Wave 12, Normal speed")).toBeVisible();
    expect(
      screen.getByText("Wave 12, Normal speed. Score 1,250. New best."),
    ).not.toBeVisible();
  });

  it("renders accent badges beside the subtitle", async () => {
    await renderResult({
      subtitle: "Wave 30",
      badges: ["New best", "All 30 waves cleared!"],
    });

    expect(screen.getByText("New best")).toBeVisible();
    expect(screen.getByText("All 30 waves cleared!")).toBeVisible();
  });

  it("renders accent badges even when no subtitle is given", async () => {
    await renderResult({ subtitle: null, badges: ["New best!"] });

    expect(screen.getByText("New best!")).toBeVisible();
  });

  it("renders the icon when provided", async () => {
    const { fixture } = await renderResult({ icon: "trophy" });

    const icon = fixture.debugElement.query(By.directive(IconComponent));
    expect((icon.componentInstance as IconComponent).name()).toBe("trophy");
  });

  it("omits the icon when icon is null", async () => {
    await renderResult({ icon: null });

    expect(document.querySelector("fz-icon")).toBeNull();
  });

  it("renders figures as a description list and keeps three figures unpaired", async () => {
    await renderResult({ figures: THREE_FIGURES });

    expect(figures()).toEqual([
      ["Score", "1,250"],
      ["Best", "2,400"],
      ["Length", "18"],
    ]);
    expect(screen.getByText("Score").closest("dl")).not.toHaveClass("paired");
  });

  it.each([
    ["two", TWO_FIGURES],
    ["four", FOUR_FIGURES],
  ])("marks %s figures as paired for a two-column grid", async (_, list) => {
    await renderResult({ figures: list });

    expect(figures()).toEqual(list.map(({ term, value }) => [term, value]));
    expect(screen.getByText("Score").closest("dl")).toHaveClass("paired");
  });

  it("omits the figures list when no figures are given", async () => {
    await renderResult({ figures: [] });

    expect(document.querySelector("dl")).toBeNull();
  });

  it("projects fzResultBody content", async () => {
    await renderResult({ body: "Solved with 2 hints, so no best time." });

    expect(
      screen.getByText("Solved with 2 hints, so no best time."),
    ).toBeVisible();
  });

  it("projects fzResultActions content", async () => {
    const { host, user } = await renderResult();

    await user.click(screen.getByRole("button", { name: "New game" }));

    expect(host.restarted).toHaveBeenCalledOnce();
  });

  it("asks to close on Escape by default", async () => {
    const { host, user } = await renderResult();

    await user.keyboard("{Escape}");

    expect(host.closed).toHaveBeenCalledOnce();
  });

  it("stays open on a backdrop click", async () => {
    const { host, user } = await renderResult();

    // A backdrop click targets the <dialog> element itself.
    await user.click(screen.getByRole("alertdialog"));

    expect(host.closed).not.toHaveBeenCalled();
  });

  it("refuses Escape when dismissible is false", async () => {
    const { host, user } = await renderResult({ dismissible: false });

    await user.keyboard("{Escape}");

    expect(host.closed).not.toHaveBeenCalled();
  });

  it("renders a corner close button when closeLabel is set", async () => {
    const { host, user } = await renderResult({
      closeLabel: "Close and look at the field",
    });

    await user.click(
      screen.getByRole("button", { name: "Close and look at the field" }),
    );

    expect(host.closed).toHaveBeenCalledOnce();
  });

  it("places the corner close button after projected actions in tab order", async () => {
    await renderResult({ closeLabel: "Close and look at the field" });

    const buttons = screen.getAllByRole("button");
    expect(buttons.at(-1)).toBe(
      screen.getByRole("button", { name: "Close and look at the field" }),
    );
  });

  it.each([null, ""])(
    "omits the corner close button when closeLabel is %s",
    async (closeLabel) => {
      await renderResult({ closeLabel });

      expect(
        screen
          .getAllByRole("button")
          .map((button) => button.textContent.trim()),
      ).toEqual(["New game", "Close"]);
    },
  );

  it("assigns distinct description ids to multiple result dialogs on one page", async () => {
    await render(
      `<fz-result-dialog [open]="true" title="First" subtitle="One" />
       <fz-result-dialog [open]="true" title="Second" subtitle="Two" />`,
      { imports: [ResultDialogComponent] },
    );

    const dialogs = screen.getAllByRole("alertdialog");
    expect(dialogs[0]).toHaveAccessibleDescription("One");
    expect(dialogs[1]).toHaveAccessibleDescription("Two");
    expect(dialogs[0]?.getAttribute("aria-describedby")).not.toBe(
      dialogs[1]?.getAttribute("aria-describedby"),
    );
  });
});
