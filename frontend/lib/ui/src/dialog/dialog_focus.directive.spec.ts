import { Component, input, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { DialogComponent } from "./dialog.component";
import { DialogFocusDirective } from "./dialog_focus.directive";

/** Projects a heading carrying `fzDialogFocus` inside `@if` in a nested component. */
@Component({
  selector: "fz-test-nested-card",
  imports: [DialogFocusDirective],
  template: `
    <button type="button">First</button>
    @if (shown()) {
      <h2 fzDialogFocus tabindex="-1">Nested heading</h2>
    }
  `,
})
class NestedCardComponent {
  readonly shown = input(true);
}

/** Projects an unconditional heading whose `fzDialogFocus` binding comes from its host. */
@Component({
  selector: "fz-test-bound-nested-card",
  imports: [DialogFocusDirective],
  template: `
    <button type="button">First</button>
    <h2 [fzDialogFocus]="wantFocus()" tabindex="-1">Nested bound</h2>
  `,
})
class BoundNestedCardComponent {
  readonly wantFocus = input.required<boolean>();
}

/** Hosts a dialog whose heading takes initial focus via `fzDialogFocus`. */
@Component({
  selector: "fz-test-heading-focus-host",
  imports: [DialogComponent, DialogFocusDirective],
  template: `
    <button type="button" (click)="open.set(true)">Open</button>
    <fz-dialog [open]="open()" (closed)="open.set(false)">
      <button type="button">Close</button>
      @if (showHeading()) {
        <h2 [fzDialogFocus]="focusHeading()" tabindex="-1">You won</h2>
      }
      <button type="button" (click)="open.set(false)">Done</button>
    </fz-dialog>
  `,
})
class HeadingFocusHostComponent {
  readonly open = signal(false);
  readonly showHeading = signal(true);
  readonly focusHeading = signal(true);
}

/** Hosts a dialog that starts open with a conditional `fzDialogFocus` button. */
@Component({
  selector: "fz-test-initially-open-host",
  imports: [DialogComponent, DialogFocusDirective],
  template: `
    <fz-dialog [open]="true">
      <button type="button">First</button>
      <button type="button" [fzDialogFocus]="wantFocus()">Primary</button>
    </fz-dialog>
  `,
})
class InitiallyOpenHostComponent {
  readonly wantFocus = signal(true);
}

/** Hosts a dialog whose `fzDialogFocus` lives inside a nested child component. */
@Component({
  selector: "fz-test-nested-focus-host",
  imports: [DialogComponent, NestedCardComponent],
  template: `
    <button type="button" (click)="open.set(true)">Open</button>
    <fz-dialog [open]="open()" (closed)="open.set(false)">
      <fz-test-nested-card [shown]="open()" />
    </fz-dialog>
  `,
})
class NestedFocusHostComponent {
  readonly open = signal(false);
}

/** Starts a dialog open around a nested child that opts out of `fzDialogFocus`. */
@Component({
  selector: "fz-test-bound-nested-open-host",
  imports: [DialogComponent, BoundNestedCardComponent],
  template: `
    <fz-dialog [open]="true">
      <fz-test-bound-nested-card [wantFocus]="false" />
    </fz-dialog>
  `,
})
class BoundNestedOpenHostComponent {}

/** Hosts a dialog with unfocusable, disabled, and ordered `fzDialogFocus` targets. */
@Component({
  selector: "fz-test-order-focus-host",
  imports: [DialogComponent, DialogFocusDirective],
  template: `
    <button type="button" (click)="open.set(true)">Open</button>
    <fz-dialog [open]="open()" (closed)="open.set(false)">
      <button type="button">Default</button>
      <p fzDialogFocus>Not focusable</p>
      <button type="button" disabled fzDialogFocus>Disabled</button>
      @if (showEarlier()) {
        <button type="button" fzDialogFocus>Earlier</button>
      }
      <button type="button" fzDialogFocus>Later</button>
    </fz-dialog>
  `,
})
class OrderFocusHostComponent {
  readonly open = signal(false);
  readonly showEarlier = signal(false);
}

/** Hosts a nested `<fz-dialog>` inside another to verify target scoping. */
@Component({
  selector: "fz-test-nested-dialogs-host",
  imports: [DialogComponent, DialogFocusDirective],
  template: `
    <button type="button" (click)="outerOpen.set(true)">Open outer</button>
    <fz-dialog [open]="outerOpen()" (closed)="outerOpen.set(false)">
      <button type="button">Outer default</button>
      <button type="button" (click)="innerOpen.set(true)">Open inner</button>
      <fz-dialog [open]="innerOpen()" (closed)="innerOpen.set(false)">
        <button type="button">Inner default</button>
        <button type="button" fzDialogFocus>Inner target</button>
      </fz-dialog>
    </fz-dialog>
  `,
})
class NestedDialogsHostComponent {
  readonly outerOpen = signal(false);
  readonly innerOpen = signal(false);
}

/** Places `fzDialogFocus` outside any `<fz-dialog>`. */
@Component({
  selector: "fz-test-standalone-focus-host",
  imports: [DialogFocusDirective],
  template: `<button type="button" fzDialogFocus>Standalone</button>`,
})
class StandaloneFocusHostComponent {}

describe("DialogFocusDirective", () => {
  it("focuses a heading marked with fzDialogFocus when its dialog opens", async () => {
    await render(HeadingFocusHostComponent);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByRole("heading", { name: "You won" })).toHaveFocus();
  });

  it("restores focus to the trigger when the dialog closes", async () => {
    await render(HeadingFocusHostComponent);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Open" }));

    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  it("refocuses the target when the dialog closes and reopens", async () => {
    await render(HeadingFocusHostComponent);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByRole("heading", { name: "You won" })).toHaveFocus();
  });

  it("focuses a target inside a dialog that starts open", async () => {
    await render(InitiallyOpenHostComponent);

    expect(screen.getByRole("button", { name: "Primary" })).toHaveFocus();
  });

  it("focuses a target mounted by @if inside a nested child component on open", async () => {
    await render(NestedFocusHostComponent);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(
      screen.getByRole("heading", { name: "Nested heading" }),
    ).toHaveFocus();
  });

  it("respects a nested child's false [fzDialogFocus] when the dialog starts open", async () => {
    await render(BoundNestedOpenHostComponent);

    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
  });

  it("falls back to the dialog's default focus when fzDialogFocus is false", async () => {
    const { fixture } = await render(HeadingFocusHostComponent);
    fixture.componentInstance.focusHeading.set(false);
    await fixture.whenStable();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("does not steal focus when the condition turns true while the dialog is already open", async () => {
    const { fixture } = await render(InitiallyOpenHostComponent, {
      componentProperties: { wantFocus: signal(false) },
    });

    fixture.componentInstance.wantFocus.set(true);
    await fixture.whenStable();

    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
  });

  it("skips disabled and unfocusable targets and picks the first focusable active one in document order", async () => {
    const { fixture } = await render(OrderFocusHostComponent);
    const user = userEvent.setup();
    // Mount "Earlier" after "Later" so registration order differs from DOM order.
    fixture.componentInstance.showEarlier.set(true);
    await fixture.whenStable();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByRole("button", { name: "Earlier" })).toHaveFocus();
  });

  it("unregisters a target when its host view is destroyed before opening", async () => {
    const { fixture } = await render(HeadingFocusHostComponent);
    const user = userEvent.setup();
    const heading = screen.getByRole("heading", {
      name: "You won",
      hidden: true,
    });
    const focusSpy = vi.spyOn(heading, "focus");
    fixture.componentInstance.showHeading.set(false);
    await fixture.whenStable();

    await user.click(screen.getByRole("button", { name: "Open" }));

    expect(focusSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("scopes focus targets to their nearest enclosing dialog", async () => {
    await render(NestedDialogsHostComponent);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Open outer" }));

    expect(screen.getByRole("button", { name: "Outer default" })).toHaveFocus();
  });

  it("focuses a nested dialog's own target when the nested dialog opens", async () => {
    await render(NestedDialogsHostComponent);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Open outer" }));

    await user.click(screen.getByRole("button", { name: "Open inner" }));

    expect(screen.getByRole("button", { name: "Inner target" })).toHaveFocus();
  });

  it("does nothing when placed outside a dialog", async () => {
    await render(StandaloneFocusHostComponent);

    expect(
      screen.getByRole("button", { name: "Standalone" }),
    ).not.toHaveFocus();
  });
});
