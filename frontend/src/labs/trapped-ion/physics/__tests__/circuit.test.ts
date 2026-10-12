import { test } from "vitest";
import assert from "node:assert/strict";
import {
  simulate,
  probabilities,
  compile,
  runCircuit,
  lineRoutingOverhead,
  type Circuit,
} from "../circuit";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const bell: Circuit = { qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }, { kind: "measure", q: [0] }, { kind: "measure", q: [1] }] };

test("a Bell circuit gives equal weight to 00 and 11 and none to 01, 10", () => {
  const p = probabilities(simulate(bell));
  close(p[0]!, 0.5, 1e-12);
  close(p[3]!, 0.5, 1e-12);
  close(p[1]!, 0, 1e-12);
  close(p[2]!, 0, 1e-12);
});

test("a three-qubit GHZ circuit puts weight only on 000 and 111", () => {
  const ghz: Circuit = { qubits: 3, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }, { kind: "cnot", q: [1, 2] }] };
  const p = probabilities(simulate(ghz));
  close(p[0]!, 0.5, 1e-12);
  close(p[7]!, 0.5, 1e-12);
});

test("an X rotation by pi flips |0> to |1>", () => {
  const p = probabilities(simulate({ qubits: 1, gates: [{ kind: "rx", q: [0], theta: Math.PI }] }));
  close(p[1]!, 1, 1e-12);
});

test("the XX gate at pi/4 entangles |00> into an equal superposition of 00 and 11", () => {
  const p = probabilities(simulate({ qubits: 2, gates: [{ kind: "ms", q: [0, 1], theta: Math.PI / 4 }] }));
  close(p[0]!, 0.5, 1e-12);
  close(p[3]!, 0.5, 1e-12);
});

test("the native decomposition reproduces CNOT, H and the rotations exactly", () => {
  const circuits: Circuit[] = [
    { qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }] },
    { qubits: 2, gates: [{ kind: "rx", q: [1], theta: 0.7 }, { kind: "cnot", q: [1, 0] }, { kind: "ry", q: [0], theta: 1.1 }] },
    { qubits: 3, gates: [{ kind: "h", q: [2] }, { kind: "cnot", q: [2, 0] }, { kind: "cnot", q: [0, 1] }] },
  ];
  for (const c of circuits) {
    const ideal = simulate(c);
    const native = simulate({ qubits: c.qubits, gates: compile(c).native });
    // |<ideal|native>| = 1 up to a global phase.
    let re = 0;
    let im = 0;
    for (let i = 0; i < ideal.re.length; i += 1) {
      re += ideal.re[i]! * native.re[i]! + ideal.im[i]! * native.im[i]!;
      im += ideal.re[i]! * native.im[i]! - ideal.im[i]! * native.re[i]!;
    }
    close(Math.hypot(re, im), 1, 1e-9);
  }
});

test("the compiled schedule contains one MS gate per CNOT, zero-length virtual Z rotations and a detection window", () => {
  const sched = compile(bell).schedule;
  assert.equal(sched.filter((e) => e.kind === "ms").length, 1);
  assert.ok(sched.some((e) => e.kind === "detect"));
  for (const e of sched.filter((x) => x.kind === "virtual-z")) assert.equal(e.duration, 0);
  for (let i = 1; i < sched.length; i += 1) assert.ok(sched[i]!.start >= sched[i - 1]!.start);
});

const quiet = { twoQubitError: 0, oneQubitError: 0, readoutFlip: 0 };

test("noiseless sampling produces only correct outcomes and respects the shot count", () => {
  const r = runCircuit(bell, { shots: 400, seed: 3, errors: quiet });
  const total = Object.values(r.counts).reduce((a, b) => a + b, 0);
  assert.equal(total, 400);
  assert.equal(r.counts["01"] ?? 0, 0);
  assert.equal(r.counts["10"] ?? 0, 0);
  assert.ok(Math.abs((r.counts["00"] ?? 0) - 200) < 60);
});

test("seeded runs are reproducible", () => {
  const a = runCircuit(bell, { shots: 100, seed: 9, errors: quiet });
  const b = runCircuit(bell, { shots: 100, seed: 9, errors: quiet });
  assert.deepEqual(a.counts, b.counts);
});

test("gate and readout errors leak weight into 01 and 10", () => {
  const r = runCircuit(bell, { shots: 4000, seed: 2, errors: { twoQubitError: 0.1, oneQubitError: 0.02, readoutFlip: 0.02 } });
  assert.ok((r.counts["01"] ?? 0) + (r.counts["10"] ?? 0) > 40);
});

test("a nearest-neighbour line needs SWAPs for distant pairs while all-to-all does not", () => {
  const c: Circuit = { qubits: 5, gates: [{ kind: "cnot", q: [0, 4] }] };
  const o = lineRoutingOverhead(c);
  assert.equal(o.allToAll, 1);
  assert.equal(o.swaps, 3);
  assert.equal(o.line, 1 + 3 * 3);
});

test("adjacent pairs need no routing", () => {
  const c: Circuit = { qubits: 3, gates: [{ kind: "cnot", q: [0, 1] }, { kind: "cnot", q: [1, 2] }] };
  const o = lineRoutingOverhead(c);
  assert.equal(o.swaps, 0);
  assert.equal(o.line, 2);
});

test("a QCCD layout inserts shuttle events when partners sit in different zones", () => {
  const c: Circuit = { qubits: 4, gates: [{ kind: "cnot", q: [0, 3] }] };
  const s = compile(c, { layout: "qccd", zoneSize: 2 }).schedule;
  assert.ok(s.some((e) => e.kind === "shuttle"));
  assert.equal(compile(c, { layout: "chain" }).schedule.some((e) => e.kind === "shuttle"), false);
});

