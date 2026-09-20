/**
 * The transmon in five closed forms (Koch et al., Phys. Rev. A 76, 042319, 2007).
 *
 * Every figure and the design lab in the hardware chapter read from here, so a
 * wrong constant would be wrong in one place. Energies are in GHz (E/h), the
 * unit a microwave engineer quotes them in.
 */

// E_J/h = Φ0·I_c / (2π·h) = I_c / (4π e)  →  0.4967 GHz per nA.
const GHZ_PER_NA = 0.4967
// E_C/h = e² / (2·C·h)  →  19.365 GHz·fF / C.
const GHZ_FF = 19.365

/** Josephson energy from the junction's critical current, in GHz. */
export const ejFromIc = (icNa) => GHZ_PER_NA * icNa

/** Charging energy from the shunt capacitance, in GHz. */
export const ecFromC = (cFf) => GHZ_FF / cFf

/** The 0→1 transition frequency, GHz. Valid once E_J/E_C is large. */
export const f01 = (ej, ec) => Math.sqrt(8 * ej * ec) - ec

/** The plasma frequency, √(8 E_J E_C): where a harmonic LC would sit. */
export const plasma = (ej, ec) => Math.sqrt(8 * ej * ec)

/** Anharmonicity f12 − f01 ≈ −E_C, GHz. Negative: the ladder squeezes upward. */
export const anharmonicity = (ec) => -ec

/**
 * Charge dispersion of the 0→1 transition, GHz: how far f01 wanders as stray
 * charge on the island changes. Koch eq. 2.5 with m = 1. Exponentially small
 * in √(8 E_J/E_C), which is the entire reason the transmon exists.
 */
export function chargeDispersion(ej, ec) {
  const ratio = ej / ec
  return ec * 512 * Math.sqrt(2 / Math.PI) * (ratio / 2) ** 1.25 * Math.exp(-Math.sqrt(8 * ratio))
}

/** Which regime a given E_J/E_C sits in, with the reason it matters. */
export function regime(ratio) {
  if (ratio < 10) return { key: 'cpb', label: 'Cooper pair box', note: 'Sensitive to stray charge. Frequency drifts by MHz.' }
  if (ratio < 50) return { key: 'edge', label: 'Between regimes', note: 'Charge noise is shrinking fast but still visible.' }
  return { key: 'transmon', label: 'Transmon', note: 'Charge dispersion below the linewidth. This is where every IBM and Google qubit sits.' }
}

/** Human units for a dispersion in GHz. */
export function fmtFreq(ghz) {
  const abs = Math.abs(ghz)
  if (abs >= 1) return `${ghz.toFixed(2)} GHz`
  if (abs >= 1e-3) return `${(ghz * 1e3).toFixed(0)} MHz`
  if (abs >= 1e-6) return `${(ghz * 1e6).toFixed(1)} kHz`
  return `${(ghz * 1e9).toFixed(1)} Hz`
}

/** Everything the lab shows, from the two knobs a designer actually has. */
export function design(icNa, cFf) {
  const ej = ejFromIc(icNa)
  const ec = ecFromC(cFf)
  const ratio = ej / ec
  return {
    ej, ec, ratio,
    f01: f01(ej, ec),
    plasma: plasma(ej, ec),
    alpha: anharmonicity(ec),
    dispersion: chargeDispersion(ej, ec),
    regime: regime(ratio),
  }
}
