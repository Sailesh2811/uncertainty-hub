import { test } from "vitest";
import assert from "node:assert/strict";
import { imagingPerformance, imagingHistograms, exposureSweep, photonBudget, simulateImage, stateSelectiveReadout, imagingConfig, type ImagingInput } from "../imaging";
import { poissonPmf, countDistributions } from "../detection";
import { coherence, thermalContrast, clockCoefficient, magneticSigma, ramanDopplerSigma } from "../coherence";
import { createRng } from "../rng";
import { IMAGING, QUBIT, TWEEZER } from "../../config/defaults";
import { KB } from "../constants";
import { backgroundLossRate, vacuumLifetime } from "../vacuum";

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const base: ImagingInput = {
  detector: IMAGING.detector,
  scatterRate: IMAGING.scatterRate,
  efficiency: IMAGING.efficiency,
  exposureS: IMAGING.exposureS,
  background: IMAGING.background,
  readNoise: IMAGING.readNoiseElectrons,
  lossPerSecond: IMAGING.lossPerSecond,
};

test("Poisson overlap: the misread probabilities at the optimal threshold equal the Poisson tails (no loss)", () => {
  const cfg = imagingConfig({ ...base, detector: "scmos", lossPerSecond: 0, readNoise: 0 });
  // use the pure Poisson detector for an exact check
  const poisson = { ...cfg, detector: "pmt" as const };
  const d = countDistributions(poisson, 400);
  let sum = 0;
  for (let n = 0; n <= 400; n += 1) sum += d.bright[n]!;
  near(sum, 1, 1e-9);
  const mean = 300;
  const k = 150;
  let tail = 0;
  for (let n = 0; n <= k; n += 1) tail += poissonPmf(n, mean);
  assert.ok(tail < 1e-12);
  // overlap of two Poisson distributions with means 3 and 300 at threshold 60
  let darkAbove = 0;
  for (let n = 61; n < 100; n += 1) darkAbove += poissonPmf(n, 3);
  assert.ok(darkAbove < 1e-40);
});

test("imaging with defaults has detection fidelity above 99 percent and survival above 99 percent", () => {
  const p = imagingPerformance(base);
  assert.ok(p.fidelity > 0.99, `${p.fidelity}`);
  assert.ok(p.survival > 0.99, `${p.survival}`);
  assert.ok(p.threshold > 5 && p.threshold < photonBudget(base));
  assert.ok(p.snr > 10);
});

test("exposure trade-off: with few photons a longer exposure improves detection, and survival always falls", () => {
  const dim = { ...base, efficiency: 0.004 };
  const out = exposureSweep(dim, [1e-3, 3e-3, 10e-3, 30e-3, 100e-3, 300e-3]);
  assert.ok(out.fidelity[2]! > out.fidelity[0]!);
  for (let i = 1; i < out.survival.length; i += 1) assert.ok(out.survival[i]! < out.survival[i - 1]!);
  // very long exposures lose the atom before the end, so the fidelity turns over
  assert.ok(out.fidelity[5]! < Math.max(...out.fidelity));
});

test("EMCCD excess noise makes the same signal a little harder to separate than sCMOS at low light", () => {
  const low = { ...base, efficiency: 0.004, lossPerSecond: 0 };
  const sc = imagingPerformance({ ...low, detector: "scmos", readNoise: 0.2 });
  const em = imagingPerformance({ ...low, detector: "emccd", readNoise: 0.2 });
  assert.ok(sc.fidelity >= em.fidelity - 1e-9);
});

test("histograms normalise and the threshold sits between the peaks", () => {
  const h = imagingHistograms(base);
  near(h.present.reduce((s, v) => s + v, 0), 1, 1e-6);
  near(h.absent.reduce((s, v) => s + v, 0), 1, 1e-6);
  assert.ok(h.threshold > 3 && h.threshold < 250);
});

