/**
 * Gaussian beam optics for a tweezer focus. All lengths in metres.
 */

/** Rayleigh range zR = pi w0^2 / lambda. */
export function rayleighRange(waist: number, wavelength: number): number {
  return (Math.PI * waist * waist) / wavelength;
}

/** Beam radius at distance z from the focus. */
export function beamRadius(waist: number, wavelength: number, z: number): number {
  const zr = rayleighRange(waist, wavelength);
  return waist * Math.sqrt(1 + (z * z) / (zr * zr));
}

/** Peak intensity at the focus for total power P, I0 = 2 P / (pi w0^2). */
export function peakIntensity(power: number, waist: number): number {
  return (2 * power) / (Math.PI * waist * waist);
}

/** Intensity at radius r and axial position z. */
export function intensityAt(power: number, waist: number, wavelength: number, r: number, z: number): number {
  const w = beamRadius(waist, wavelength, z);
  return ((2 * power) / (Math.PI * w * w)) * Math.exp((-2 * r * r) / (w * w));
}

/**
 * Focal waist of an untruncated Gaussian beam filling a lens of numerical
 * aperture NA, from the far-field divergence: w0 = lambda / (pi NA). Real
 * objectives truncate the beam at the pupil, which makes the spot a little
 * larger; this is the design-rule limit.
 */
export function waistFromNA(wavelength: number, na: number): number {
  return wavelength / (Math.PI * na);
}

/** Half-angle divergence of the beam far from the focus, rad. */
export function divergence(waist: number, wavelength: number): number {
  return wavelength / (Math.PI * waist);
}
