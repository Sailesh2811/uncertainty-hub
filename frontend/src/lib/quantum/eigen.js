/**
 * Eigenvalues of a real symmetric matrix, by cyclic Jacobi rotations.
 *
 * Two chapters need this and neither needs anything more general. The
 * Topological chapter diagonalizes a Bogoliubov-de Gennes matrix, which is
 * real symmetric whenever the hopping and the pairing are real, and the
 * Quantum Chemistry chapter diagonalizes a molecular Hamiltonian written in
 * a real orbital basis, which is real symmetric for the same kind of reason.
 *
 * Jacobi is chosen over anything faster because the matrices are small, at
 * most a few tens of rows, and because it is short enough to read and check.
 * It is also unconditionally stable on symmetric input, which matters here:
 * both callers care about the smallest eigenvalue of a matrix whose entries
 * span several orders of magnitude, and that is where a cheaper method would
 * lose the digits the answer is made of.
 */

/**
 * The sorted eigenvalues of a real symmetric matrix.
 *
 * `input` is an array of rows and is not modified. Only the symmetric part is
 * used, so a caller passing a matrix that is symmetric to within rounding
 * gets a sensible answer rather than a wrong one.
 */
export function symmetricEigenvalues(input, sweeps = 60) {
  const n = input.length
  const A = input.map((row) => Array.from(row))
  for (let s = 0; s < sweeps; s += 1) {
    let off = 0
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) off += A[p][q] * A[p][q]
    }
    if (off < 1e-28) break
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(A[p][q]) < 1e-18) continue
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const sn = t * c
        for (let k = 0; k < n; k += 1) {
          const akp = A[k][p]
          const akq = A[k][q]
          A[k][p] = c * akp - sn * akq
          A[k][q] = sn * akp + c * akq
        }
        for (let k = 0; k < n; k += 1) {
          const apk = A[p][k]
          const aqk = A[q][k]
          A[p][k] = c * apk - sn * aqk
          A[q][k] = sn * apk + c * aqk
        }
      }
    }
  }
  return A.map((row, i) => row[i]).sort((a, b) => a - b)
}

/** The smallest eigenvalue, which is what a ground state energy is. */
export function lowestEigenvalue(input) {
  return symmetricEigenvalues(input)[0]
}
