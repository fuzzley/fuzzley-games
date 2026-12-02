import { guestSet, requestSets } from "./front_door_sets";

describe("requestSets", () => {
  it("lists the 4 sets of requests by name, in the order they are played", () => {
    expect(requestSets({}).map((set) => set.name)).toEqual([
      "Opening day",
      "Static",
      "Picky customers",
      "The Fuzz Ball",
    ]);
  });

  it("numbers the requests 1 to 36 through the sets, 9 to a set", () => {
    expect(
      requestSets({}).map((set) => set.visits.map((visit) => visit.number)),
    ).toEqual([
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      [10, 11, 12, 13, 14, 15, 16, 17, 18],
      [19, 20, 21, 22, 23, 24, 25, 26, 27],
      [28, 29, 30, 31, 32, 33, 34, 35, 36],
    ]);
  });

  it("reads each request by the word for one, keyed as the game keeps it", () => {
    const [first] = requestSets({});

    expect([first?.visitWord, first?.visits[0]?.id]).toEqual([
      "Request",
      "request:first-customer",
    ]);
  });

  it("notes the stars each set has given of the most it can", () => {
    const sets = requestSets({
      "request:first-customer": 3,
      "request:beach-day": 2,
    });

    expect(sets.map((set) => set.note)).toEqual([
      "5 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
      "0 of 27 stars",
    ]);
  });

  it("opens the first request, and each after one with a star, through the sets", () => {
    const sets = requestSets({
      "request:first-customer": 1,
      "request:beach-day": 1,
    });

    const open = sets
      .flatMap((set) => set.visits)
      .filter((visit) => visit.open)
      .map((visit) => [visit.number, visit.stars]);

    expect(open).toEqual([
      [1, 1],
      [2, 1],
      [3, 0],
    ]);
  });
});

describe("guestSet", () => {
  it("lists the house guests, numbered 1 to 6", () => {
    const set = guestSet({});

    expect([set.name, set.visits.map((visit) => visit.number)]).toEqual([
      "House guests",
      [1, 2, 3, 4, 5, 6],
    ]);
  });

  it("reads each guest by the word for one, keyed as the game keeps it", () => {
    const set = guestSet({});

    expect([set.visitWord, set.visits[0]?.id]).toEqual([
      "Guest",
      "guest:first-guest",
    ]);
  });

  it("notes the stars the guests have given of the most they can, apart from the requests'", () => {
    const set = guestSet({
      "request:first-customer": 3,
      "guest:first-guest": 2,
      "guest:tea-for-two": 1,
    });

    expect(set.note).toBe("3 of 18 stars");
  });

  it("opens the first guest, and each after one with a star", () => {
    const set = guestSet({
      "request:first-customer": 1,
      "guest:first-guest": 2,
    });

    expect(
      set.visits
        .filter((visit) => visit.open)
        .map((visit) => [visit.number, visit.stars]),
    ).toEqual([
      [1, 2],
      [2, 0],
    ]);
  });
});