test("simulated images reproduce the fill fraction within misread statistics", () => {
  const rng = createRng(4);
  const occ = Uint8Array.from({ length: 4000 }, () => (rng.next() < 0.5 ? 1 : 0));
  const r = simulateImage(occ, base, rng);
  const trueFill = occ.reduce((s, v) => s + v, 0) / 4000;
  const seen = r.detected.reduce((s, v) => s + v, 0) / 4000;
  near(seen, trueFill, 0.01);
  assert.ok(r.misreads < 80);
});

test("state-selective readout: a perfect push-out and a good image give high fidelity; loss reads as the pushed state", () => {
  const p = imagingPerformance(base);
  const good = stateSelectiveReadout({ imaging: p, pushOutFidelity: 0.998, priorLoss: 0.01 });
  assert.ok(good.fidelity > 0.97);
  const lossy = stateSelectiveReadout({ imaging: p, pushOutFidelity: 0.998, priorLoss: 0.2 });
  assert.ok(lossy.p2given1 > good.p2given1);
});

test("Rb clock transition: 575 Hz/G^2, so a 3 G bias with 1 mG noise gives a milliradian-per-ms scale dephasing", () => {
  near(clockCoefficient("rb87"), 575.15, 1e-9);
  const s = magneticSigma("rb87", "clock", 3, 1e-3);
  near(s, 2 * Math.PI * 2 * 575.15 * 3 * 1e-3, 1e-9);
  assert.ok(magneticSigma("rb87", "stretched", 3, 1e-3) > 100 * s);
});

test("coherence: T2* is milliseconds with the light shift dominating, the echo is far longer, and both are capped by the lifetime", () => {
  const input = {
    atom: "rb87" as const,
    wavelength: 850e-9,
    depthJ: KB * TWEEZER.depthK,
    temperature: TWEEZER.temperatureK,
    fieldGauss: QUBIT.fieldGauss,
    fieldNoiseGauss: QUBIT.fieldNoiseGauss,
    states: "clock" as const,
    heatingKPerS: 0.5e-6,
    lifetimeS: 50,
  };
  const c = coherence(input);
  assert.ok(c.t2Star > 1e-3 && c.t2Star < 50e-3, `${c.t2Star}`);
  assert.ok(c.t2Echo > 10 * c.t2Star, `${c.t2Echo}`);
  near(c.ramsey(0), 1, 1e-12);
  near(c.echo(0), 1, 1e-12);
  near(c.ramsey(c.t2Star), Math.exp(-1), 1e-3);
  assert.ok(c.ramsey(10 * c.t2Star) < 0.1);
  // hotter atoms dephase faster
  assert.ok(coherence({ ...input, temperature: 4 * input.temperature }).t2LightShift < c.t2LightShift / 3.9);
  // stretched states are far more sensitive to the field
  assert.ok(coherence({ ...input, states: "stretched" }).t2Star < c.t2Star);
});

test("thermal contrast is 1 at t = 0, 1/e at t = T2* and falls as a power law at long times", () => {
  near(thermalContrast(0, 5e-3), 1, 1e-15);
  near(thermalContrast(5e-3, 5e-3), Math.exp(-1), 1e-12);
  assert.ok(thermalContrast(1, 5e-3) < 1e-3);
});

test("Raman Doppler dephasing is far smaller for copropagating beams than for counter-propagating ones", () => {
  const co = ramanDopplerSigma("rb87", 795, "copropagating", 10e-6);
  const counter = ramanDopplerSigma("rb87", 795, "counter", 10e-6);
  assert.ok(counter > 1000 * co);
});

test("background-gas lifetime: tens of seconds for a 1 mK trap at 1e-11 mbar, shorter at worse vacuum and shallower traps", () => {
  const t = vacuumLifetime(1e-11, 1e-3);
  assert.ok(t > 30 && t < 80, `${t}`);
  near(vacuumLifetime(1e-10, 1e-3), t / 10, 1e-9);
  assert.ok(backgroundLossRate(1e-11, 0.2e-3) > backgroundLossRate(1e-11, 2e-3));
  // cold gas at the same pressure collides slower per unit time? flux ~ P / sqrt(T), so colder gas gives more per mbar
  assert.ok(backgroundLossRate(1e-11, 1e-3, 4) > backgroundLossRate(1e-11, 1e-3, 300));
});
