/**
 * The QuTiP programs the chapter "Simulating Quantum Systems in QuTiP" shows,
 * each with the output the sandboxed worker printed when it ran them with
 * QuTiP 5.3 (backend/app/services/executor_worker.py). QutipChapter.test.jsx
 * holds every printed number to the closed forms in qutipChecks.js.
 *
 * Kept out of the chapter file because a module that exports components
 * must export only components (react-refresh).
 */

export const LISTINGS = {
  qobj: {
    title: 'Kets and operators',
    code: `import qutip as qt

ket0 = qt.basis(2, 0)
ket1 = qt.basis(2, 1)
plus = (ket0 + ket1).unit()

print(plus.dims, plus.shape)
print(plus.dag().shape)
print(qt.sigmaz().shape, qt.sigmaz().isherm)
print(round(qt.expect(qt.sigmaz(), ket0), 3))
print(round(qt.expect(qt.sigmaz(), plus), 3))
print(round(qt.expect(qt.sigmax(), plus), 3))
`,
    output: `[[2], [1]] (2, 1)
(1, 2)
(2, 2) True
1.0
0.0
1.0
`,
  },
  tensor: {
    title: 'Two qubits',
    code: `import qutip as qt

psi = qt.tensor(qt.basis(2, 0), qt.basis(2, 1))
print(psi.dims)

ZI = qt.tensor(qt.sigmaz(), qt.qeye(2))
IZ = qt.tensor(qt.qeye(2), qt.sigmaz())
print(round(qt.expect(ZI, psi), 3), round(qt.expect(IZ, psi), 3))

bell = (qt.tensor(qt.basis(2, 0), qt.basis(2, 0))
        + qt.tensor(qt.basis(2, 1), qt.basis(2, 1))).unit()
half = bell.ptrace(0)
print(half.full().real.round(3).tolist())
print(round(qt.entropy_vn(half, base=2), 3))
`,
    output: `[[2, 2], [1]]
1.0 -1.0
[[0.5, 0.0], [0.0, 0.5]]
1.0
`,
  },
  levels: {
    title: 'Energy levels of a driven qubit',
    code: `import qutip as qt

delta, omega = 3.0, 4.0
H = 0.5 * delta * qt.sigmaz() + 0.5 * omega * qt.sigmax()
energies, states = H.eigenstates()
print([round(float(e), 3) for e in energies])
print(round(float(energies[1] - energies[0]), 3))
print(round(abs(states[0].overlap(qt.basis(2, 1))) ** 2, 3))
`,
    output: `[-2.5, 2.5]
5.0
0.8
`,
  },
  rabi: {
    title: 'A Rabi oscillation',
    code: `import numpy as np
import qutip as qt

omega = 2 * np.pi
H = 0.5 * omega * qt.sigmax()
P1 = qt.basis(2, 1) * qt.basis(2, 1).dag()
times = [0, 0.25, 0.5, 0.75, 1.0]
result = qt.sesolve(H, qt.basis(2, 0), times, e_ops=[P1])
print([round(float(p), 3) for p in result.expect[0]])
`,
    output: `[0.0, 0.5, 1.0, 0.5, 0.0]
`,
  },
  lowering: {
    title: 'Which way is down',
    code: `import qutip as qt

ket1 = qt.basis(2, 1)
print((qt.destroy(2) * ket1).full().real.ravel().tolist())
print((qt.sigmam() * ket1).full().real.ravel().tolist())
print((qt.sigmam() * qt.basis(2, 0)).full().real.ravel().tolist())
`,
    output: `[1.0, 0.0]
[0.0, 0.0]
[0.0, 1.0]
`,
  },
  decay: {
    title: 'T1 and T2 with mesolve',
    code: `import numpy as np
import qutip as qt

T1, Tphi = 10.0, 20.0
a = qt.destroy(2)
c_ops = [np.sqrt(1 / T1) * a, np.sqrt(1 / (2 * Tphi)) * qt.sigmaz()]
plus = (qt.basis(2, 0) + qt.basis(2, 1)).unit()
times = [0, 10, 20]
H = 0 * qt.sigmaz()
r = qt.mesolve(H, plus, times, c_ops, e_ops=[a.dag() * a, qt.sigmax()])
print([round(float(p), 3) for p in r.expect[0]])
print([round(float(x), 3) for x in r.expect[1]])
`,
    output: `[0.5, 0.184, 0.068]
[1.0, 0.368, 0.135]
`,
  },
  cavity: {
    title: 'A leaky cavity',
    code: `import numpy as np
import qutip as qt

N, alpha, kappa = 15, 2.0, 0.5
a = qt.destroy(N)
psi0 = qt.coherent(N, alpha)
times = [0, 1, 2, 4]
H = 0 * a.dag() * a
r = qt.mesolve(H, psi0, times, [np.sqrt(kappa) * a], e_ops=[a.dag() * a])
print([round(float(n), 3) for n in r.expect[0]])
`,
    output: `[4.0, 2.426, 1.472, 0.541]
`,
  },
  truncation: {
    title: 'How many levels',
    code: `import qutip as qt

for N in (3, 5, 10, 20):
    psi = qt.coherent(N, 2.0)
    print(N, round(float(qt.expect(qt.num(N), psi)), 3))
`,
    output: `3 1.721
5 3.193
10 3.989
20 4.0
`,
  },
  jc: {
    title: 'Vacuum Rabi oscillation',
    code: `import numpy as np
import qutip as qt

N, g = 5, 2 * np.pi * 0.25
a = qt.tensor(qt.destroy(N), qt.qeye(2))
sm = qt.tensor(qt.qeye(N), qt.destroy(2))
H = g * (a.dag() * sm + a * sm.dag())
psi0 = qt.tensor(qt.basis(N, 0), qt.basis(2, 1))
times = [0, 0.5, 1, 1.5, 2]
r = qt.sesolve(H, psi0, times, e_ops=[sm.dag() * sm, a.dag() * a])
print([round(float(p), 3) for p in r.expect[0]])
print([round(float(n), 3) for n in r.expect[1]])
`,
    output: `[1.0, 0.5, 0.0, 0.5, 1.0]
[0.0, 0.5, 1.0, 0.5, 0.0]
`,
  },
  convergence: {
    title: 'A convergence check',
    code: `import numpy as np
import qutip as qt

g = 2 * np.pi * 0.25
for N in (2, 3, 4):
    a = qt.tensor(qt.destroy(N), qt.qeye(2))
    sm = qt.tensor(qt.qeye(N), qt.destroy(2))
    H = g * (a.dag() * sm + a * sm.dag())
    psi0 = qt.tensor(qt.basis(N, 1), qt.basis(2, 1))
    r = qt.sesolve(H, psi0, [0, 0.5], e_ops=[sm.dag() * sm])
    print(N, round(float(r.expect[0][-1]), 3))
`,
    output: `2 1.0
3 0.197
4 0.197
`,
  },
}
