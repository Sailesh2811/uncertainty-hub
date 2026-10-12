import { test } from "vitest";
import assert from "node:assert/strict";
import { simulate, probabilities, lineRoutingOverhead, type Circuit, type Gate } from "../circuit";
import { lowerNeutral } from "../schedule";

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

test("CZ puts a minus sign on 11 only, and CCZ on 111 only", () => {
  const plus = (n: number): Gate[] => Array.from({ length: n }, (_, q): Gate => ({ kind: "h", q: [q] }));
  const cz = simulate({ qubits: 2, gates: [...plus(2), { kind: "cz", q: [0, 1] }] });
  close(cz.re[3]!, -0.5, 1e-12);
  for (const i of [0, 1, 2]) close(cz.re[i]!, 0.5, 1e-12);
  const ccz = simulate({ qubits: 3, gates: [...plus(3), { kind: "ccz", q: [0, 1, 2] }] });
  const a = Math.SQRT1_2 ** 3;
  close(ccz.re[7]!, -a, 1e-12);
  for (let i = 0; i < 7; i += 1) close(ccz.re[i]!, a, 1e-12);
});

test("CZ with Hadamards on the target is a CNOT", () => {
  const viaCz = simulate({ qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "h", q: [1] }, { kind: "cz", q: [0, 1] }, { kind: "h", q: [1] }] });
  const direct = simulate({ qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }] });
  for (let i = 0; i < 4; i += 1) {
    close(viaCz.re[i]!, direct.re[i]!, 1e-12);
    close(viaCz.im[i]!, direct.im[i]!, 1e-12);
  }
});

test("the native decomposition reproduces CNOT, H and the rotations up to a global phase", () => {
  const circuits: Circuit[] = [
    { qubits: 2, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }] },
    { qubits: 2, gates: [{ kind: "rx", q: [1], theta: 0.7 }, { kind: "cnot", q: [1, 0] }, { kind: "ry", q: [0], theta: 1.1 }] },
    { qubits: 3, gates: [{ kind: "h", q: [2] }, { kind: "cnot", q: [2, 0] }, { kind: "cnot", q: [0, 1] }, { kind: "ccz", q: [0, 1, 2] }] },
  ];
  for (const c of circuits) {
    const ideal = simulate(c);
    const native = simulate({ qubits: c.qubits, gates: c.gates.flatMap((g) => lowerNeutral(g) as Gate[]) });
    let re = 0;
    let im = 0;
    for (let i = 0; i < ideal.re.length; i += 1) {
      re += ideal.re[i]! * native.re[i]! + ideal.im[i]! * native.im[i]!;
      im += ideal.re[i]! * native.im[i]! - ideal.im[i]! * native.re[i]!;
    }
    close(Math.hypot(re, im), 1, 1e-9);
  }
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
