import { test } from "vitest";
import assert from "node:assert/strict";
import {
  c6OverHbar,
  vanDerWaals,
  blockadeRadius,
  rabiForBlockadeRadius,
  rydbergLifetime,
  orbitRadius,
  groundOrbitRadius,
  twoPhoton,
  legsForEffectiveRabi,
  dopplerSigma,
  upperLegWavelengthNm,
  alternativeLadderNm,
  effectiveN,
} from "../rydberg";
import { TWO_PI } from "../constants";
import { RYDBERG, ATOMS } from "../../config/defaults";

const rel = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} vs ${b} (rel tol ${tol})`);

test("blockade radius follows R_b = (C6 / hbar Omega)^(1/6) exactly", () => {
  const c6 = c6OverHbar("rb87", 70);
  const omega = TWO_PI * 4e6;
  const r = blockadeRadius(c6, omega);
  rel(vanDerWaals(c6, r), omega, 1e-12);
  rel(blockadeRadius(c6, 64 * omega), r / 2, 1e-12);
  rel(rabiForBlockadeRadius(c6, r), omega, 1e-12);
});

test("Rb-87 at n = 70 and Omega / 2 pi of a few MHz has a blockade radius of about 7 to 8 micrometres", () => {
  const c6 = c6OverHbar("rb87", 70);
  for (const mhz of [3, 4, 5, 6]) {
    const r = blockadeRadius(c6, TWO_PI * mhz * 1e6) * 1e6;
    assert.ok(r > 6.9 && r < 8.4, `${mhz} MHz: ${r}`);
  }
});

test("C6 grows as n*^11 and the blockade radius as n*^(11/6)", () => {
  const a = c6OverHbar("rb87", 50);
  const b = c6OverHbar("rb87", 100);
  const ratio = effectiveN("rb87", 100) / effectiveN("rb87", 50);
  rel(b / a, Math.pow(ratio, 11), 1e-12);
  const omega = TWO_PI * 1e6;
  rel(blockadeRadius(b, omega) / blockadeRadius(a, omega), Math.pow(ratio, 11 / 6), 1e-12);
});

test("every species has a positive C6 and a table entry", () => {
  for (const id of ["rb87", "cs133", "yb171", "sr88"] as const) assert.ok(c6OverHbar(id, 60) > 0);
});

test("Rb 70S lifetime is about a hundred microseconds at 300 K, longer in the 4 K cell, and grows with n", () => {
  const warm = rydbergLifetime("rb87", 70, 300);
  const cold = rydbergLifetime("rb87", 70, 4);
  assert.ok(warm.total > 80e-6 && warm.total < 200e-6, `${warm.total}`);
  assert.ok(cold.total > 1.8 * warm.total && cold.total < 400e-6, `${cold.total}`);
  assert.ok(cold.total <= cold.radiative);
  assert.ok(cold.radiative > 250e-6 && cold.radiative < 450e-6);
  assert.ok(rydbergLifetime("rb87", 90, 300).total > warm.total);
  // radiative part scales as n*^2.94
  rel(rydbergLifetime("rb87", 100, 4).radiative / rydbergLifetime("rb87", 50, 4).radiative, Math.pow(effectiveN("rb87", 100) / effectiveN("rb87", 50), 2.94), 1e-9);
});

test("blackbody rate scales with temperature and as 1 / n*^2", () => {
  const a = rydbergLifetime("rb87", 70, 300).blackbody;
  rel(rydbergLifetime("rb87", 70, 150).blackbody / a, 2, 1e-9);
  const b = rydbergLifetime("rb87", 40, 300).blackbody;
  rel(a / b, Math.pow(effectiveN("rb87", 70) / effectiveN("rb87", 40), 2), 1e-9);
});

test("the Rydberg orbit is about a thousand times larger than the ground state and a fraction of the tweezer waist", () => {
  const r = orbitRadius("rb87", 70);
  assert.ok(r > 0.3e-6 && r < 0.5e-6, `${r}`);
  const ratio = r / groundOrbitRadius("rb87");
  assert.ok(ratio > 800 && ratio < 2000, `${ratio}`);
});

test("upper-leg wavelengths: Rb 70S near 480 nm; alternative ladder 420 nm and 1013 nm; Cs 509 nm (two-photon via 6P3/2); Yb 302 nm; Sr 317 nm", () => {
  const l = upperLegWavelengthNm("rb87", 70);
  assert.ok(l > 478 && l < 482, `${l}`);
  const alt = alternativeLadderNm(70);
  assert.ok(Math.abs(alt.lowerNm - 420.3) < 0.3);
  assert.ok(Math.abs(alt.upperNm - 1013) < 3, `${alt.upperNm}`);
  assert.ok(Math.abs(upperLegWavelengthNm("cs133", 70) - 509) < 2);
  assert.ok(Math.abs(upperLegWavelengthNm("yb171", 74) - 302) < 2);
  assert.ok(Math.abs(upperLegWavelengthNm("sr88", 61) - 317) < 2);
});

test("two-photon effective Rabi frequency is Omega1 Omega2 / (2 Delta) and the legs invert it", () => {
  const tp = twoPhoton({ omega1: TWO_PI * 200e6, omega2: TWO_PI * 40e6, delta: TWO_PI * 1e9, gammaIntermediate: TWO_PI * 6.07e6 });
  rel(tp.omegaEff, TWO_PI * 4e6, 1e-12);
  const legs = legsForEffectiveRabi(TWO_PI * 4e6, TWO_PI * 1e9, 3);
  rel(legs.omega1 / legs.omega2, 3, 1e-12);
  rel(twoPhoton({ ...legs, delta: TWO_PI * 1e9, gammaIntermediate: 1 }).omegaEff, TWO_PI * 4e6, 1e-12);
});

test("intermediate scattering falls as 1 / delta and a larger detuning needs more power", () => {
  const g = TWO_PI * 6.07e6;
  const at = (delta: number) => {
    const legs = legsForEffectiveRabi(TWO_PI * 4e6, delta, 1);
    return { tp: twoPhoton({ ...legs, delta, gammaIntermediate: g }), legs };
  };
  const near = at(TWO_PI * 1e9);
  const far = at(TWO_PI * 8e9);
  rel(near.tp.scatterRate / far.tp.scatterRate, 8, 1e-9);
  assert.ok(far.legs.omega1 > near.legs.omega1);
  assert.ok(Math.abs(near.tp.resonanceShift) < 1e-9 * near.tp.omegaEff);
});

test("Doppler sigma of the 780 plus 480 drive at 10 uK is about 2 pi x 25 kHz and scales with sqrt(T)", () => {
  const s = dopplerSigma(RYDBERG.keffPerM, 10e-6, ATOMS.rb87.massAmu);
  assert.ok(s / TWO_PI > 20e3 && s / TWO_PI < 30e3, `${s / TWO_PI}`);
  rel(dopplerSigma(RYDBERG.keffPerM, 40e-6, ATOMS.rb87.massAmu) / s, 2, 1e-9);
});
