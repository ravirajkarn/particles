import { describe, expect, it } from "vite-plus/test";
import { deepExtend, drawPolygonShape, hexToRgb, isInModeList } from "./utils.ts";
import { ALPHA_BUCKETS, PARAM, WasmKernel } from "./wasm-bridge.ts";

describe("utils", () => {
  it("parses shorthand and full hex colors", () => {
    expect(hexToRgb("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("03f")).toEqual({ r: 0, g: 51, b: 255 });
    expect(hexToRgb("#b61924")).toEqual({ r: 182, g: 25, b: 36 });
    expect(hexToRgb("invalid")).toBeNull();
  });

  it("deepExtends nested objects without mutating unrelated keys", () => {
    const base = { a: { x: 1, y: 2 }, b: 3 };
    deepExtend(base, { a: { x: 10 }, c: 4 });
    expect(base).toEqual({ a: { x: 10, y: 2 }, b: 3, c: 4 });
  });

  it("matches mode lists", () => {
    expect(isInModeList("grab", "grab")).toBe(true);
    expect(isInModeList("grab", ["repulse", "grab"])).toBe(true);
    expect(isInModeList("bubble", ["repulse", "grab"])).toBe(false);
  });

  it("draws polygon shapes without save/restore/translate/rotate calls", () => {
    const ops: Array<[string, number, number]> = [];
    const mockCtx = {
      beginPath: () => ops.push(["beginPath", 0, 0]),
      moveTo: (x: number, y: number) => ops.push(["moveTo", x, y]),
      lineTo: (x: number, y: number) => ops.push(["lineTo", x, y]),
      save: () => {
        throw new Error("save should not be called");
      },
      restore: () => {
        throw new Error("restore should not be called");
      },
      translate: () => {
        throw new Error("translate should not be called");
      },
      rotate: () => {
        throw new Error("rotate should not be called");
      },
    } as unknown as CanvasRenderingContext2D;

    drawPolygonShape(mockCtx, 10, 20, 30, 3, 2);
    expect(ops[0]).toEqual(["beginPath", 0, 0]);
    expect(ops[1]).toEqual(["moveTo", 10, 20]);
    expect(ops[2][0]).toBe("lineTo");
    expect(ops[2][1]).toBeCloseTo(40, 4);
    expect(ops[2][2]).toBeCloseTo(20, 4);
    expect(ops).toHaveLength(2 + 6);
  });
});

describe("C++ WebAssembly kernel", () => {
  it("steps particle motion and detects spatial-grid links within distance", async () => {
    const kernel = await WasmKernel.create(64);
    kernel.params[PARAM.COUNT] = 3;
    kernel.params[PARAM.CANVAS_W] = 800;
    kernel.params[PARAM.CANVAS_H] = 600;
    kernel.params[PARAM.DT_SCALE] = 1;
    kernel.params[PARAM.MOVE_ENABLE] = 1;
    kernel.params[PARAM.MOVE_SPEED] = 4;
    kernel.params[PARAM.LINK_ENABLE] = 1;
    kernel.params[PARAM.LINK_DIST] = 100;
    kernel.params[PARAM.LINK_OPACITY] = 0.8;

    // Two nearby particles (distance = 50 <= 100) and one far particle (distance > 100)
    kernel.x[0] = 100;
    kernel.y[0] = 100;
    kernel.vx[0] = 1;
    kernel.vy[0] = 0;
    kernel.radius[0] = 4;
    kernel.opacity[0] = 1;

    kernel.x[1] = 150;
    kernel.y[1] = 100;
    kernel.vx[1] = 0;
    kernel.vy[1] = 1;
    kernel.radius[1] = 4;
    kernel.opacity[1] = 1;

    kernel.x[2] = 500;
    kernel.y[2] = 500;
    kernel.vx[2] = 0;
    kernel.vy[2] = 0;
    kernel.radius[2] = 4;
    kernel.opacity[2] = 1;

    kernel.step();

    // Particle 0 moved by vx * (move_speed * 0.5) * dt = 1 * 2 * 1 = +2
    expect(kernel.x[0]).toBeCloseTo(102, 4);
    expect(kernel.y[1]).toBeCloseTo(102, 4);

    // Exactly 1 link between particle 0 and particle 1
    expect(kernel.getLinkCount()).toBe(1);
    let bucketSum = 0;
    for (let b = 0; b < ALPHA_BUCKETS; b++) {
      bucketSum += kernel.bucketCount[b];
    }
    expect(bucketSum).toBe(1);
  });

  it("bounces particles off canvas edges in bounce mode", async () => {
    const kernel = await WasmKernel.create(64);
    kernel.params[PARAM.COUNT] = 1;
    kernel.params[PARAM.CANVAS_W] = 100;
    kernel.params[PARAM.CANVAS_H] = 100;
    kernel.params[PARAM.DT_SCALE] = 1;
    kernel.params[PARAM.MOVE_ENABLE] = 1;
    kernel.params[PARAM.MOVE_SPEED] = 10;
    kernel.params[PARAM.OUT_BOUNCE] = 1;

    kernel.x[0] = 94;
    kernel.y[0] = 50;
    kernel.vx[0] = 2;
    kernel.vy[0] = 0;
    kernel.radius[0] = 5;

    kernel.step();

    expect(kernel.x[0]).toBeCloseTo(95, 4);
    expect(kernel.vx[0]).toBeCloseTo(-2, 4);
  });

  it("preserves active particles when growing Wasm linear memory capacity", async () => {
    const kernel = await WasmKernel.create(256);
    kernel.x[0] = 42.5;
    kernel.y[0] = 84.25;
    kernel.vx[0] = -1.5;

    kernel.ensureCapacity(1024, 1);

    expect(kernel.maxParticles).toBeGreaterThanOrEqual(1024);
    expect(kernel.x[0]).toBeCloseTo(42.5, 4);
    expect(kernel.y[0]).toBeCloseTo(84.25, 4);
    expect(kernel.vx[0]).toBeCloseTo(-1.5, 4);
  });

  it("handles cross-cell links, attract, bounce, and hover modes accurately", async () => {
    const kernel = await WasmKernel.create(64);
    kernel.params[PARAM.COUNT] = 4;
    kernel.params[PARAM.CANVAS_W] = 800;
    kernel.params[PARAM.CANVAS_H] = 600;
    kernel.params[PARAM.DT_SCALE] = 1;
    kernel.params[PARAM.MOVE_ENABLE] = 0;
    kernel.params[PARAM.LINK_ENABLE] = 1;
    kernel.params[PARAM.LINK_DIST] = 100;
    kernel.params[PARAM.LINK_OPACITY] = 1;
    kernel.params[PARAM.ATTRACT_ENABLE] = 1;
    kernel.params[PARAM.ATTRACT_RX] = 1;
    kernel.params[PARAM.ATTRACT_RY] = 1;
    kernel.params[PARAM.BOUNCE_ENABLE] = 1;
    kernel.params[PARAM.MAX_RADIUS] = 10;

    // Pair (0, 1) straddles cell boundary x=100; pair (2, 3) overlaps and bounces
    kernel.x[0] = 95;
    kernel.y[0] = 95;
    kernel.vx[0] = 0;
    kernel.vy[0] = 0;
    kernel.radius[0] = 4;
    kernel.opacity[0] = 0.5;

    kernel.x[1] = 105;
    kernel.y[1] = 105;
    kernel.vx[1] = 0;
    kernel.vy[1] = 0;
    kernel.radius[1] = 4;
    kernel.opacity[1] = 0.5;

    kernel.x[2] = 400;
    kernel.y[2] = 400;
    kernel.vx[2] = 1;
    kernel.vy[2] = -2;
    kernel.radius[2] = 10;
    kernel.opacity[2] = 0.5;

    kernel.x[3] = 405;
    kernel.y[3] = 400;
    kernel.vx[3] = -1;
    kernel.vy[3] = 3;
    kernel.radius[3] = 10;
    kernel.opacity[3] = 0.5;

    // Also exercise hover grab + bubble
    kernel.params[PARAM.HOVER_GRAB] = 1;
    kernel.params[PARAM.GRAB_DIST] = 50;
    kernel.params[PARAM.GRAB_OPACITY] = 0.8;
    kernel.params[PARAM.HOVER_BUBBLE] = 1;
    kernel.params[PARAM.BUBBLE_DIST] = 50;
    kernel.params[PARAM.BUBBLE_SIZE] = 20;
    kernel.params[PARAM.BUBBLE_OPACITY] = 1;
    kernel.params[PARAM.SIZE_BASE] = 4;
    kernel.params[PARAM.OPACITY_BASE] = 0.5;
    kernel.params[PARAM.MOUSE_STATUS] = 1;
    kernel.params[PARAM.MOUSE_X] = 100;
    kernel.params[PARAM.MOUSE_Y] = 100;

    kernel.step();

    // Cross-cell pair (0,1) + overlapping pair (2,3) = 2 links
    expect(kernel.getLinkCount()).toBe(2);
    // Attract pulled 0 and 1 toward each other
    expect(kernel.vx[0]).toBeGreaterThan(0);
    expect(kernel.vx[1]).toBeLessThan(0);
    // Overlapping pair (2,3) attracted by dx*0.001=+-0.005 then bounced velocities
    expect(kernel.vx[2]).toBeCloseTo(-1.005, 3);
    expect(kernel.vx[3]).toBeCloseTo(1.005, 3);
    // Hover grab & bubble affected particles 0 & 1
    expect(kernel.getGrabCount()).toBe(2);
    expect(kernel.radiusBubble[0]).toBeGreaterThan(4);
    expect(kernel.radiusBubble[2]).toBe(-1);

    // Mouse leave resets bubble overrides
    kernel.params[PARAM.MOUSE_STATUS] = 2;
    kernel.step();
    expect(kernel.radiusBubble[0]).toBe(-1);
    expect(kernel.opacityBubble[0]).toBe(-1);
  });
});
