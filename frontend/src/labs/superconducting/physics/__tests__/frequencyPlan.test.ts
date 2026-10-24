import { test } from "vitest";
import assert from "node:assert/strict";
import { countCollisions } from "@site/components/chapters/figures/scMath.js";
import { colour, collidingEdges, collisionYield, fabricate, lattices, planned, rng } from "../frequencyPlan";

test("the two lattices have the same qubit count, and heavy hex has fewer couplers", () => {
  const { heavyHex, square } = lattices(2, 3);
  assert.equal(heavyHex.nodes.length, square.nodes.length);
  assert.ok(heavyHex.edges.length < square.edges.length);
});

test("the colouring never gives two coupled qubits the same target", () => {
  for (const l of Object.values(lattices(2, 3))) {
    const c = colour(l);
    for (const [a, b] of l.edges) assert.notEqual(c[a], c[b]);
  }
  // Heavy hex is bipartite (corners against midpoints): two colours suffice.
  assert.equal(Math.max(...colour(lattices(2, 3).heavyHex)) + 1, 2);
});

test("a perfect fabrication on a sensible plan has no collisions", () => {
  const { heavyHex, square } = lattices(2, 3);
  for (const l of [heavyHex, square]) {
    const r = collisionYield(l, 0.07, 0, 20);
    assert.equal(r.meanCollisions, 0);
    assert.equal(r.yield, 1);
  }
});

test("colliding edges agree with the chapter's count", () => {
  const { heavyHex } = lattices(2, 3);
  const freqs = fabricate(planned(colour(heavyHex), 0.07), 0.05, rng(3));
  assert.equal(collidingEdges(freqs, heavyHex.edges).length, countCollisions(freqs, heavyHex.edges, 0.33, 0.017));
});

test("yield falls as the spread grows, and heavy hex beats the square lattice", () => {
  const { heavyHex, square } = lattices(2, 3);
  const hh = [0.005, 0.02, 0.05].map((s) => collisionYield(heavyHex, 0.07, s).yield);
  assert.ok(hh[0]! >= hh[1]! && hh[1]! >= hh[2]!, hh.join(", "));
  const sq = collisionYield(square, 0.07, 0.02).yield;
  assert.ok(hh[1]! > sq, `heavy hex ${hh[1]} against square ${sq}`);
});
