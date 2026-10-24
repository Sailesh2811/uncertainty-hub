import { describe, expect, it } from "vitest";
import { calloutBox, placeCallout, type Box } from "./calloutPlacement";
import { ViewInsets } from "./viewInsets";

const canvas = { width: 1280, height: 800 };
const masthead: Box = { left: 14, top: 14, right: 246, bottom: 98 };
const panel: Box = { left: 900, top: 66, right: 1266, bottom: 786 };
const W = 208;
const H = 60;

describe("placeCallout", () => {
  it("keeps the preferred corner when nothing is in the way", () => {
    expect(placeCallout(600, 400, W, H, canvas, [masthead, panel], { side: "right", vside: "below" })).toEqual({
      side: "right",
      vside: "below",
    });
  });

  it("moves off the masthead rather than covering the way back", () => {
    // A marker just right of the masthead: right-below would clear it, but
    // left-below (what a marker left of centre used to get) would not.
    const p = placeCallout(300, 60, W, H, canvas, [masthead, panel], { side: "left", vside: "below" });
    expect(p).not.toBeNull();
    const box = calloutBox(300, 60, W, H, p!);
    expect(box.left >= masthead.right || box.top >= masthead.bottom).toBe(true);
  });

  it("flips away from the inspector", () => {
    const p = placeCallout(860, 400, W, H, canvas, [masthead, panel], { side: "right", vside: "below" });
    expect(p?.side).toBe("left");
  });

  it("hides the label when the marker is under a panel", () => {
    expect(placeCallout(1000, 400, W, H, canvas, [panel], { side: "right", vside: "below" })).toBeNull();
  });

  it("never places a label past the canvas edge", () => {
    const p = placeCallout(1260, 790, W, H, { width: 1280, height: 800 }, [], { side: "right", vside: "below" });
    expect(p).toEqual({ side: "left", vside: "above" });
  });
});

describe("ViewInsets", () => {
  it("shifts the projection toward the free side, half the difference", () => {
    const insets = new ViewInsets();
    insets.set({ left: 260, right: 400 });
    // Reduced motion is unknown in node, so step until settled.
    for (let i = 0; i < 200 && insets.step(0.05); i += 1);
    const calls: unknown[][] = [];
    const camera = {
      setViewOffset: (...args: unknown[]) => calls.push(args),
      clearViewOffset: () => calls.push(["clear"]),
      updateProjectionMatrix: () => {},
    };
    insets.apply(camera as never, 1280, 800);
    expect(calls[0]).toEqual([1280, 800, 70, 0, 1280, 800]);
  });

  it("ignores an inset that would leave a sliver", () => {
    const insets = new ViewInsets();
    insets.set({ left: 600, right: 600 });
    for (let i = 0; i < 200 && insets.step(0.05); i += 1);
    const calls: unknown[][] = [];
    const camera = {
      setViewOffset: (...args: unknown[]) => calls.push(args),
      clearViewOffset: () => calls.push(["clear"]),
      updateProjectionMatrix: () => {},
    };
    insets.apply(camera as never, 1280, 800);
    expect(calls[0]).toEqual(["clear"]);
  });
});
