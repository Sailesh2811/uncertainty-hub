/**
 * Ions and atoms as machines, in closed forms and one small eigenproblem.
 * Chapter 3's figures and lab read from here. Units: V, MHz (as f, not ω),
 * µm, amu, Hz.
 *
 * Sources: Paul (1990) for the trap; James (1998) for ion chain equilibrium
 * and modes; Saffman, Walker and Mølmer (2010) for the Rydberg blockade.
 */
const AMU = 1.66054e-27
const E = 1.602177e-19
const K_COULOMB_E2 = 2.30708e-28 // e²/(4πε0), J·m

/** Mathieu stability parameter q = 2eV0 / (m r0² Ω²). Stable below ~0.908. */
export function stabilityQ(v0, rfMHz, r0Um, massAmu = 171) {
  const omega = 2 * Math.PI * rfMHz * 1e6
  const r0 = r0Um * 1e-6
  return (2 * E * v0) / (massAmu * AMU * r0 * r0 * omega * omega)
}

/** Radial secular frequency in MHz from q and the RF drive, small q: f_sec ≈ q·f_rf / (2√2). */
export const secularMHz = (q, rfMHz) => (q * rfMHz) / (2 * Math.SQRT2)

/** Length scale of a chain: l = (e²/(4πε0 m ω_z²))^(1/3), in µm. */
export function chainScaleUm(axialMHz, massAmu = 171) {
  const omega = 2 * Math.PI * axialMHz * 1e6
  return Math.cbrt(K_COULOMB_E2 / (massAmu * AMU * omega * omega)) * 1e6
}

/**
 * Equilibrium positions of N ions in a harmonic axial well, dimensionless
 * (multiply by chainScaleUm). Damped Newton iteration on the potential,
 * whose Hessian is the axial mode matrix; a step never moves an ion by more
 * than half the smallest spacing, so ions cannot pass each other. Converges
 * to machine precision in a few dozen steps for N up to 60. (The earlier
 * fixed-step gradient descent diverged past about a dozen ions and returned
 * a chain that was not in equilibrium, with mode gaps that meant nothing.)
 */
export function equilibrium(n, iterations = 200) {
  if (n <= 1) return [0]
  // Start near the known scaling of the smallest spacing, 2.018 N^-0.559.
  const start = 2.4 * n ** -0.559
  let u = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * start)
  for (let it = 0; it < iterations; it += 1) {
    const g = u.map((ui, i) => {
      let s = ui
      for (let j = 0; j < n; j += 1) {
        if (j === i) continue
        const d = ui - u[j]
        s -= Math.sign(d) / (d * d)
      }
      return s
    })
    const dx = solveLinear(hessian(u), g)
    const maxStep = Math.max(...dx.map(Math.abs))
    const minSpacing = Math.min(...u.slice(1).map((x, i) => x - u[i]))
    const t = maxStep > 0.5 * minSpacing ? (0.5 * minSpacing) / maxStep : 1
    u = u.map((x, i) => x - t * dx[i])
    if (maxStep < 1e-13) break
  }
  return u
}

/** The axial Hessian of the chain potential, in units of m·ωz². */
function hessian(u) {
  const n = u.length
  const a = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n; i += 1) {
    let diag = 1
    for (let j = 0; j < n; j += 1) {
      if (j === i) continue
      const d3 = Math.abs(u[i] - u[j]) ** 3
      diag += 2 / d3
      a[i][j] = -2 / d3
    }
    a[i][i] = diag
  }
  return a
}

/** Gaussian elimination with partial pivoting. Small dense systems only. */
function solveLinear(mat, rhs) {
  const n = rhs.length
  const m = mat.map((r, i) => [...r, rhs[i]])
  for (let c = 0; c < n; c += 1) {
    let p = c
    for (let r = c + 1; r < n; r += 1) {
      if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
    }
    const tmp = m[c]
    m[c] = m[p]
    m[p] = tmp
    for (let r = c + 1; r < n; r += 1) {
      const f = m[r][c] / m[c][c]
      for (let k = c; k <= n; k += 1) m[r][k] -= f * m[c][k]
    }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r -= 1) {
    let s = m[r][n]
    for (let k = r + 1; k < n; k += 1) s -= m[r][k] * x[k]
    x[r] = s / m[r][r]
  }
  return x
}

