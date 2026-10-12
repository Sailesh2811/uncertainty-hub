/**
 * Background-gas loss of trapped neutral atoms.
 *
 * SIMPLIFIED MODEL, and the panel says so. A collision with a room
 * temperature background molecule (mostly H2) ejects a trapped atom when it
 * transfers more than the trap depth. For a van der Waals potential the
 * cross section for that scales as U^(-2/5) (Booth et al., PRA 100, 2019;
 * Bali et al., PRA 60, R29 (1999)), and the flux scales as n v ~ P / sqrt(T).
 * The prefactor is anchored to the typical tens-of-seconds lifetime of a
 * 1 mK tweezer in a 1e-11 mbar room temperature cell (see `VACUUM`).
 */
import { VACUUM } from "../config/defaults";

/** Loss rate, 1/s, for a trap of depth U (kelvin, as U / kB) in gas at the given pressure and temperature. */
export function backgroundLossRate(pressureMbar: number, depthK: number, gasTemperatureK: number = VACUUM.temperatureK): number {
  const anchorRate = 1 / VACUUM.lifetimeAnchorS;
  return (
    anchorRate *
    (pressureMbar / VACUUM.pressureMbar) *
    Math.pow(depthK / VACUUM.anchorDepthK, -0.4) *
    Math.sqrt(VACUUM.temperatureK / gasTemperatureK)
  );
}

/** One-body trap lifetime, s. */
export function vacuumLifetime(pressureMbar: number, depthK: number, gasTemperatureK?: number): number {
  return 1 / backgroundLossRate(pressureMbar, depthK, gasTemperatureK);
}

/** Number density of the gas, 1/m^3, from the ideal gas law. */
export function gasDensity(pressureMbar: number, temperatureK: number): number {
  return (pressureMbar * 100) / (1.380649e-23 * temperatureK);
}
