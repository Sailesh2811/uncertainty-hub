/**
 * Gerchberg-Saxton design of a phase hologram for a spatial light modulator.
 *
 * The SLM imprints a phase pattern on a laser beam with a Gaussian profile.
 * A lens takes the Fourier transform, so the intensity in the focal plane is
 * |FFT(A e^{i phi})|^2. The algorithm alternates between the two planes:
 * keep the phase and impose the target amplitude at the spots, transform
 * back, keep the phase and impose the input amplitude. The weighted version
 * (Di Leonardo, Ianni and Ruocco, Opt. Express 15, 1913 (2007)) rescales the
 * target amplitudes each pass to equalise the spots.
 *
 * SIMPLIFIED MODEL, and the panel says so: scalar fields, ideal phase-only
 * modulation, no pixel crosstalk, no zero-order spot, and a Gaussian input.
 */
import type { Rng } from "./rng";

/** In-place radix-2 FFT of length n (power of two). The inverse is scaled by 1 / n. */
export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n & (n - 1)) throw new Error("fft length must be a power of two");
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]!;
      re[i] = re[j]!;
      re[j] = tr;
      const ti = im[i]!;
      im[i] = im[j]!;
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k += 1) {
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b]! * cr - im[b]! * ci;
        const xi = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - xr;
        im[b] = im[a]! - xi;
        re[a] = re[a]! + xr;
        im[a] = im[a]! + xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i += 1) {
      re[i] = re[i]! / n;
      im[i] = im[i]! / n;
    }
  }
}

/** In-place 2D FFT of an n by n row-major array. */
export function fft2(re: Float64Array, im: Float64Array, n: number, inverse = false): void {
  const rowR = new Float64Array(n);
  const rowI = new Float64Array(n);
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      rowR[c] = re[r * n + c]!;
      rowI[c] = im[r * n + c]!;
    }
    fft(rowR, rowI, inverse);
    for (let c = 0; c < n; c += 1) {
      re[r * n + c] = rowR[c]!;
      im[r * n + c] = rowI[c]!;
    }
  }
  for (let c = 0; c < n; c += 1) {
    for (let r = 0; r < n; r += 1) {
      rowR[r] = re[r * n + c]!;
      rowI[r] = im[r * n + c]!;
    }
    fft(rowR, rowI, inverse);
    for (let r = 0; r < n; r += 1) {
      re[r * n + c] = rowR[r]!;
      im[r * n + c] = rowI[r]!;
    }
  }
}

export type Spot = { x: number; y: number };

export type GsResult = {
  size: number;
  /** SLM phase, row major size by size, radians in (-pi, pi]. */
  phase: Float64Array;
  /** Normalised focal-plane intensity, row major, with the optical axis at the centre. */
  intensity: Float64Array;
  /** Intensity at each requested spot, normalised to the mean. */
  spotIntensity: Float64Array;
  /** Uniformity 1 - (max - min) / (max + min) after each iteration. */
  uniformityHistory: Float64Array;
  /** Fraction of the light that lands in the spots. */
  efficiency: number;
  uniformity: number;
};

/**
 * Computes the hologram for spots given in pixels from the optical axis in
 * the focal plane (x to the right, y down). `size` must be a power of two.
 */
