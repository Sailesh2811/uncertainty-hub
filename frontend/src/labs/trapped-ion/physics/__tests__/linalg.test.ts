import { test } from "vitest";
import assert from "node:assert/strict";
import { jacobiEigen, solveLinear } from "../linalg";

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

test("jacobiEigen finds the eigenvalues of a 2x2 symmetric matrix", () => {
  // [[2,1],[1,2]] has eigenvalues 1 and 3.
  const { values } = jacobiEigen(Float64Array.from([2, 1, 1, 2]), 2);
  close(values[0]!, 1);
  close(values[1]!, 3);
});

test("jacobiEigen returns orthonormal eigenvectors satisfying A v = lambda v", () => {
  const n = 4;
  const a = Float64Array.from([4, 1, 0, 2, 1, 3, 1, 0, 0, 1, 2, 1, 2, 0, 1, 5]);
  const { values, vectors } = jacobiEigen(a, n);
  for (let k = 0; k < n; k += 1) {
    let norm = 0;
    for (let i = 0; i < n; i += 1) {
      let av = 0;
      for (let j = 0; j < n; j += 1) av += a[i * n + j]! * vectors[j * n + k]!;
      close(av, values[k]! * vectors[i * n + k]!, 1e-9);
      norm += vectors[i * n + k]! ** 2;
    }
    close(norm, 1, 1e-9);
  }
});

test("jacobiEigen sorts eigenvalues ascending", () => {
  const { values } = jacobiEigen(Float64Array.from([5, 0, 0, 0, 1, 0, 0, 0, 3]), 3);
  assert.deepEqual(Array.from(values), [1, 3, 5]);
});

test("solveLinear solves a 3x3 system", () => {
  const x = solveLinear(Float64Array.from([2, 1, -1, -3, -1, 2, -2, 1, 2]), Float64Array.from([8, -11, -3]), 3);
  close(x[0]!, 2);
  close(x[1]!, 3);
  close(x[2]!, -1);
});
