import { SheetTimers } from "./sheet_timers";

describe("SheetTimers", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs each function once its while has passed", () => {
    const timers = new SheetTimers();
    const ran: string[] = [];
    timers.after(200, () => ran.push("later"));
    timers.after(100, () => ran.push("sooner"));

    vi.advanceTimersByTime(150);

    expect(ran).toEqual(["sooner"]);
  });

  it("runs a function whose while has passed already at once", () => {
    const timers = new SheetTimers();
    const ran: string[] = [];
    timers.after(-50, () => ran.push("now"));

    vi.advanceTimersByTime(0);

    expect(ran).toEqual(["now"]);
  });

  it("runs none it has cleared", () => {
    const timers = new SheetTimers();
    const ran: string[] = [];
    timers.after(100, () => ran.push("cleared"));

    timers.clear();
    vi.advanceTimersByTime(200);

    expect(ran).toEqual([]);
  });
});