export function gerchbergSaxton(args: { size: number; spots: Spot[]; iterations: number; inputWaistFraction?: number; weighted?: boolean; rng: Rng }): GsResult {
  const n = args.size;
  const total = n * n;
  const sigma = (args.inputWaistFraction ?? 0.25) * n;
  const amp = new Float64Array(total);
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const dx = c - n / 2;
      const dy = r - n / 2;
      amp[r * n + c] = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
    }
  }
  const index = args.spots.map((s) => ((((Math.round(s.y) % n) + n) % n) * n + (((Math.round(s.x) % n) + n) % n)));
  const k = index.length;
  const weights = new Float64Array(k).fill(1);
  const re = new Float64Array(total);
  const im = new Float64Array(total);
  // Random starting phase
  const phase = new Float64Array(total);
  for (let i = 0; i < total; i += 1) phase[i] = (args.rng.next() * 2 - 1) * Math.PI;
  const history = new Float64Array(args.iterations);
  const spotAmp = new Float64Array(k);

  const forward = () => {
    for (let i = 0; i < total; i += 1) {
      re[i] = amp[i]! * Math.cos(phase[i]!);
      im[i] = amp[i]! * Math.sin(phase[i]!);
    }
    fft2(re, im, n, false);
  };

  for (let it = 0; it < args.iterations; it += 1) {
    forward();
    let mean = 0;
    for (let j = 0; j < k; j += 1) {
      spotAmp[j] = Math.hypot(re[index[j]!]!, im[index[j]!]!);
      mean += spotAmp[j]! / k;
    }
    let lo = Infinity;
    let hi = 0;
    for (let j = 0; j < k; j += 1) {
      const a2 = spotAmp[j]! * spotAmp[j]!;
      lo = Math.min(lo, a2);
      hi = Math.max(hi, a2);
      if (args.weighted !== false && spotAmp[j]! > 1e-12) weights[j] = weights[j]! * (mean / spotAmp[j]!);
    }
    history[it] = hi + lo > 0 ? 1 - (hi - lo) / (hi + lo) : 0;
    // Impose target amplitudes at the spots, zero elsewhere, keeping the phase.
    const tr = new Float64Array(total);
    const ti = new Float64Array(total);
    for (let j = 0; j < k; j += 1) {
      const p = Math.atan2(im[index[j]!]!, re[index[j]!]!);
      tr[index[j]!] = weights[j]! * Math.cos(p);
      ti[index[j]!] = weights[j]! * Math.sin(p);
    }
    fft2(tr, ti, n, true);
    for (let i = 0; i < total; i += 1) phase[i] = Math.atan2(ti[i]!, tr[i]!);
  }

  forward();
  const intensity = new Float64Array(total);
  let power = 0;
  for (let i = 0; i < total; i += 1) {
    intensity[i] = re[i]! * re[i]! + im[i]! * im[i]!;
    power += intensity[i]!;
  }
  const spotIntensity = new Float64Array(k);
  let inSpots = 0;
  let lo = Infinity;
  let hi = 0;
  for (let j = 0; j < k; j += 1) {
    spotIntensity[j] = intensity[index[j]!]!;
    inSpots += spotIntensity[j]!;
    lo = Math.min(lo, spotIntensity[j]!);
    hi = Math.max(hi, spotIntensity[j]!);
  }
  const meanSpot = inSpots / k;
  for (let j = 0; j < k; j += 1) spotIntensity[j] = spotIntensity[j]! / meanSpot;
  // Shift the displayed intensity so the optical axis is at the centre.
  const shifted = new Float64Array(total);
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) shifted[((r + n / 2) % n) * n + ((c + n / 2) % n)] = intensity[r * n + c]! / power;
  return {
    size: n,
    phase,
    intensity: shifted,
    spotIntensity,
    uniformityHistory: history,
    efficiency: inSpots / power,
    uniformity: hi + lo > 0 ? 1 - (hi - lo) / (hi + lo) : 0,
  };
}

/** Spots of a rectangular array in pixels, centred on the axis, with the given pitch. */
export function rectangularSpots(rows: number, cols: number, pitch: number): Spot[] {
  const out: Spot[] = [];
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) out.push({ x: (c - (cols - 1) / 2) * pitch, y: (r - (rows - 1) / 2) * pitch });
  return out;
}

/** Spacing between neighbouring focal spots in metres for a pixel pitch in the focal plane: lambda f / (N p). */
export function focalPixel(wavelength: number, focalLength: number, size: number, slmPitch: number): number {
  return (wavelength * focalLength) / (size * slmPitch);
}

/**
 * Relative intensity of the spot at frequency f of an AOD of centre frequency
 * f0 and bandwidth B: the diffraction efficiency rolls off as sinc^2 across
 * the band (a first-order model of the Bragg acceptance).
 */
export function aodEfficiency(f: number, f0: number, bandwidth: number): number {
  const x = (Math.PI * (f - f0)) / bandwidth;
  return x === 0 ? 1 : Math.pow(Math.sin(x) / x, 2);
}

/** Spots of a crossed-tone AOD array: intensity is the product of the two axes' tone powers. */
export function aodSpots(toneX: { position: number; power: number }[], toneY: { position: number; power: number }[]): { x: number; y: number; intensity: number }[] {
  const out: { x: number; y: number; intensity: number }[] = [];
  for (const ty of toneY) for (const tx of toneX) out.push({ x: tx.position, y: ty.position, intensity: tx.power * ty.power });
  return out;
}
