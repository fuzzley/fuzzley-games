import { userEvent } from "@testing-library/user-event";

/** Opens a dialog holding the markup given, and returns it. */
function opened(markup = ""): HTMLDialogElement {
  const dialog = document.createElement("dialog");
  dialog.innerHTML = markup;
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/** Opens a dialog holding the markup given, and returns what took the focus. */
function focusOnOpening(markup: string): Element | null {
  opened(markup);
  return document.activeElement;
}

/** Opens a dialog whose page refuses each Escape it may. */
function refusingEscape(): HTMLDialogElement {
  const dialog = opened("<button>First</button>");
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
  });
  return dialog;
}

describe("installDialogPolyfill", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("focuses the first child the Tab key reaches", () => {
    const focused = focusOnOpening(
      '<h2 tabindex="-1">Title</h2><button>First</button><button>Second</button>',
    );

    expect(focused?.textContent).toBe("First");
  });

  it("focuses what asks for it, even what only a script may focus", () => {
    const focused = focusOnOpening(
      '<button>First</button><h2 tabindex="-1" autofocus>Title</h2>',
    );

    expect(focused?.textContent).toBe("Title");
  });

  it("passes over what asks for the focus but can't take it", () => {
    const focused = focusOnOpening(
      "<p autofocus>Words</p><button>First</button>",
    );

    expect(focused?.textContent).toBe("First");
  });

  it("passes over a disabled control that asks for the focus", () => {
    const focused = focusOnOpening(
      "<button disabled autofocus>Off</button><button>First</button>",
    );

    expect(focused?.textContent).toBe("First");
  });

  it("closes at a second Escape in a row, whatever the page asks", async () => {
    const user = userEvent.setup();
    const dialog = refusingEscape();
    await user.keyboard("a{Escape}");
    expect(dialog.open).toBe(true);

    await user.keyboard("{Escape}");

    expect(dialog.open).toBe(false);
  });

  it("lets the page refuse Escape again once the player has done something else", async () => {
    const user = userEvent.setup();
    const dialog = refusingEscape();
    await user.keyboard("a{Escape}");
    await user.click(dialog);

    await user.keyboard("{Escape}");

    expect(dialog.open).toBe(true);
  });

  it("raises nothing at Escape on a dialog only its page may close", async () => {
    const dialog = opened();
    dialog.setAttribute("closedby", "none");
    const cancels = vi.fn();
    dialog.addEventListener("cancel", cancels);

    await userEvent.setup().keyboard("{Escape}");

    expect(dialog.open).toBe(true);
    expect(cancels).not.toHaveBeenCalled();
  });
});
