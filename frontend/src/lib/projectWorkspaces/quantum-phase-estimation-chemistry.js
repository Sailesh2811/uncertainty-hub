// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/quantum-phase-estimation-chemistry/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => {
  const m = stdout.match(re)
  return m ? Number(m[1]) : null
}

export default [
  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/%\s*1/.test(code)) return { pass: false, message: 'phase_of still returns a placeholder. Wrap -E * tau / (2 * np.pi) into [0, 1) with % 1.0.' }
    const tau = num(stdout, /tau = ([\d.]+)/)
    if (tau == null || Math.abs(tau - 2.3051) > 5e-4) return { pass: false, message: 'tau should be 2.3051 for the equilibrium bond. Keep safe_tau as given.' }
    const phi0 = num(stdout, /ground: E = -?[\d.]+\s+phi = ([\d.]+)/)
    if (phi0 == null || Math.abs(phi0 - 0.417233) > 1e-5) {
      return { pass: false, message: `The ground-state phase should be 0.417233, and you printed ${phi0}. A value of 0.582767 means the sign of the exponent is flipped: U = exp(-i H tau) gives -E tau.` }
    }
    const back0 = num(stdout, /ground: .*back to (-?[\d.]+)/)
    const back1 = num(stdout, /excited: .*back to (-?[\d.]+)/)
    if (back0 == null || Math.abs(back0 + 1.137270) > 1e-5) return { pass: false, message: 'energy_of does not give the ground energy back. Unwrap phases of 0.5 and above by subtracting 1 before inverting.' }
    if (back1 == null || Math.abs(back1 - 0.479836) > 1e-5) {
      return { pass: false, message: `The excited energy should come back as 0.479836, and you got ${back1}. Its phase is above 0.5, so it must be unwrapped to a negative phase first.` }
    }
    return { pass: true, message: 'Both energies map to phases and back, and the window holds them. Now put a phase on a qubit.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/expm\s*\(\s*-1j\s*\*\s*H\b/.test(code.split('def p_zero')[0])) {
      return { pass: false, message: 'controlled_power is still a placeholder. Exponentiate the whole Hamiltonian: expm(-1j * H * tau * 2 ** j), then .control().' }
    }
    const rows = [...stdout.matchAll(/j = (\d): P\(0\) = ([\d.]+)\s+cos\^2\(pi 2\^j phi\) = ([\d.]+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print one line for each of j = 0, 1 and 2.' }
    for (const r of rows) {
      if (Math.abs(Number(r[2]) - Number(r[3])) > 1e-6) {
        return { pass: false, message: `At j = ${r[1]} the circuit gives P(0) = ${r[2]} but the kickback formula says ${r[3]}. If they differ by the same shift at every j, the identity term has been dropped.` }
      }
    }
    return { pass: true, message: 'Every power doubles the phase, exactly as the formula says, and the identity term matters once U is controlled. Now read all the bits at once.' }
  },

  ({ code: source, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/iqft\s*\(\s*qc\s*,\s*n\s*\)/.test(code)) return { pass: false, message: 'qpe_circuit never decodes the register. Finish it with iqft(qc, n).' }
    const k = num(stdout, /outcome k = (\d+)/)
    const p = num(stdout, /probability ([\d.]+)/)
    if (k === 0 && p != null && p > 0.99) return { pass: false, message: 'Every run gives k = 0, so the circuit is still empty. Superpose the counting qubits, apply the controlled powers, then iqft(qc, n).' }
    if (k === 37) return { pass: false, message: 'k = 37 is the mirror image of the right answer, 64 - 27: the phase has the wrong sign. U is exp(-1j * H * tau), with the minus.' }
    if (k === 23) return { pass: false, message: 'k = 23 comes from reading the bits in the wrong order: either qubit j is not controlling U^(2^j), or the swaps at the start of the inverse QFT are missing.' }
    if (k !== 27) return { pass: false, message: `The most likely outcome should be k = 27, and you got ${k}. Check that every counting qubit is in superposition and controls its own power.` }
    if (p == null || Math.abs(p - 0.732) > 0.002) return { pass: false, message: `Outcome 27 should carry probability 0.732, and you got ${p}.` }
    const E = num(stdout, /energy (-?[\d.]+) Ha/)
    if (E == null || Math.abs(E + 1.149923) > 1e-5) return { pass: false, message: 'k = 27 should report -1.149923 Ha. Check energy_of.' }
    return { pass: true, message: 'The ground energy to within half a bin, 12.7 mHa. Now find out what chemical accuracy costs, and what a bad input does.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const first = stdout.match(/n = +(\d+): error +[\d.]+ mHa +chemically accurate/)
    if (!first || Number(first[1]) !== 10) return { pass: false, message: 'The sweep should first reach chemical accuracy at n = 10.' }
    const hf = num(stdout, /Hartree-Fock input: ground energy in ([\d.]+)/)
    const ex = num(stdout, /exact ground input: ground energy in ([\d.]+)/)
    if (hf === 0) return { pass: false, message: 'ground_share still returns 0. Add up the probability of every outcome whose energy is within half a bin of E0.' }
    if (hf == null || hf > 0.5944 + 1e-4) return { pass: false, message: `From Hartree-Fock the share cannot exceed 0.5944, the state's overlap with the ground state, and you got ${hf}.` }
    if (ex == null || ex < hf + 0.1) return { pass: false, message: 'The exact ground input should find the ground energy far more often. Prepare it with prep_angle = np.arctan2(gX, gZ) + np.pi.' }
    return { pass: true, message: 'Ten bits for chemical accuracy, and no number of bits rescues a poor input. Last step: what this costs on a device.' }
  },

  ({ code: source, stdout, stderr, imageCount }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const code = live(source)
    if (!/range\s*\(\s*2\s*\*\*\s*j\s*\)/.test(code)) return { pass: false, message: 'repeated_circuit applies no evolutions yet. Append controlled_power(H, tau, 0) 2**j times from each counting qubit j.' }
    if (!imageCount) return { pass: false, message: 'No chart was made. Make sure the plot runs.' }
    const short = num(stdout, /computed classically:\s*(\d+) CNOTs/)
    const long = num(stdout, /repeated 2\^j times:\s*(\d+) CNOTs/)
    if (short !== 51) return { pass: false, message: `The six-qubit circuit transpiles to 51 CNOTs, and you got ${short}.` }
    if (long == null || long < 150) return { pass: false, message: `With U repeated 2^j times the count should be about 165 CNOTs, and you got ${long}.` }
    const rows = [...stdout.matchAll(/p = ([\d.]+): P\(k = 27\) = ([\d.]+), most likely k = (\d+)/g)]
    if (rows.length < 3) return { pass: false, message: 'Print a line for each of the three error rates.' }
    const at1 = rows.find((r) => Number(r[1]) === 0.01)
    if (!at1 || Math.abs(Number(at1[2]) - 0.513) > 0.02) return { pass: false, message: 'At 1% per CNOT outcome 27 should keep about 0.513 of the shots. Check the noise model is on every cx.' }
    if (rows.some((r) => Number(r[3]) !== 27)) return { pass: false, message: 'Outcome 27 should still be the most likely at every error rate here.' }
    return { pass: true, message: 'Project done. The right outcome survives 3% noise as the most likely one, but the circuit doubles with every bit of precision, which is why QPE waits for fault-tolerant hardware.' }
  },
]
