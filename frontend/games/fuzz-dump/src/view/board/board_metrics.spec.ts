import { viewport } from "@fz/phaser/testing/pure";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { boardMetrics } from "./board_metrics";

describe("boardMetrics", () => {
  it("makes the square and the wall whole device pixels at an odd pixel ratio", () => {
    const metrics = boardMetrics(viewport(517, 517, 2.625));

    expect(
      [metrics.cell, metrics.x, metrics.y, metrics.frame].every((n) =>
        Number.isInteger(n),
      ),
    ).toBe(true);
  });

  it("fits the tallest board the canvas holds, with its wall", () => {
    const metrics = boardMetrics(viewport(400, 300, 1));

    // 300 less two walls of 2 leaves 296: 16 rows of 18.
    expect({
      square: metrics.cell,
      width: metrics.width,
      height: metrics.height,
    }).toEqual({ square: 18, width: 18 * COLUMNS, height: 18 * ROWS });
  });

  it("fits the widest board a narrow canvas holds, with its wall", () => {
    const metrics = boardMetrics(viewport(100, 600, 1));

    // 100 less two walls of 2 leaves 96: 8 columns of 12.
    expect(metrics.cell).toBe(12);
  });

  it("centers the board", () => {
    const metrics = boardMetrics(viewport(400, 300, 1));

    expect([metrics.x, metrics.y]).toEqual([128, 6]);
  });

  it("keeps clear of the chrome", () => {
    const metrics = boardMetrics(
      viewport(400, 400, 1, { top: 100, right: 0, bottom: 0, left: 0 }),
    );

    expect(metrics.y).toBeGreaterThanOrEqual(100);
  });

  it("gives the board in CSS pixels", () => {
    const metrics = boardMetrics(viewport(400, 300, 2));

    expect(metrics.css).toEqual({
      x: metrics.x / 2,
      y: metrics.y / 2,
      width: metrics.width / 2,
      height: metrics.height / 2,
    });
  });
});
