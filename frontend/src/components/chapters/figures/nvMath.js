/**
 * The nitrogen vacancy centre, in closed forms and two honest models.
 * Chapter 4's figures and lab read from here. Units: GHz, MHz, mT, nm, s.
 *
 * Sources: Doherty et al. (2013) review for D, γ and the optical cycle;
 * Rondin et al. (2014) for the shot noise sensitivity; Balasubramanian
 * (2009) and Bar-Gill (2013) for the coherence numbers the models are fit to;
 * Jarmola (2012) for T1 against temperature.
 */

/** Zero field splitting of the ground state triplet, GHz. */
export const D_GHZ = 2.87
/** Electron gyromagnetic ratio, MHz per mT (28.02 GHz/T). */
export const GAMMA_MHZ_PER_MT = 28.02
const GAMMA_HZ_PER_T = 28.02e9

/** The two ODMR dips, GHz: ms = 0 → ±1 split by the Zeeman shift. */
export const odmrDips = (bMt) => [D_GHZ - (GAMMA_MHZ_PER_MT * bMt) / 1000, D_GHZ + (GAMMA_MHZ_PER_MT * bMt) / 1000]

/** Normalised fluorescence at microwave frequency f (GHz): 1 minus two Lorentzian dips. */
export function odmrSignal(fGHz, bMt, linewidthMHz, contrast) {
  const hw = linewidthMHz / 2000 // half width, GHz
  return 1 - odmrDips(bMt).reduce((s, f0) => s + contrast / (1 + ((fGHz - f0) / hw) ** 2), 0)
}

/**
 * Shot noise limited DC magnetic sensitivity, T/√Hz:
 *   η ≈ (1/γ) · Δν / (C · √R)
 * with Δν the ODMR linewidth (Hz), C the contrast, R the photon rate (per s).
 */
export const sensitivityTesla = (linewidthMHz, contrast, photonRate) =>
  ((linewidthMHz * 1e6) / (contrast * Math.sqrt(photonRate))) / GAMMA_HZ_PER_T

/** Field from one proton's magnetic moment at distance d nm, tesla: μ0 μp / (4π d³). */
export const protonFieldTesla = (dNm) => (1e-7 * 1.41e-26) / (dNm * 1e-9) ** 3

/** Averaging time to see a field B at sensitivity η with signal to noise s: (s η / B)². */
export const timeToDetect = (etaTesla, bTesla, snr = 3) => ((snr * etaTesla) / bTesla) ** 2

/**
 * Dephasing from the ¹³C bath. Natural diamond (1.1 %) gives a few µs; the
 * bath's field scales with its density, so T2* ∝ 1/fraction.
 * ponytail: a linear model anchored at 2 µs for 1.1 %. Good to ×2 across the
 * range devices are actually made in (0.001 % to 1.1 %).
 */
export const t2StarUs = (c13Percent) => 2 * (1.1 / Math.max(c13Percent, 1e-4))

/**
 * Coherence under dynamical decoupling: a Hahn echo buys about ×30 over T2*
 * and each further doubling of pulses stretches it as N^(2/3), until T1
 * ends it (T2 ≤ 2 T1 in practice ≈ T1 here). Fit loosely to Bar-Gill 2013.
 */
export const t2DecoupledUs = (t2StarUsValue, nPulses, t1Us) => Math.min(t2StarUsValue * 30 * Math.max(nPulses, 1) ** (2 / 3), t1Us)

/**
 * Spin lattice relaxation against temperature: a two phonon Raman term ∝ T⁵
 * on top of a floor. 300 K → ≈ 6 ms; below 20 K → hours. Jarmola 2012 shape.
 */
export function t1Us(tempK) {
  const floorPerS = 1 / (3.6 * 3600) // 3.6 h at the low temperature limit
  const ramanPerS = (1 / 6e-3) * (tempK / 300) ** 5
  return 1e6 / (floorPerS + ramanPerS)
}

export const fmtTime = (us) => {
  if (us >= 3.6e9) return `${(us / 3.6e9).toFixed(1)} h`
  if (us >= 6e7) return `${(us / 6e7).toFixed(0)} min`
  if (us >= 1e6) return `${(us / 1e6).toFixed(1)} s`
  if (us >= 1e3) return `${(us / 1e3).toFixed(1)} ms`
  return `${us.toFixed(1)} µs`
}
export const fmtTesla = (t) => {
  const a = Math.abs(t)
  if (a >= 1e-3) return `${(t * 1e3).toFixed(2)} mT`
  if (a >= 1e-6) return `${(t * 1e6).toFixed(2)} µT`
  if (a >= 1e-9) return `${(t * 1e9).toFixed(1)} nT`
  return `${(t * 1e12).toFixed(1)} pT`
}
