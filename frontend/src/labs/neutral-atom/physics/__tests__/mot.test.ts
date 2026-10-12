import { test } from "vitest";
import assert from "node:assert/strict";
import {
  dopplerTemperature,
  dopplerLimitK,
  captureVelocity,
  loadingRate,
  motLifetime,
  loadingCurve,
  steadyStateNumber,
  motState,
  motTemperature,
  motLinear,
  motForce,
  zeemanPerMetre,
  subDopplerTemperature,
  coolingTimeline,
  repumpLeakPerPhoton,
  cyclingFraction,
  recoilVelocity,
  coolingLine,
  type MotParams,
} from "../mot";
import { recoilTemperature } from "../tweezer";
import { MOT, ATOMS, SUBDOPPLER } from "../../config/defaults";
import { TWO_PI } from "../constants";

const rel = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} vs ${b} (rel tol ${tol})`);

const base: MotParams = {
  atom: "rb87",
  detuningOverGamma: MOT.detuningOverGamma,
  saturationPerBeam: MOT.saturationPerBeam,
  gradientGaussPerCm: MOT.gradientGaussPerCm,
  beamRadiusM: MOT.beamRadiusM,
  vaporPressureMbar: MOT.vaporPressureMbar,
  backgroundMbar: MOT.backgroundMbar,
  temperatureK: MOT.temperatureK,
};

test("Doppler temperature of Rb-87 on the D2 line is 146 microkelvin", () => {
  rel(dopplerTemperature("rb87"), 145.6e-6, 0.005);
});

test("Doppler temperature of Cs-133 is 125 microkelvin", () => {
  rel(dopplerTemperature("cs133"), 125e-6, 0.01);
});

test("Doppler limit expression reaches hbar Gamma / 2 kB at delta = -Gamma / 2 and zero intensity", () => {
  const gamma = coolingLine("rb87").gamma;
  rel(dopplerLimitK({ gamma, delta: -gamma / 2, sTotal: 0 }), dopplerTemperature("rb87"), 1e-9);
  // Red detuning cools, blue detuning heats
  assert.equal(dopplerLimitK({ gamma, delta: gamma, sTotal: 0.1 }), Infinity);
  // Intensity broadening raises the limit
  assert.ok(dopplerLimitK({ gamma, delta: -gamma / 2, sTotal: 3 }) > dopplerTemperature("rb87"));
});

test("recoil temperature and velocity of Rb-87 match Steck (0.362 uK, 5.88 mm/s)", () => {
  rel(recoilTemperature(780.241e-9, ATOMS.rb87.massAmu), 0.362e-6, 0.01);
  rel(recoilVelocity("rb87"), 5.8845e-3, 0.005);
});

test("MOT force is restoring in position and velocity for red detuning and zero for no displacement at rest", () => {
  const line = coolingLine("rb87");
  const p = {
    gamma: line.gamma,
    delta: MOT.detuningOverGamma * line.gamma,
    k: line.k,
    s: MOT.saturationPerBeam,
    sTotal: 6 * MOT.saturationPerBeam,
    zeemanPerM: zeemanPerMetre(MOT.gradientGaussPerCm),
  };
  assert.equal(motForce(p, 0, 0), 0);
  assert.ok(motForce(p, 1e-3, 0) < 0);
  assert.ok(motForce(p, -1e-3, 0) > 0);
  assert.ok(motForce(p, 0, 1) < 0);
  assert.ok(motForce(p, 0, -1) > 0);
});

test("capture velocity of a centimetre-scale Rb MOT is tens of metres per second and grows with beam size", () => {
  const vc = captureVelocity(base);
  assert.ok(vc > 8 && vc < 80, `${vc}`);
  assert.ok(captureVelocity({ ...base, beamRadiusM: 2 * base.beamRadiusM }) > vc);
});

test("no gradient and no cooling means no capture", () => {
  assert.ok(captureVelocity({ ...base, detuningOverGamma: 1 }) < 1);
});

test("loading curve limits: N(0) = 0, N(infinity) = R tau, N(tau) = 63 percent", () => {
  const R = 3e7;
  const tau = 2;
  assert.equal(loadingCurve(R, tau, 0), 0);
  rel(loadingCurve(R, tau, 100 * tau), steadyStateNumber(R, tau), 1e-9);
  rel(loadingCurve(R, tau, tau), (1 - Math.exp(-1)) * R * tau, 1e-12);
  // Initial slope is the loading rate
  rel(loadingCurve(R, tau, 1e-6) / 1e-6, R, 1e-4);
});

test("loading rate rises steeply with capture velocity (v_c^4) and with vapor pressure", () => {
  const r1 = loadingRate(base, 20);
  rel(loadingRate(base, 40) / r1, 16, 1e-9);
  rel(loadingRate({ ...base, vaporPressureMbar: 2 * base.vaporPressureMbar }, 20) / r1, 2, 1e-9);
});

test("a typical dispenser-loaded MOT holds 1e6 to 1e9 atoms", () => {
  const s = motState(base);
  assert.ok(s.atoms > 1e6 && s.atoms < 1e9, `${s.atoms}`);
  assert.ok(s.lifetime > 0.2 && s.lifetime < 60, `${s.lifetime}`);
  assert.ok(s.sigma > 5e-5 && s.sigma < 5e-3, `${s.sigma}`);
});

test("better vacuum lengthens the MOT lifetime", () => {
  assert.ok(motLifetime({ ...base, vaporPressureMbar: 1e-10, backgroundMbar: 1e-11 }) > motLifetime(base));
});

test("MOT temperature follows the Doppler expression and is lowest near -Gamma / 2", () => {
  const t = (d: number) => motTemperature({ ...base, detuningOverGamma: d, saturationPerBeam: 0.05 });
  assert.ok(t(-0.5) < t(-2.5));
  assert.ok(t(-0.5) < t(-0.1));
});

test("linearised MOT has positive damping and spring constant", () => {
  const lin = motLinear(base);
  assert.ok(lin.beta > 0 && lin.kappa > 0 && lin.omega > 0);
  // spring constant scales with gradient
  rel(motLinear({ ...base, gradientGaussPerCm: 2 * base.gradientGaussPerCm }).kappa / lin.kappa, 2, 1e-9);
});

test("sub-Doppler cooling goes far below the Doppler limit, to about ten microkelvin", () => {
  const pgc = subDopplerTemperature({ atom: "rb87", stage: "pgc", ...{ detuningOverGamma: SUBDOPPLER.pgc.detuningOverGamma, saturationPerBeam: SUBDOPPLER.pgc.saturationPerBeam } });
  const gray = subDopplerTemperature({ atom: "rb87", stage: "gray", detuningOverGamma: SUBDOPPLER.gray.detuningOverGamma, saturationPerBeam: SUBDOPPLER.gray.saturationPerBeam });
  assert.ok(pgc < dopplerTemperature("rb87") / 4, `${pgc}`);
  assert.ok(pgc > 3e-6 && pgc < 30e-6, `${pgc}`);
  assert.ok(gray < pgc && gray > 3e-6 && gray < 20e-6, `${gray}`);
});

test("sub-Doppler temperature falls with detuning and rises with intensity but never below the recoil floor", () => {
  const T = (d: number, s: number) => subDopplerTemperature({ atom: "rb87", stage: "pgc", detuningOverGamma: d, saturationPerBeam: s });
  assert.ok(T(-12, 1) < T(-6, 1));
  assert.ok(T(-8, 2) > T(-8, 1));
  assert.ok(T(-100, 0.01) >= 10 * recoilTemperature(780.241e-9, ATOMS.rb87.massAmu) * 0.999);
});

test("cooling timeline falls monotonically from the loaded temperature through the stages", () => {
  const tl = coolingTimeline({
    mot: base,
    cmot: { ...MOT.compressed, saturationPerBeam: 0.5 },
    pgc: { detuningOverGamma: SUBDOPPLER.pgc.detuningOverGamma, saturationPerBeam: SUBDOPPLER.pgc.saturationPerBeam, durationS: SUBDOPPLER.durationS },
    gray: { detuningOverGamma: SUBDOPPLER.gray.detuningOverGamma, saturationPerBeam: SUBDOPPLER.gray.saturationPerBeam, durationS: SUBDOPPLER.durationS },
    startTemperatureK: 300,
    samplesPerStage: 20,
  });
  assert.equal(tl.stages.length, 4);
  for (let i = 1; i < tl.temperatureK.length; i += 1) assert.ok(tl.temperatureK[i]! <= tl.temperatureK[i - 1]! * 1.0001 || tl.stages[Math.floor((i - 1) / 20)]!.id === "cmot");
  const last = tl.temperatureK[tl.temperatureK.length - 1]!;
  assert.ok(last < 30e-6, `${last}`);
  assert.equal(tl.boundaries.length, 5);
});

test("repump: the leak per photon is of order 1e-3 and the repump restores the cycling fraction", () => {
  const leak = repumpLeakPerPhoton("rb87", -2.5, 9);
  assert.ok(leak > 1e-4 && leak < 1e-2, `${leak}`);
  const scatter = 1e6;
  assert.ok(cyclingFraction(leak, scatter, 0) === 0);
  assert.ok(cyclingFraction(leak, scatter, 1e7) > 0.9);
  assert.equal(repumpLeakPerPhoton("yb171", -2.5, 9), 0);
});

test("Zeeman shift per metre equals 1.4 MHz per gauss times the gradient", () => {
  rel(zeemanPerMetre(10) / TWO_PI, 1.39962449e6 * 10 * 100, 1e-6);
});
