import { pageTimeout, painted } from "./painted";

/** Hands a picture over as the setup's canvas does, on a task of the page's own timer, which a few promises ask for, as a picture taken sets them going; returns whether it has been handed over. */
function handedOverAfter(promises: number): () => boolean {
  let handed = false;
  let asked: Promise<void> = Promise.resolve();
  for (let promise = 1; promise < promises; promise++) {
    asked = asked.then(() => undefined);
  }
  void asked.then(() => {
    pageTimeout(() => {
      handed = true;
    });
  });
  return () => handed;
}

describe("painted", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits for a picture the promises a picture taken set going hand over, the clock standing still", async () => {
    const handed = handedOverAfter(5);
    const before = Date.now();

    await painted();

    expect([handed(), Date.now() - before]).toEqual([true, 0]);
  });

  it("waits for no picture asked for only on a task after, as one waiting on the house's drawings is", async () => {
    let handed = false;
    pageTimeout(() => {
      pageTimeout(() => {
        pageTimeout(() => {
          handed = true;
        });
      });
    });

    await painted();

    expect(handed).toBe(false);
  });
});
