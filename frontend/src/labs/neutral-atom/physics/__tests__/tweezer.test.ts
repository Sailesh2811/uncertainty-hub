import { test } from "vitest";
import assert from "node:assert/strict";
import { beamRadius, rayleighRange, peakIntensity, intensityAt, waistFromNA } from "../gaussian";
import {
  trapDepth,
  powerForDepth,
  trapFrequencies,
  potentialAt,
  potentialPerIntensity,
  anharmonicShift,
  tuneOutWavelengths,
  differentialEta,
  dephasingT2Star,
  scatteringRate,
  tweezerSummary,
  integrateAtom,
  recoilTemperature,
  lambDicke,
} from "../tweezer";
import { KB, TWO_PI } from "../constants";
import { ATOMS, TWEEZER } from "../../config/defaults";
import { createRng } from "../rng";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);
const rel = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} vs ${b} (rel tol ${tol})`);

test("Rayleigh range is pi w0^2 / lambda and the waist grows by sqrt(2) at zR", () => {
  const w0 = 1e-6;
  const lam = 850e-9;
  const zr = rayleighRange(w0, lam);
  rel(zr, (Math.PI * 1e-12) / 850e-9, 1e-12);
  rel(beamRadius(w0, lam, zr), w0 * Math.SQRT2, 1e-12);
  close(beamRadius(w0, lam, 0), w0, 1e-18);
});

test("peak intensity is 2P / (pi w0^2) and the radial profile falls to e^-2 at r = w", () => {
  const w0 = 0.9e-6;
  const p = 3e-3;
  rel(peakIntensity(p, w0), (2 * p) / (Math.PI * w0 * w0), 1e-12);
  rel(intensityAt(p, w0, 850e-9, w0, 0) / intensityAt(p, w0, 850e-9, 0, 0), Math.exp(-2), 1e-12);
});

test("axial intensity falls to one half at z = zR", () => {
  const w0 = 1e-6;
  const lam = 1064e-9;
  const zr = rayleighRange(w0, lam);
  rel(intensityAt(1, w0, lam, 0, zr) / intensityAt(1, w0, lam, 0, 0), 0.5, 1e-12);
});

test("NA 0.5 at 850 nm focuses to a waist near 0.54 micrometers", () => {
  rel(waistFromNA(850e-9, 0.5), 0.541e-6, 0.01);
});

test("radial trap frequency for 1 mK, w0 = 1 um, Rb-87 is 2 pi x 98 kHz", () => {
  const f = trapFrequencies(KB * 1e-3, 1e-6, 850e-9, ATOMS.rb87.massAmu);
  rel(f.omegaR / TWO_PI, 98.5e3, 0.01);
  // closed form
  const m = ATOMS.rb87.massAmu * 1.66053906660e-27;
  rel(f.omegaR, Math.sqrt((4 * KB * 1e-3) / (m * 1e-12)), 1e-12);
});

test("default tweezer gives a radial frequency near 100 kHz and an axial frequency near 20 kHz", () => {
  const f = trapFrequencies(KB * TWEEZER.depthK, TWEEZER.waistM, TWEEZER.wavelengthNm * 1e-9, ATOMS.rb87.massAmu);
  assert.ok(f.omegaR / TWO_PI > 90e3 && f.omegaR / TWO_PI < 125e3, `${f.omegaR / TWO_PI}`);
  assert.ok(f.omegaZ / TWO_PI > 15e3 && f.omegaZ / TWO_PI < 30e3, `${f.omegaZ / TWO_PI}`);
});

test("potential at the focus is -U0 and follows the Gaussian profile", () => {
  const u0 = KB * 1e-3;
  close(potentialAt(u0, 1e-6, 850e-9, 0, 0) / u0, -1, 1e-12);
  close(potentialAt(u0, 1e-6, 850e-9, 1e-6, 0) / u0, -Math.exp(-2), 1e-12);
});

test("harmonic frequency from the numerical second derivative of the potential matches the closed form", () => {
  const u0 = KB * 1e-3;
  const w0 = 1e-6;
  const h = 1e-9;
  const d2 = (potentialAt(u0, w0, 850e-9, h, 0) - 2 * potentialAt(u0, w0, 850e-9, 0, 0) + potentialAt(u0, w0, 850e-9, -h, 0)) / (h * h);
  const m = ATOMS.rb87.massAmu * 1.66053906660e-27;
  const omega = Math.sqrt(d2 / m);
  const f = trapFrequencies(u0, w0, 850e-9, ATOMS.rb87.massAmu);
  rel(omega, f.omegaR, 1e-3);
});

test("Rb-87 at 1064 nm: about 0.1 K per watt for a 1 micrometer waist (scalar light shift)", () => {
  const depth = trapDepth("rb87", 1064e-9, 1e-6, 1);
  rel(depth / KB, 0.097, 0.05);
});

test("power for a requested depth inverts the trap depth", () => {
  const p = powerForDepth("rb87", 850e-9, 0.9e-6, KB * 1e-3);
  rel(trapDepth("rb87", 850e-9, 0.9e-6, p), KB * 1e-3, 1e-9);
  // a depth of 1 mK needs a few milliwatts at 850 nm
  assert.ok(p > 1e-3 && p < 20e-3, `${p}`);
});

test("red-detuned light is attractive and light blue of both D lines is repulsive", () => {
  assert.ok(potentialPerIntensity("rb87", 850e-9) < 0);
  assert.ok(potentialPerIntensity("rb87", 532e-9) > 0);
});

test("the Rb-87 tune-out wavelength lies between the D lines near 790 nm", () => {
  const out = tuneOutWavelengths("rb87");
  assert.equal(out.length, 1);
  assert.ok(out[0]! > 789e-9 && out[0]! < 791e-9, `${out[0]}`);
});

test("anharmonic shift is -3E/(8 U0)", () => {
  close(anharmonicShift(0.1, 1), -0.0375, 1e-15);
});

test("thermal motion conserves energy to RK4 accuracy and stays bound", () => {
  const depth = KB * 1e-3;
  const f = trapFrequencies(depth, 0.9e-6, 850e-9, ATOMS.rb87.massAmu);
  const period = TWO_PI / f.omegaR;
  const traj = integrateAtom({
    depth,
    waist: 0.9e-6,
    wavelength: 850e-9,
    massAmu: ATOMS.rb87.massAmu,
    temperature: 20e-6,
    duration: 40 * period,
    steps: 8000,
    rng: createRng(7),
  });
  const e0 = traj.energy[0]!;
  let worst = 0;
  for (const e of traj.energy) worst = Math.max(worst, Math.abs(e - e0));
  assert.ok(worst / e0 < 1e-4, `drift ${worst / e0}`);
  const rmax = Math.max(...Array.from(traj.x, (x, i) => Math.hypot(x, traj.y[i]!)));
  assert.ok(rmax < 0.9e-6, `${rmax}`);
});

test("radial oscillation frequency in the full potential matches omega_r for a cold atom", () => {
  const depth = KB * 1e-3;
  const f = trapFrequencies(depth, 0.9e-6, 850e-9, ATOMS.rb87.massAmu);
  const period = TWO_PI / f.omegaR;
  // A cold atom: nearly zero temperature, then count zero crossings of x.
  const traj = integrateAtom({
    depth,
    waist: 0.9e-6,
    wavelength: 850e-9,
    massAmu: ATOMS.rb87.massAmu,
    temperature: 1e-6,
    duration: 20 * period,
    steps: 20000,
    rng: createRng(3),
  });
  // x(t) is a sinusoid at omega_r in the harmonic limit: estimate the frequency from the mean crossing spacing of the x coordinate.
  let crossings = 0;
  for (let i = 1; i < traj.x.length; i += 1) if (traj.x[i - 1]! * traj.x[i]! < 0) crossings += 1;
  const measured = (crossings / 2) / traj.t[traj.t.length - 1]!;
  rel(measured, f.omegaR / TWO_PI, 0.06);
});

test("Rb differential light shift fraction at 850 nm is about 2.4e-4 and T2* is milliseconds at 10 uK", () => {
  const eta = differentialEta("rb87", 850e-9);
  rel(eta, 2.4e-4, 0.1);
  const t2 = dephasingT2Star("rb87", 850e-9, 10e-6);
  assert.ok(t2 > 2e-3 && t2 < 20e-3, `${t2}`);
  // T2* scales as 1 / T
  rel(dephasingT2Star("rb87", 850e-9, 20e-6), t2 / 2, 1e-9);
});

test("species without a hyperfine qubit have no differential shift", () => {
  assert.equal(differentialEta("yb171", 532e-9), 0);
  assert.equal(dephasingT2Star("sr88", 813e-9, 10e-6), Infinity);
});

test("scattering rate at 850 nm and 1 mK depth is a few per second at most tens per second", () => {
  const power = powerForDepth("rb87", 850e-9, 0.9e-6, KB * 1e-3);
  const r = scatteringRate("rb87", 850e-9, 0.9e-6, power);
  assert.ok(r > 0.5 && r < 200, `${r}`);
});

test("at equal depth the scattering rate is lower for light farther from the lines", () => {
  const w0 = 0.9e-6;
  const at = (lam: number) => scatteringRate("rb87", lam, w0, powerForDepth("rb87", lam, w0, KB * 1e-3));
  assert.ok(at(1064e-9) < at(850e-9));
  assert.ok(at(850e-9) < at(800e-9));
});

test("recoil temperature of Rb at 780 nm is 0.362 microkelvin", () => {
  rel(recoilTemperature(780.241e-9, ATOMS.rb87.massAmu), 0.362e-6, 0.01);
});

test("Lamb-Dicke parameter of Rb in a 100 kHz tweezer at 780 nm is about 0.2", () => {
  const eta = lambDicke(780.241e-9, ATOMS.rb87.massAmu, TWO_PI * 100e3);
  assert.ok(eta > 0.15 && eta < 0.3, `${eta}`);
});

test("tweezerSummary is self-consistent", () => {
  const s = tweezerSummary({ atom: "rb87", wavelength: 850e-9, waist: 0.9e-6, depthJ: KB * 1e-3, temperature: 10e-6 });
  rel(s.depthK, 1e-3, 1e-12);
  rel(s.frequencyRHz, s.omegaR / TWO_PI, 1e-12);
  assert.ok(s.frequencyRHz > 90e3 && s.frequencyRHz < 125e3);
  assert.equal(s.repulsive, false);
  assert.ok(s.t2StarS > 1e-3);
});
