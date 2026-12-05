import { TestBed } from "@angular/core/testing";
import { createRandom } from "@fz/core/random";
import { cssHex } from "@fz/phaser/color";
import { FRAME_MS } from "@fz/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { NOW } from "@fz/game-ui/stopwatch";
import type { HostedScene } from "@fz/phaser/host";
import type { Area } from "@fz/phaser/shapes";
import {
  FakePhaserCanvas,
  provideFakePhaserCanvas,
  resize,
  runShownScene,
  watchResizes,
} from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { paintRoles } from "@fz/style/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { ThemeService } from "@fz/ui/theme";
import { userEvent } from "@testing-library/user-event";
import { act, gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { SPOT_IDS, SPOT_NAMES, type SpotId } from "../../rules/catalog/spots";
import { decorWords, spotWords } from "../../rules/house/decor_words";
import { answersTap } from "../../rules/house/decorate";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { lookOf } from "../../testing/looks";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { houseButtonInks } from "../../view/colors/house_button";
import { STAGE_ROLES } from "../../view/colors/palette";
import { ROOM_SIDE } from "../../view/art/room/plan";
import {
  ON_STAGE,
  fuzzballPoint,
  stageLayout,
} from "../../view/stage/stage_layout";
import type { StageLayout } from "../../view/stage/stage_view";
import { ROOM_ART } from "../../view/art/room/room_art";
import { fuzzballDrop } from "../../view/drag/drop";
import { HouseArtService } from "../pictures/house_art.service";
import { LOAD_HOUSE_ART, LOAD_VIEW_KIT } from "../tokens";
import { GameService } from "../play/game.service";
import { ViewKitService } from "../play/view_kit.service";
import { StageComponent } from "./stage.component";

/** The seed of the random Surprise me draws from in a spec's game. */
const SEED = 3;

/** The size the specs lay the stage out at, in CSS pixels: a phone's room for it. */
const ROOM = { width: 366, height: 456 } as const;

/** The time on the clock a spec's game times a hold by, in milliseconds. */
let clockMs = 0;

/** A game in the parlor, its steps for Undo begun afresh. */
const IN_PARLOR: Game = {
  ...gameBegun(NEW_HOUSE),
  place: { kind: "room", room: "parlor", part: "big" },
};

/** A game in the dressing room, the look standing in the parlor as the house has it. */
const STANDING_IN_PARLOR: Game = {
  ...gameBegun(NEW_HOUSE),
  look: lookOf({ backdrop: "room:parlor" }),
};

/** Describes the stage rendered, and what a spec reads of it. */
interface RenderedStage {
  readonly stage: StageComponent;
  readonly host: HTMLElement;
  readonly game: GameService;
  readonly fake: FakePhaserCanvas;
  readonly settle: () => Promise<void>;
}

/** Renders the stage on a fake canvas, the view's parts arrived, Surprise me drawing from a seeded random and a hold timed by the spec's clock, at a phone's room for it unless the canvas is left unmeasured, and the house card loading where a spec says so. */
async function renderStage(
  measured: "measured" | "unmeasured" = "measured",
  houseLoading = false,
): Promise<RenderedStage> {
  clockMs = 0;
  const { fixture } = await render(StageComponent, {
    inputs: { houseLoading },
    providers: [
      provideFakePhaserCanvas(),
      { provide: GAME_RANDOM, useValue: createRandom(SEED) },
      { provide: NOW, useValue: () => clockMs },
    ],
  });
  const host = fixture.nativeElement as HTMLElement;
  if (measured === "measured") resize(host, ROOM.width, ROOM.height);
  await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return {
    stage: fixture.componentInstance,
    host,
    game: TestBed.inject(GameService),
    fake: TestBed.inject(FakePhaserCanvas),
    settle: () => fixture.whenStable(),
  };
}

/** A small room for the stage, in CSS px, where a room's rug is under a finger's tap. */
const SMALL = 200;

/** Returns where a room's spots lie on a stage in a room for it, in CSS px. */
function roomLaidOut(
  width: number,
  height: number,
): Readonly<Record<SpotId, Area>> {
  return stageLayout(viewport(width, height), "room").spots;
}

/** Returns the buttons over a room's spots, in the order they stand in the page. */
function spotButtons(): HTMLElement[] {
  const names = new RegExp(
    `^(${SPOT_IDS.map((spot) => SPOT_NAMES[spot]).join("|")}): `,
  );
  return screen.queryAllByRole("button", { name: names });
}

/** Returns where the stage and its places lie in the specs' room for it, in the dressing room. */
function laidOut(): StageLayout {
  return stageLayout(viewport(ROOM.width, ROOM.height), "dressingRoom");
}

/** Describes a place and a size as a style writes them. */
interface Placed {
  readonly left: string;
  readonly top: string;
  readonly width: string;
  readonly height: string;
}

/** Returns an element's place and size as its style writes them. */
function placeOf(element: HTMLElement): Placed {
  const { left, top, width, height } = element.style;
  return { left, top, width, height };
}

/** Returns an area's place and size, in CSS pixels, as a style writes them. */
function placed({ x, y, width, height }: Area): Placed {
  const px = (value: number): string => `${String(value)}px`;
  return { left: px(x), top: px(y), width: px(width), height: px(height) };
}

/** Returns an element's place and size as its style writes them, in CSS pixels. */
function boxOf(element: HTMLElement): number[] {
  const { left, top, width, height } = placeOf(element);
  return [left, top, width, height].map(Number.parseFloat);
}

/** Matches an area's place and size, as {@link boxOf} reads them, to a hundredth of a pixel, as a style keeps them to a thousandth. */
function near({ x, y, width, height }: Area): unknown[] {
  return [x, y, width, height].map((value): unknown =>
    expect.closeTo(value, 2),
  );
}

/** Returns the point of the specs' stage, in CSS px, so far right of the fuzzball's middle, in its units, standing in the dressing room. */
function besideFuzzball(across: number): readonly [number, number] {
  const { css, fuzzball } = laidOut();
  const perUnit = css.width / ROOM_SIDE;
  return [
    css.x + css.width / 2 + across * ON_STAGE.scale * perUnit,
    css.y + css.height / 2 + fuzzball.standing.y * perUnit,
  ];
}

/** Returns the fuzzball's button. */
function fuzzball(): HTMLElement {
  return screen.getByRole("button", { name: "Fuzzball" });
}

/** The pointer a spec presses the fuzzball with. */
const FINGER = 1;

/** Presses the fuzzball with a pointer, the mouse's main button or a finger, the specs' unless given. */
function pressDown(pointerId = FINGER, button = 0): void {
  fireEvent.pointerDown(fuzzball(), { pointerId, button });
}

/** Returns how many textures the stage's scene has painted its parts into. */
async function texturesHeld(hosted: HostedScene): Promise<number> {
  const { HouseOfLoomScene } = await import("../../scene/house_of_loom_scene");
  if (!(hosted instanceof HouseOfLoomScene))
    throw new Error("Not the stage's scene.");
  return hosted.partTextures.count;
}

/** Presses the fuzzball and lifts the pointer a while later, anywhere on the page. */
function pressFor(heldMs: number): void {
  pressDown();
  clockMs += heldMs;
  fireEvent.pointerUp(window, { pointerId: FINGER });
}

describe("StageComponent", () => {
  // The chunks the stage loads, fetched before the tests, given 30 s: the
  // view's parts, which every render waits for, and the scene's, Phaser
  // with it, which the canvas asks for. The first test to need each
  // fetched it inside its own 5 s.
  beforeAll(async () => {
    await Promise.all([
      import("../play/view_kit"),
      import("../../scene/house_of_loom_scene"),
    ]);
  }, 30_000);

  it("centers the stage's well, and lays no button over it, until the canvas is measured", async () => {
    await renderStage("unmeasured");

    expect([
      document.querySelector(".well")?.classList.contains("centered"),
      screen.getAllByRole("button").map((button) => button.style.cssText),
    ]).toEqual([true, [""]]);
  });

  it("hands the fuzzball the focus as the page loads, so the stage's keys play at once", async () => {
    await renderStage("unmeasured");

    expect(fuzzball()).toHaveFocus();
  });

  it("asks for no house's drawings while a backdrop shows", async () => {
    const load = vi.fn(() => Promise.resolve(ROOM_ART));
    TestBed.configureTestingModule({
      providers: [{ provide: LOAD_HOUSE_ART, useValue: load }],
    });

    await renderStage("unmeasured");

    expect(load).not.toHaveBeenCalled();
  });

  it("takes no drop on the fuzzball until the canvas is measured", async () => {
    const { stage } = await renderStage("unmeasured");

    expect(stage.fuzzballLanding()(...besideFuzzball(0))).toBe(false);
  });

  it("finds no point in the fuzzball's units until the canvas is measured", async () => {
    const { stage } = await renderStage("unmeasured");

    expect(stage.fuzzballPointAt(100, 300)).toBeUndefined();
  });

  describe("on a canvas measured", () => {
    watchResizes();

    it("finds a point of the page in the fuzzball's units, as a thing put on from there flies from", async () => {
      const { stage, host } = await renderStage();
      vi.spyOn(host, "getBoundingClientRect").mockReturnValue(
        new DOMRect(12, 140, ROOM.width, ROOM.height),
      );

      expect(stage.fuzzballPointAt(100, 300)).toEqual(
        fuzzballPoint(laidOut(), 88, 160, false),
      );
    });

    it.each([
      [3, true],
      [0, false],
    ] as const)(
      "takes a drop beside its button on the fur, which reaches there charged to %s: %s",
      async (charge, lands) => {
        const { stage, host, game, settle } = await renderStage();
        game.takeUp({ ...game.game(), look: lookOf({ charge }) });
        await settle();
        vi.spyOn(host, "getBoundingClientRect").mockReturnValue(
          new DOMRect(12, 140, ROOM.width, ROOM.height),
        );
        const [x, y] = besideFuzzball(140);

        expect(stage.fuzzballLanding()(x + 12, y + 140)).toBe(lands);
      },
    );

    it("keeps where the stage lay on the page as a drag asked, for each of its moves", async () => {
      const { stage, host } = await renderStage();
      const read = vi.spyOn(host, "getBoundingClientRect");
      read.mockReturnValue(new DOMRect(12, 140, ROOM.width, ROOM.height));
      const lands = stage.fuzzballLanding();
      read.mockReturnValue(new DOMRect(500, 500, ROOM.width, ROOM.height));
      const [x, y] = besideFuzzball(0);

      expect(lands(x + 12, y + 140)).toBe(true);
    });

    it("finds a point of the page in the units of the fuzzball on its seat", async () => {
      const { stage, game, settle } = await renderStage();
      game.takeUp({ ...game.game(), look: lookOf({ seat: "cushion" }) });
      await settle();

      expect(stage.fuzzballPointAt(100, 300)).toEqual(
        fuzzballPoint(laidOut(), 100, 300, true),
      );
    });

    it("shows the stage on a canvas that hears no keys, mouse or fingers", async () => {
      const { fake } = await renderStage();

      expect(fake.host.options.config?.input).toEqual({
        keyboard: false,
        mouse: false,
        touch: false,
        gamepad: false,
      });
    });

    it("hands the scene the house's drawings, which it draws a room shown behind the fuzzball in", async () => {
      paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
      const { fake, host, game, settle } = await renderStage();
      const run = await runShownScene(fake, host);
      game.takeUp({ ...game.game(), look: lookOf({ backdrop: "room:bath" }) });
      await settle();
      run.advance(FRAME_MS);
      const bare = await texturesHeld(run.scene);

      await vi.waitFor(() => {
        expect(TestBed.inject(HouseArtService).art()).toBe(ROOM_ART);
      }, CHUNK_WAIT);
      run.advance(FRAME_MS);

      expect(await texturesHeld(run.scene)).toBeGreaterThan(bare);
    });

    it("draws the stage once its scene runs", async () => {
      paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
      const { fake, host } = await renderStage();
      const run = await runShownScene(fake, host);

      run.advance(FRAME_MS);

      expect(run.ready).toBe(true);
    });

    it("lays the stage's well where the scene draws the stage, rounded as it is", async () => {
      await renderStage();

      const { css, roundingCss } = laidOut();
      const well = document.querySelector<HTMLElement>(".well");
      expect(
        well && [placeOf(well), Number.parseFloat(well.style.borderRadius)],
      ).toEqual([placed(css), expect.closeTo(roundingCss, 9)]);
    });

    it("lays the fuzzball's button over the fuzzball", async () => {
      const { game } = await renderStage();

      expect(boxOf(fuzzball())).toEqual(
        near(fuzzballDrop(laidOut(), game.game().look).box),
      );
    });

    it("lays the fuzzball's button on the layout's box until the view's parts arrive", async () => {
      const { fixture } = await render(StageComponent, {
        providers: [
          provideFakePhaserCanvas(),
          {
            provide: LOAD_VIEW_KIT,
            useValue: () => new Promise<never>(() => undefined),
          },
        ],
      });

      resize(fixture.nativeElement as HTMLElement, ROOM.width, ROOM.height);
      await fixture.whenStable();

      expect(boxOf(fuzzball())).toEqual(near(laidOut().fuzzballBox));
    });

    it("grows the fuzzball's button over the fur as it stands on end at Frizzy, so a tap on the outer fur lands", async () => {
      const { game, settle } = await renderStage();
      const frizzy = lookOf({ charge: 3 });

      game.takeUp({ ...game.game(), look: frizzy });
      await settle();

      expect(boxOf(fuzzball())).toEqual(
        near(fuzzballDrop(laidOut(), frizzy).box),
      );
    });

    it.each([
      ["Undo", "undo"],
      ["Surprise me", "surprise"],
      ["Restart", "restart"],
      ["House", "house"],
    ] as const)(
      "lays %s at its corner, a finger's size",
      async (name, corner) => {
        await renderStage();

        const { box } = laidOut().corners[corner];
        expect(placeOf(screen.getByRole("button", { name }))).toEqual(
          placed(box),
        );
      },
    );

    it("lays the corner buttons at the wide mock's size on a stage nearer its side", async () => {
      const { host, settle } = await renderStage();

      resize(host, 576, 576);
      await settle();

      expect(
        placeOf(screen.getByRole("button", { name: "Undo" })),
      ).toMatchObject({ width: "48px", height: "48px" });
    });

    it("describes the fuzzball by how its fur is charged in the dressing room, as the design's mock does", async () => {
      await renderStage();

      expect(fuzzball()).toHaveAccessibleDescription(
        "Hold it, or press Enter, to charge its fur.",
      );
    });

    it("describes the fuzzball in a room by what the room holds, where it only hops", async () => {
      const { game, settle } = await renderStage();

      game.takeUp(IN_PARLOR);
      await settle();

      expect(fuzzball()).toHaveAccessibleDescription(
        decorWords("parlor", NEW_HOUSE.parlor),
      );
    });

    describe("a room's spots", () => {
      it("lay a button over each, back to front, named by what it holds", async () => {
        const { game, settle } = await renderStage();

        game.takeUp(IN_PARLOR);
        await settle();

        expect(spotButtons().map((button) => button.ariaLabel)).toEqual(
          SPOT_IDS.map((spot) => spotWords(NEW_HOUSE.parlor, spot)),
        );
      });

      it("lie each over its spot, where the stage lays it", async () => {
        const { game, settle } = await renderStage();

        game.takeUp(IN_PARLOR);
        await settle();

        expect(placeOf(screen.getByRole("button", { name: /^Rug: / }))).toEqual(
          placed(roomLaidOut(ROOM.width, ROOM.height).rug),
        );
      });

      it("grow a spot smaller than a finger's tap to one, about its middle, on a small stage", async () => {
        const { game, host, settle } = await renderStage();
        game.takeUp(IN_PARLOR);

        resize(host, SMALL, SMALL);
        await settle();

        const rug = roomLaidOut(SMALL, SMALL).rug;
        const { top, height } = placeOf(
          screen.getByRole("button", { name: /^Rug: / }),
        );
        expect([
          rug.height < 44,
          Number.parseFloat(height),
          Number.parseFloat(top) + Number.parseFloat(height) / 2,
        ]).toEqual([true, 44, rug.y + rug.height / 2]);
      });

      it("lie under the fuzzball's button, which comes after them", async () => {
        const { game, settle } = await renderStage();

        game.takeUp(IN_PARLOR);
        await settle();

        expect(
          spotButtons().every(
            (button) =>
              (button.compareDocumentPosition(fuzzball()) &
                Node.DOCUMENT_POSITION_FOLLOWING) !==
              0,
          ),
        ).toBe(true);
      });

      it("open a spot's shelf at its button", async () => {
        const { game, settle } = await renderStage();
        game.takeUp(IN_PARLOR);
        await settle();

        await userEvent.click(screen.getByRole("button", { name: /^Rug: / }));

        expect(game.game().place).toEqual({
          kind: "room",
          room: "parlor",
          part: "rug",
        });
      });

      it("are made over at Surprise me", async () => {
        const { game, settle } = await renderStage();
        game.takeUp(IN_PARLOR);
        await settle();

        await userEvent.click(
          screen.getByRole("button", { name: "Surprise me" }),
        );

        expect(game.game().house.parlor).not.toEqual(NEW_HOUSE.parlor);
      });

      it("are emptied at Restart, but for the walls and the floor", async () => {
        const { game, settle } = await renderStage();
        game.takeUp(IN_PARLOR);
        await settle();

        await userEvent.click(screen.getByRole("button", { name: "Restart" }));

        expect(game.game().house.parlor).toEqual({
          walls: NEW_HOUSE.parlor.walls,
          floor: NEW_HOUSE.parlor.floor,
        });
      });

      it("go back a step at Undo, which the room's own steps light", async () => {
        const { game, settle } = await renderStage();
        game.takeUp(IN_PARLOR);
        game.play({ kind: "restart" });
        await settle();
        const undo = screen.getByRole("button", { name: "Undo" });
        const lit = !undo.hasAttribute("aria-disabled");

        await userEvent.click(undo);

        expect([lit, game.game().house.parlor]).toEqual([
          true,
          NEW_HOUSE.parlor,
        ]);
      });

      it("show none in the dressing room over a backdrop of the wardrobe's", async () => {
        await renderStage();

        expect(spotButtons()).toEqual([]);
      });

      it("lay a button in the dressing room over each spot of the room the look stands in whose thing answers a tap", async () => {
        const { game, settle } = await renderStage();

        game.takeUp(STANDING_IN_PARLOR);
        await settle();

        expect(spotButtons().map((button) => button.ariaLabel)).toEqual(
          SPOT_IDS.filter((spot) => answersTap(NEW_HOUSE.parlor, spot)).map(
            (spot) => spotWords(NEW_HOUSE.parlor, spot),
          ),
        );
      });

      it("have a thing of the room the look stands in answer at its button in the dressing room, as its lamp lights", async () => {
        const { game, settle } = await renderStage();
        game.takeUp(STANDING_IN_PARLOR);
        await settle();

        await userEvent.click(
          screen.getByRole("button", { name: /^Corner: / }),
        );

        expect({
          place: game.game().place.kind,
          lamp: game.game().house.parlor.corner,
        }).toEqual({
          place: "dressingRoom",
          lamp: { id: "floorLamp", lit: true },
        });
      });
    });

    describe("Undo", () => {
      it("shows itself dimmed while it has nothing to go back through", async () => {
        await renderStage();

        expect(screen.getByRole("button", { name: "Undo" })).toHaveAttribute(
          "aria-disabled",
          "true",
        );
      });

      it("shows itself whole once it has a step to go back through", async () => {
        const { game, settle } = await renderStage();

        game.play({ kind: "step" });
        await settle();

        expect(
          screen.getByRole("button", { name: "Undo" }),
        ).not.toHaveAttribute("aria-disabled");
      });

      it("goes back a step", async () => {
        const { game, settle } = await renderStage();
        game.play({ kind: "step" });
        await settle();

        await userEvent.click(screen.getByRole("button", { name: "Undo" }));

        expect(game.game().look.charge).toBe(1);
      });
    });

    describe("House", () => {
      it("opens the house card over where the player is", async () => {
        const { game } = await renderStage();

        await userEvent.click(screen.getByRole("button", { name: "House" }));

        expect(game.game().place).toEqual({
          kind: "houseCard",
          over: gameBegun(NEW_HOUSE).place,
        });
      });

      it("is never dimmed, having somewhere to go while Undo has nothing", async () => {
        await renderStage();

        expect([
          screen.getByRole("button", { name: "Undo" }).ariaDisabled,
          screen.getByRole("button", { name: "House" }).ariaDisabled,
        ]).toEqual(["true", null]);
      });

      it.each([
        [true, "true"],
        [false, null],
      ])(
        "shows itself busy while the house card loads: %s",
        async (houseLoading, busy) => {
          await renderStage("measured", houseLoading);

          expect(
            screen
              .getByRole("button", { name: "House" })
              .getAttribute("aria-busy"),
          ).toBe(busy);
        },
      );

      it("wears Liana's berry, its padded edge her berry's shade and its icon white", async () => {
        await renderStage();

        const { face, edge, icon } = houseButtonInks(
          TestBed.inject(ThemeService).mode(),
        );
        const { style } = screen.getByRole("button", { name: "House" });
        expect([
          style.getPropertyValue("--berry"),
          style.getPropertyValue("--berry-edge"),
          style.getPropertyValue("--on-berry"),
        ]).toEqual([cssHex(face), cssHex(edge), cssHex(icon)]);
      });

      it("is the button the house card's opening takes a press on for no going back", async () => {
        const { stage } = await renderStage();

        expect(stage.houseElement()).toBe(
          screen.getByRole("button", { name: "House" }),
        );
      });
    });

    it.each(["Surprise me", "Restart"])(
      "keeps the focus on %s through the moment it plays",
      async (name) => {
        const { game, settle } = await renderStage();
        game.play({ kind: "thing", id: "crown" });
        const button = screen.getByRole("button", { name });
        button.focus();

        await userEvent.keyboard("{Enter}");
        await settle();

        expect(button).toHaveFocus();
      },
    );

    it("keeps the focus on Undo as it goes back its last step", async () => {
      const { game, settle } = await renderStage();
      game.play({ kind: "step" });
      await settle();
      const undo = screen.getByRole("button", { name: "Undo" });
      undo.focus();

      await userEvent.keyboard("{Enter}");
      await settle();

      expect(undo).toHaveFocus();
    });

    it("dresses the fuzzball at random at Surprise me", async () => {
      const { game } = await renderStage();

      await userEvent.click(
        screen.getByRole("button", { name: "Surprise me" }),
      );

      const begun = gameBegun(NEW_HOUSE);
      const rules = tapRulesOf(begun, createRandom(SEED));
      const rolled = act(begun, { kind: "surprise" }, rules)?.game.look;
      expect(game.game().look).toStrictEqual(rolled);
    });

    it("takes everything off at Restart", async () => {
      const { game } = await renderStage();
      game.play({ kind: "thing", id: "crown" });

      await userEvent.click(screen.getByRole("button", { name: "Restart" }));

      expect(game.game().look).toStrictEqual(BARE);
    });

    describe("the fuzzball", () => {
      it("hops at a press short enough to be a tap", async () => {
        const { game } = await renderStage();

        pressFor(100);

        expect([game.game().look.charge, game.moment() !== null]).toEqual([
          1,
          true,
        ]);
      });

      it("charges its fur for a press held, to the level nearest the one it reached", async () => {
        const { game } = await renderStage();

        pressFor(500);

        expect(game.game().look.charge).toBe(2);
      });

      it("leaves its fur as it was where the touch is taken away", async () => {
        const { game } = await renderStage();
        pressDown();
        clockMs += 1000;

        fireEvent.pointerCancel(window, { pointerId: FINGER });

        expect(game.game().look.charge).toBe(1);
      });

      it("is not held by the mouse's other buttons", async () => {
        const { game } = await renderStage();
        pressDown(FINGER, 2);
        clockMs += 1000;

        fireEvent.pointerUp(window, { pointerId: FINGER });

        expect([game.game().look.charge, game.moment()]).toEqual([1, null]);
      });

      it.each([
        ["lifts", "pointerUp"],
        ["is taken away", "pointerCancel"],
      ] as const)("keeps its hold while another finger %s", async (_, end) => {
        const { game } = await renderStage();
        pressDown();
        clockMs += 1000;

        fireEvent[end](window, { pointerId: FINGER + 1 });
        fireEvent.pointerUp(window, { pointerId: FINGER });

        expect(game.game().look.charge).toBe(3);
      });

      it("is held by one finger at a time", async () => {
        const { game } = await renderStage();
        pressDown();
        clockMs += 1000;

        pressDown(FINGER + 1);
        fireEvent.pointerUp(window, { pointerId: FINGER + 1 });

        expect(game.game().look.charge).toBe(1);
      });

      it("is held again once looking away let go of a hold whose finger never lifted", async () => {
        const { game } = await renderStage();
        pressDown();
        clockMs += 500;
        game.lookAway();

        pressDown(FINGER + 1);
        clockMs += 500;
        fireEvent.pointerUp(window, { pointerId: FINGER + 1 });

        expect(game.game().look.charge).toBe(3);
      });

      it("keeps the focus where it is as it is pressed, which a browser that focuses no pressed button would take out of the room", async () => {
        await renderStage();

        const moved = fireEvent.pointerDown(fuzzball(), {
          pointerId: FINGER,
          button: 0,
        });

        expect(moved).toBe(false);
      });

      it("keeps the browser's menu shut at a long press", async () => {
        await renderStage();

        const shown = fireEvent.contextMenu(fuzzball());

        expect(shown).toBe(false);
      });

      it("steps its static up a level at Enter", async () => {
        const { game } = await renderStage();
        fuzzball().focus();

        await userEvent.keyboard("{Enter}");

        expect(game.game().look.charge).toBe(2);
      });

      it("steps its static once for Enter held down", async () => {
        const { game } = await renderStage();
        fuzzball().focus();

        await userEvent.keyboard("{Enter>3/}");

        expect(game.game().look.charge).toBe(2);
      });

      it("plays a mouse's click as the press it was, not a step", async () => {
        const { game } = await renderStage();

        await userEvent.click(fuzzball());

        expect(game.game().look).toStrictEqual(BARE);
      });
    });
  });
});