/** Symmetric eigenvalues by cyclic Jacobi rotations. Fine for n ≤ 60. */
export function symmetricEigenvalues(mat) {
  const n = mat.length
  const a = mat.map((r) => r.slice())
  for (let sweep = 0; sweep < 60; sweep += 1) {
    let off = 0
    for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) off += a[i][j] * a[i][j]
    if (off < 1e-18) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(a[p][q]) < 1e-14) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1), s = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = a[k][p], akq = a[k][q]
          a[k][p] = c * akp - s * akq
          a[k][q] = s * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = a[p][k], aqk = a[q][k]
          a[p][k] = c * apk - s * aqk
          a[q][k] = s * apk + c * aqk
        }
      }
    }
  }
  return a.map((r, i) => r[i]).sort((x, y) => x - y)
}

/** Axial normal mode frequencies in units of the axial trap frequency. COM = 1, breathing = √3. */
export function axialModes(u) {
  return symmetricEigenvalues(hessian(u)).map((l) => Math.sqrt(Math.max(l, 0)))
}

/**
 * Transverse (sideways) mode frequencies in units of the axial frequency,
 * for a radial to axial frequency ratio beta (James 1998): each axial
 * eigenvalue μ² gives a transverse mode at √(β² + 1 − μ²). The highest is the
 * sideways centre of mass mode at β itself; the others fill a band beneath
 * it. Returns null if the chain would buckle into a zigzag (some β² + 1 − μ²
 * not positive). Sorted ascending.
 */
export function transverseModes(u, beta) {
  const sq = axialModes(u).map((m) => beta * beta + 1 - m * m)
  if (sq.some((x) => x <= 0)) return null
  return sq.map(Math.sqrt).sort((x, y) => x - y)
}

/**
 * A chain held in a line by a radial frequency the RF trap fixes. The axial
 * well is weakened as ions are added so that β² = margin·(μmax² − 1), which
 * keeps the chain straight with room to spare. That rule puts the N
 * transverse modes in a band from √((margin − 1)/margin) of the radial
 * frequency up to the radial frequency, whatever N is. Gates run on these
 * modes, and a gate that resolves one cannot be shorter than 1 / gap.
 */
export function chainForRadial(n, radialMHz, margin = 1.5) {
  const u = equilibrium(n)
  const muMax = axialModes(u)[n - 1]
  const beta = Math.max(Math.sqrt(margin * (muMax * muMax - 1)), 2)
  const axialMHz = radialMHz / beta
  const modesMHz = transverseModes(u, beta).map((m) => m * axialMHz)
  const minGapMHz = n > 1 ? Math.min(...modesMHz.slice(1).map((m, i) => m - modesMHz[i])) : Infinity
  return { u, axialMHz, modesMHz, minGapMHz }
}

/** The fastest gate that resolves one transverse mode, µs: 1/gap, floored at a 20 µs fast gate. */
export const gateFloorUs = (minGapMHz) => Math.max(20, 1 / minGapMHz)

/** Poisson probability mass. */
export function poisson(k, mean) {
  if (mean <= 0) return k === 0 ? 1 : 0
  let logp = -mean + k * Math.log(mean)
  for (let i = 2; i <= k; i += 1) logp -= Math.log(i)
  return Math.exp(logp)
}

/** Mean readout error for a photon threshold: bright counted dark, dark counted bright. */
export function readoutError(brightMean, darkMean, threshold) {
  let brightBelow = 0, darkAbove = 0
  for (let k = 0; k <= threshold; k += 1) brightBelow += poisson(k, brightMean)
  for (let k = 0; k <= threshold; k += 1) darkAbove += poisson(k, darkMean)
  return 0.5 * (brightBelow + (1 - darkAbove))
}

/** Best threshold for a pair of means. */
export function bestThreshold(brightMean, darkMean) {
  let best = 0, err = 1
  for (let t = 0; t < Math.ceil(brightMean) + 5; t += 1) {
    const e = readoutError(brightMean, darkMean, t)
    if (e < err) { err = e; best = t }
  }
  return { threshold: best, error: err }
}

// Rubidium 70S Rydberg pair: C6/h ≈ 8.6 × 10^11 Hz·µm⁶ (order of magnitude).
export const C6_HZ_UM6 = 8.6e11
/** Van der Waals shift in MHz at separation r µm. */
export const rydbergShiftMHz = (rUm) => C6_HZ_UM6 / rUm ** 6 / 1e6
/** Blockade radius in µm for Rabi frequency f_Ω in MHz: where the shift equals Ω. */
export const blockadeRadiusUm = (rabiMHz) => (C6_HZ_UM6 / (rabiMHz * 1e6)) ** (1 / 6)
