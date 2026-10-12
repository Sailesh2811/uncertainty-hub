import { test } from "vitest";
import assert from "node:assert/strict";
import { poissonPmf, countDistributions, optimalThreshold, detectionError } from "../detection";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("Poisson pmf sums to 1 and matches a hand value", () => {
  let s = 0;
  for (let k = 0; k < 80; k += 1) s += poissonPmf(k, 12);
  close(s, 1, 1e-12);
  close(poissonPmf(2, 3), (9 / 2) * Math.exp(-3), 1e-12);
});

const pmt = { detector: "pmt" as const, brightRate: 80e3, darkRate: 400, time: 300e-6, darkToBright: 0, brightToDark: 0 };

test("with no pumping the overlap error equals the Poisson tails", () => {
  const d = countDistributions(pmt, 120);
  const thr = 3; // declare bright if counts > thr
  let dark = 0;
  let bright = 0;
  for (let n = 0; n <= 120; n += 1) {
    if (n > thr) dark += d.dark[n]!;
    else bright += d.bright[n]!;
  }
  const e = detectionError(pmt, thr);
  close(e.darkMisread, dark, 1e-9);
  close(e.brightMisread, bright, 1e-9);
});

test("the optimal threshold sits between the two means and beats its neighbours", () => {
  const best = optimalThreshold(pmt);
  assert.ok(best > pmt.darkRate * pmt.time && best < pmt.brightRate * pmt.time);
  const err = (t: number) => detectionError(pmt, t).average;
  assert.ok(err(best) <= err(best - 1) + 1e-15);
  assert.ok(err(best) <= err(best + 1) + 1e-15);
});

test("depumping during detection raises the error of the dark state", () => {
  const clean = detectionError(pmt, 3).darkMisread;
  const pumped = detectionError({ ...pmt, darkToBright: 300 }, 3).darkMisread;
  assert.ok(pumped > 5 * clean);
});

test("brighter ions or longer windows lower the error until pumping takes over", () => {
  const short = detectionError({ ...pmt, time: 50e-6 }, optimalThreshold({ ...pmt, time: 50e-6 })).average;
  const long = detectionError({ ...pmt, time: 300e-6 }, optimalThreshold(pmt)).average;
  assert.ok(long < short);
});

test("an EMCCD pays an excess-noise penalty relative to a PMT at the same counts", () => {
  const cam = { ...pmt, detector: "emccd" as const, readNoise: 0.2 };
  const e1 = detectionError(pmt, optimalThreshold(pmt)).average;
  const e2 = detectionError(cam, optimalThreshold(cam)).average;
  assert.ok(e2 >= e1);
});

test("distributions are normalised", () => {
  for (const cfg of [pmt, { ...pmt, darkToBright: 200, brightToDark: 50 }, { ...pmt, detector: "emccd" as const, readNoise: 0.2 }]) {
    const d = countDistributions(cfg, 160);
    close(d.bright.reduce((a, b) => a + b, 0), 1, 1e-6);
    close(d.dark.reduce((a, b) => a + b, 0), 1, 1e-6);
  }
});
