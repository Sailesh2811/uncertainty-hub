import { useCallback, useMemo, useState } from 'react'
import {
  Atom, Compass, Wand2, ArrowRight, Check, Target, Play, RotateCcw, Cpu,
} from 'lucide-react'
import {
  molecule, normBound, safeTau, energyOf, binWidth, aliases, bitsForAccuracy,
  idealDistribution, nearestBin, successWithin, circuitCost, noisyCounts,
  phaseOf, CHEMICAL_ACCURACY,
} from '../../lib/quantum/qpeChemistry.js'
import { railKeyDown } from './labRail.js'

// Interactive instrument for the phase estimation project (intermediate).
//
// The lab this replaces had no Hamiltonian in it. Its "molecule" buttons set a
// phase from a hard-coded energy, and the readout then used that same energy
// to decide which branch of the answer to show, so the lab could only ever
// return the number it had been given. It also offered two sliders for the
// same phase and promised that each extra counting qubit halves the error,
// which is true of the bin width and not of the error for a fixed phase.
//
// Here the Hamiltonian is H2's, computed from its integrals at the bond length
// the student picks (lib/quantum/h2Vqe.js, shared with the VQE project), and
// everything else comes from lib/quantum/qpeChemistry.js, which the code
// track mirrors and which is checked against Qiskit and Aer in its test.
//
// Three modules, three questions:
//   1. **Molecule**: which Hamiltonian, and which input state.
//   2. **Precision**: the circuit, the energy window and how many bits it
//      needs for chemical accuracy.
//   3. **Cost and noise**: what the circuit costs when U^(2^j) cannot be
//      shortcut, and what gate and readout error do to the answer.

const STAGES = [
  { id: 'molecule', label: 'Molecule' },
  { id: 'precision', label: 'Precision' },
  { id: 'hardware', label: 'Cost and noise' },
]

const EQ = 0.7414
const STRETCHED = 2.5
const N_MIN = 3
const N_MAX = 10
const SHOTS = 1000
// Work budget for one noisy run, in amplitude updates. A 10-qubit circuit
// with a thousand repeated evolutions would otherwise lock the page.
const BUDGET = 1.5e8
const WINDOWS = [
  { id: 1, label: 'Safe window', note: 'from the norm bound' },
  { id: 2, label: 'Half the window', note: 'twice the time' },
]
const ERRORS = [0, 0.001, 0.003, 0.01, 0.03]

const mha = (v) => `${(v * 1000).toFixed(1)} mHa`
const pct = (v, d = 0) => (v == null ? '--' : `${(v * 100).toFixed(d)}%`)
const fixed = (v, d = 5) => (v == null ? '--' : v.toFixed(d))

/* The circuit, drawn as a circuit. Counting wires on top, the molecule's qubit
   below. Each counting qubit controls its own power of U. When the power is
   not compressed into one gate, the box says how many runs of U it stands for,
   because that is what the hardware would actually have to do. */
function QpeCircuit({ n, theta, compressed }) {
  const rowH = 20
  const headW = 38
  const colW = 40
  const prep = theta ? 1 : 0
  const cols = 1 + prep + n + 2
  const W = headW + colW * cols + 10
  const y = (q) => 18 + q * rowH
  const tY = y(n) + 8
  const H = tY + 32
  const cx = (i) => headW + colW * i + colW / 2
  const qftCol = 1 + prep + n
  const power = (j) => (2 ** j).toLocaleString()

  return (
    <div className="qpc-circuit" tabIndex={0} role="region" aria-label="Phase estimation circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Phase estimation circuit">
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text x="4" y={y(q) + 3} className="qpc-wire-label">q{q}</text>
            <line x1={headW - 6} y1={y(q)} x2={W - 6} y2={y(q)} className="qpc-wire" />
            <rect x={cx(0) - 9} y={y(q) - 8} width="18" height="16" rx="3" className="qpc-gate" />
            <text x={cx(0)} y={y(q) + 4} textAnchor="middle" className="qpc-gate-text">H</text>
          </g>
        ))}
        <text x="4" y={tY + 3} className="qpc-wire-label">H₂</text>
        <line x1={headW - 6} y1={tY} x2={W - 6} y2={tY} className="qpc-wire is-target" />
        {prep === 1 && (
          <g>
            <rect x={cx(1) - 15} y={tY - 9} width="30" height="18" rx="3" className="qpc-gate" />
            <text x={cx(1)} y={tY + 4} textAnchor="middle" className="qpc-gate-text">RY</text>
          </g>
        )}
        {Array.from({ length: n }, (_, j) => {
          const x = cx(1 + prep + j)
          return (
            <g key={`u${j}`}>
              <line x1={x} y1={y(j)} x2={x} y2={tY} className="qpc-link" />
              <circle cx={x} cy={y(j)} r="3.2" className="qpc-dot" />
              <rect x={x - 17} y={tY - 9} width="34" height="18" rx="3"
                className={`qpc-gate${compressed ? '' : ' is-repeated'}`} />
              <text x={x} y={tY + 4} textAnchor="middle" className="qpc-gate-text">
                {compressed
                  ? <>U<tspan dy="-4" className="qpc-gate-sup">{power(j)}</tspan></>
                  : `U×${power(j)}`}
              </text>
            </g>
          )
        })}
        <rect x={cx(qftCol) - 15} y={y(0) - 10} width="30" height={(n - 1) * rowH + 20} rx="4" className="qpc-gate is-block" />
        <text x={cx(qftCol)} y={y(0) + ((n - 1) * rowH) / 2 + 4} textAnchor="middle" className="qpc-gate-text">QFT†</text>
        {Array.from({ length: n }, (_, q) => (
          <g key={`m${q}`}>
            <rect x={cx(qftCol + 1) - 9} y={y(q) - 8} width="18" height="16" rx="3" className="qpc-gate is-meter" />
            <path d={`M${cx(qftCol + 1) - 5} ${y(q) + 3} a 5 5 0 0 1 10 0`} className="qpc-meter-arc" />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* The outcome axis is an energy axis, which is the point of the exercise: every
   integer the register can report is one candidate energy. Bars are the exact
   probabilities; the dots are what the last run measured. */
function EnergyChart({ ideal, counts, n, tau, mol }) {
  const W = 480
  const H = 190
  const pad = 28
  const N = 2 ** n
  // Order the outcomes by the energy they report, low to high.
  const order = Array.from({ length: N }, (_, k) => k).sort((a, b) => energyOf(a / N, tau) - energyOf(b / N, tau))
  const total = counts ? counts.reduce((s, v) => s + v, 0) : 0
  const measured = counts ? Array.from(counts, (v) => v / total) : null
  const max = Math.max(...ideal, ...(measured || [0]), 1e-9)
  const lo = -Math.PI / tau
  const hi = Math.PI / tau
  const xOfE = (E) => pad + ((E - lo) / (hi - lo)) * (W - pad - 10)
  const yOf = (p) => H - pad - (p / max) * (H - pad - 20)
  const wide = N > 128

  return (
    <div className="qpc-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Probability of each reported energy">
        <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} className="qpc-axis" />
        {[mol.E0, mol.E1].map((E, i) => (
          E >= lo && E < hi
            ? <g key={i}>
              <line x1={xOfE(E)} y1={12} x2={xOfE(E)} y2={H - pad} className="qpc-level" />
              <text x={xOfE(E) + 3} y={20} className="qpc-level-text">{i === 0 ? 'ground' : 'excited'}</text>
            </g>
            : null
        ))}
        {order.map((k) => {
          const x = xOfE(energyOf(k / N, tau))
          return ideal[k] > max * 0.003
            ? <line key={k} x1={x} y1={H - pad} x2={x} y2={yOf(ideal[k])} className={`qpc-bar${wide ? ' is-thin' : ''}`} />
            : null
        })}
        {measured && order.map((k) => (
          measured[k] > 0
            ? <circle key={`m${k}`} cx={xOfE(energyOf(k / N, tau))} cy={yOf(measured[k])} r="2.6" className="qpc-shot" />
            : null
        ))}
        <text x={pad} y={H - 9} className="qpc-axis-text">{lo.toFixed(2)} Ha</text>
        <text x={W - 8} y={H - 9} textAnchor="end" className="qpc-axis-text">{hi.toFixed(2)} Ha</text>
      </svg>
      <span className="qrng-screen-hint">
        Every outcome k is a candidate energy. Bars are the exact probabilities, dots are the
        fraction of your last run that landed there, and the lines mark the true levels.
      </span>
    </div>
  )
}

export default function QPELab() {
  const [R, setR] = useState(EQ)
  const [prep, setPrep] = useState('hf')
  const [n, setN] = useState(6)
  const [windowId, setWindowId] = useState(1)
  const [compressed, setCompressed] = useState(true)
  const [p2, setP2] = useState(0)
  const [readout, setReadout] = useState(0)
  const [stage, setStage] = useState('molecule')
  const [run, setRun] = useState(null)

  const mol = useMemo(() => molecule(R), [R])
  const tau = useMemo(() => safeTau(mol) * windowId, [mol, windowId])
  const theta = prep === 'hf' ? 0 : mol.groundAngle
  const ideal = useMemo(() => idealDistribution(mol, tau, n, theta), [mol, tau, n, theta])
  const best = useMemo(() => nearestBin(mol, tau, n), [mol, tau, n])
  const pIdeal = useMemo(() => successWithin(ideal, mol, tau, n, binWidth(tau, n) / 2 + 1e-12), [ideal, mol, tau, n])
  const cost = useMemo(() => circuitCost(n, { compressed }), [n, compressed])
  const bits = bitsForAccuracy(tau)
  const aliased = aliases(mol, tau)
  const noisy = p2 > 0 || readout > 0

  const fresh = (fn) => (...args) => { setRun(null); fn(...args) }
  const changeR = fresh(setR)
  const changePrep = fresh(setPrep)
  const changeN = fresh(setN)
  const changeWindow = fresh(setWindowId)
  const changeCompressed = fresh(setCompressed)
  const changeP2 = fresh(setP2)
  const changeReadout = fresh(setReadout)

  // Run the circuit. `over` lets a coach action change the settings and run in
  // the same click, so its label can promise both.
  const shoot = useCallback((over = {}) => {
    const r = over.R ?? R
    const nn = over.n ?? n
    const pr = over.prep ?? prep
    const e2 = over.p2 ?? p2
    const m = molecule(r)
    const t = safeTau(m) * windowId
    const th = pr === 'hf' ? 0 : m.groundAngle
    // One noisy trajectory touches every amplitude once per gate.
    const work = 2 ** (nn + 1) * (circuitCost(nn, { compressed }).uses + nn * nn)
    const shots = e2 > 0 ? Math.max(100, Math.min(SHOTS, Math.floor(BUDGET / work))) : SHOTS
    const counts = noisyCounts(m, t, nn, { shots, p2: e2, readout, theta: th, compressed })
    let mode = 0
    for (let k = 1; k < counts.length; k += 1) if (counts[k] > counts[mode]) mode = k
    const energy = energyOf(mode / 2 ** nn, t)
    const nearGround = counts.reduce((s, c, k) => (
      Math.abs(energyOf(k / 2 ** nn, t) - m.E0) <= binWidth(t, nn) / 2 + 1e-12 ? s + c : s), 0) / shots
    if (over.R != null) setR(over.R)
    if (over.n != null) setN(over.n)
    if (over.prep != null) setPrep(over.prep)
    if (over.p2 != null) setP2(over.p2)
    setRun({ counts, shots, energy, error: energy - m.E0, nearGround, n: nn, R: r, prep: pr, p2: e2 })
  }, [R, n, prep, p2, readout, windowId, compressed])

  const stageDone = {
    molecule: run != null,
    precision: run != null && Math.abs(run.error) <= CHEMICAL_ACCURACY,
    hardware: run != null && run.p2 > 0,
  }

  let coach
  if (aliased) {
    coach = {
      text: <>The window is now {(2 * Math.PI / tau).toFixed(2)} Ha wide, narrower than the spectrum, so the excited state at {fixed(mol.E1, 3)} Ha wraps round and lands on a phase that reads as a different energy. The norm bound {fixed(normBound(mol), 3)} Ha is what a real run would use to rule that out.</>,
      cta: { label: 'Go back to the safe window', run: () => changeWindow(1) },
      jump: 'precision',
    }
  } else if (!run) {
    coach = {
      text: <>H₂ at {R.toFixed(2)} Å, started in the Hartree-Fock state. Run {SHOTS.toLocaleString()} shots and read the energy off the most common outcome. With {n} counting qubits each outcome is {mha(binWidth(tau, n))} wide, so expect to be off by up to half that.</>,
      cta: { label: `Run ${SHOTS.toLocaleString()} shots`, run: () => shoot() },
      jump: null,
    }
  } else if (Math.abs(run.error) > CHEMICAL_ACCURACY && n < Math.min(bits, N_MAX) && !run.p2) {
    coach = {
      text: <>The run reports {fixed(run.energy)} Ha, {mha(Math.abs(run.error))} from the exact energy. Chemical accuracy is 1.6 mHa, and at this window that needs {bits} counting qubits: each one halves the bin, which is the rounding error's ceiling.</>,
      cta: { label: `Use ${Math.min(bits, N_MAX)} counting qubits and run`, run: () => shoot({ n: Math.min(bits, N_MAX) }) },
      jump: 'precision',
    }
  } else if (run.R !== STRETCHED && run.prep === 'hf' && !run.p2) {
    coach = {
      text: <>{Math.abs(run.error) <= CHEMICAL_ACCURACY ? 'Chemically accurate.' : 'Close.'} The Hartree-Fock input is {pct(mol.hfGround, 1)} ground state here, so almost every shot lands near the ground energy. Stretch the bond and that stops being true, however many qubits you spend.</>,
      cta: { label: `Stretch to ${STRETCHED} Å and run`, run: () => shoot({ R: STRETCHED }) },
      jump: 'molecule',
    }
  } else if (run.prep === 'hf' && !run.p2) {
    coach = {
      text: <>At {STRETCHED} Å only {pct(run.nearGround)} of the shots land on the ground energy, because the Hartree-Fock state is only {pct(molecule(STRETCHED).hfGround)} ground state. The rest report the excited state. Phase estimation reads out whatever eigenstates the input contains, in proportion.</>,
      cta: { label: 'Start from the exact ground state and run', run: () => shoot({ prep: 'ground' }) },
      jump: 'molecule',
    }
  } else if (!run.p2) {
    coach = {
      text: <>With a good input every shot finds the ground energy. Now put the circuit on a device: at {n} counting qubits it is {cost.cx.toLocaleString()} CNOTs even with U<sup>2<sup>j</sup></sup> computed in one go, and each one can fail.</>,
      cta: { label: 'Add 1% gate error and run', run: () => shoot({ p2: 0.01 }) },
      jump: 'hardware',
    }
  } else {
    coach = {
      text: <>At {(run.p2 * 100).toFixed(1)}% per CNOT, {pct(run.nearGround)} of the shots land on the ground energy against {pct(pIdeal)} on perfect gates. The most common outcome can still be right, which is why repetition rescues a noisy QPE long after single shots have become unreliable.{compressed ? ' Switch off the shortcut to see what a real molecule would cost.' : ''}</>,
      cta: null,
      jump: 'hardware',
    }
  }

  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const survive = (1 - p2) ** cost.cx

  return (
    <div className="qrng-lab qpc-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Atom size={14} /> Phase estimation bench</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> H₂ at {R.toFixed(2)} Å</span>
            <span className={`qrng-lamp is-${prep === 'hf' ? 'idle' : 'ok'}`}>
              <span className="qrng-lamp-dot" /> {prep === 'hf' ? 'Hartree-Fock input' : 'exact ground input'}
            </span>
            <span className={`qrng-lamp is-${noisy ? 'warn' : 'idle'}`} role="status">
              <span className="qrng-lamp-dot" /> {noisy ? `${(p2 * 100).toFixed(1)}% per CNOT` : 'perfect gates'}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> read the ground-state energy of H₂ out of a phase to chemical
            accuracy, and find out what it costs in qubits, gates and a good starting state.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Energy from the run</span>
            <span className="qrng-readout-value">{run ? fixed(run.energy, 4) : '--'}</span>
            <span className="sr-only" aria-live="polite">
              {run ? `Run finished: ${fixed(run.energy, 4)} Hartree, off by ${mha(Math.abs(run.error))}.` : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="qpc-meta-line">Ha, most common of {run ? run.shots.toLocaleString() : SHOTS.toLocaleString()} shots</span>
              <span className="qpc-meta-line">exact {fixed(mol.E0)} Ha</span>
              {run && (
                <span className={`qpc-meta-line ${Math.abs(run.error) <= CHEMICAL_ACCURACY ? 'qpc-good' : 'qpc-bad'}`}>
                  off by {mha(Math.abs(run.error))}
                </span>
              )}
              <span className="qpc-meta-line">Hartree-Fock {fixed(mol.hf)} Ha</span>
            </span>
          </div>
          <div className="qpc-display">
            <EnergyChart ideal={ideal} counts={run ? run.counts : null} n={n} tau={tau} mol={mol} />
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Counting qubits <strong>{n}</strong> (bins {mha(binWidth(tau, n))} wide)</span>
            <input type="range" min={N_MIN} max={N_MAX} step="1" value={n}
              onChange={(e) => changeN(Number(e.target.value))} aria-label="Counting qubits"
              aria-valuetext={`${n} counting qubits, bins ${mha(binWidth(tau, n))} wide`} />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => shoot()}>
              <Play size={15} /> Run {SHOTS.toLocaleString()} shots
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setRun(null)}
              disabled={!run} aria-label="Clear the run" title="Clear the run">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Next step</span>
          {coach.text}
        </p>
        <div className="qrng-coach-actions">
          {coach.cta && (
            <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={coach.cta.run}>
              <Wand2 size={13} /> {coach.cta.label}
            </button>
          )}
          {coach.jump && coach.jump !== stage && (
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
              Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'molecule' && <span className="qrng-rail-note">{R.toFixed(2)} Å</span>}
              {st.id === 'precision' && <span className="qrng-rail-note">{bits} bits for 1.6 mHa</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cost.cx.toLocaleString()} CNOTs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'molecule' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The Hamiltonian and the input state</span>
              </header>
              <p className="qrng-alpha-note">
                After the symmetry reduction H₂ in a minimal basis is one qubit:
                H = g<sub>I</sub> I + g<sub>Z</sub> Z + g<sub>X</sub> X, with |0⟩ the Hartree-Fock
                determinant. The coefficients come from the molecule's integrals at this bond length,
                the same numbers the VQE project uses. Phase estimation runs U = e<sup>−iHτ</sup>.
              </p>
              <label className="qrng-shots">
                <span>Bond length <strong>{R.toFixed(2)} Å</strong></span>
                <input type="range" min="0.3" max="2.5" step="0.01" value={R}
                  onChange={(e) => changeR(Number(e.target.value))} aria-label="Bond length"
                  aria-valuetext={`${R.toFixed(2)} ångström`} />
              </label>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                <button type="button" aria-pressed={prep === 'hf'} className={prep === 'hf' ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                  onClick={() => changePrep('hf')}>Hartree-Fock input</button>
                <button type="button" aria-pressed={prep === 'ground'} className={prep === 'ground' ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                  onClick={() => changePrep('ground')}>Exact ground state input</button>
              </div>
              <div className="qpc-two">
                <table className="lab-facts">
                  <tbody>
                    <tr><th>g<sub>I</sub>, g<sub>Z</sub>, g<sub>X</sub></th><td>{fixed(mol.gI, 4)}, {fixed(mol.gZ, 4)}, {fixed(mol.gX, 4)}</td></tr>
                    <tr><th>Ground energy</th><td>{fixed(mol.E0)} Ha</td></tr>
                    <tr><th>Excited energy</th><td>{fixed(mol.E1)} Ha</td></tr>
                    <tr><th>Hartree-Fock energy</th><td>{fixed(mol.hf)} Ha<small> {mha(mol.hf - mol.E0)} above</small></td></tr>
                  </tbody>
                </table>
                <table className="lab-facts">
                  <tbody>
                    <tr>
                      <th>Hartree-Fock is ground state</th>
                      <td className={mol.hfGround > 0.9 ? 'qpc-good' : 'qpc-bad'}>{pct(mol.hfGround, 1)}</td>
                    </tr>
                    <tr>
                      <th>A run finds the ground energy</th>
                      <td>{pct(prep === 'hf' ? mol.hfGround : 1)}<small> at most, however many qubits</small></td>
                    </tr>
                    <tr>
                      <th>Where the exact state comes from</th>
                      <td><small>here, from diagonalising; on a real machine, from VQE or adiabatic preparation</small></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {stage === 'precision' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The circuit, the window and the bits</span>
              </header>
              <p className="qrng-alpha-note">
                A phase only exists modulo 1, so the energies the register can report fill a window
                2π/τ wide. τ is chosen so the window covers ±{fixed(normBound(mol), 3)} Ha, the sum of
                the Pauli weights, which bounds every eigenvalue without diagonalising anything.
              </p>
              <QpeCircuit n={n} theta={theta} compressed={compressed} />
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                {WINDOWS.map((w) => (
                  <button key={w.id} type="button" aria-pressed={windowId === w.id} className={windowId === w.id ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                    onClick={() => changeWindow(w.id)}>{w.label}</button>
                ))}
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Evolution time τ</th><td>{fixed(tau, 3)} per Hartree</td></tr>
                  <tr>
                    <th>Energy window</th>
                    <td className={aliased ? 'qpc-bad' : undefined}>
                      {fixed(-Math.PI / tau, 3)} to {fixed(Math.PI / tau, 3)} Ha
                      {aliased && <small> the excited state falls outside and aliases</small>}
                    </td>
                  </tr>
                  <tr><th>Ground-state phase</th><td>{fixed(phaseOf(mol.E0, tau), 5)}<small> read as k over {(2 ** n).toLocaleString()}</small></td></tr>
                  <tr><th>Nearest outcome</th><td>k = {best.k}, reporting {fixed(best.energy)} Ha<small> {mha(Math.abs(best.energy - mol.E0))} off</small></td></tr>
                  <tr><th>Chance of that outcome</th><td>{pct(pIdeal, 1)}<small> the rest leaks into neighbouring bins</small></td></tr>
                  <tr><th>Bits for chemical accuracy</th><td>{bits}<small> bin width 2π/(τ2ⁿ) at most 3.2 mHa</small></td></tr>
                </tbody>
              </table>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What it costs, and what breaks</span>
              </header>
              <p className="qrng-alpha-note">
                This Hamiltonian is one qubit, so U<sup>2<sup>j</sup></sup> can be computed on a laptop
                and applied as a single controlled gate. A real molecule has no such shortcut: U
                <sup>2<sup>j</sup></sup> means running the evolution 2<sup>j</sup> times, so every extra
                bit of precision doubles the depth.
              </p>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                <button type="button" aria-pressed={compressed} className={compressed ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                  onClick={() => changeCompressed(true)}>U to the power computed classically</button>
                <button type="button" aria-pressed={!compressed} className={!compressed ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                  onClick={() => changeCompressed(false)}>U repeated, as a real molecule needs</button>
              </div>
              <div className="qpc-two">
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Qubits</th><td>{cost.qubits}<small> {n} counting and 1 for H₂</small></td></tr>
                    <tr><th>Controlled evolutions</th><td>{cost.uses.toLocaleString()}</td></tr>
                    <tr><th>CNOTs in them</th><td>{cost.ladderCx.toLocaleString()}<small> two per controlled evolution</small></td></tr>
                    <tr><th>CNOTs in the inverse QFT</th><td>{cost.qftCx.toLocaleString()}</td></tr>
                    <tr><th>Total</th><td className="qpc-bad">{cost.cx.toLocaleString()}</td></tr>
                    <tr>
                      <th>At chemical accuracy ({bits} bits)</th>
                      <td>{circuitCost(bits, { compressed: false }).cx.toLocaleString()}<small> without the shortcut</small></td>
                    </tr>
                  </tbody>
                </table>
                <div className="qpc-device">
                  <label className="qrng-shots">
                    <span>Error per CNOT <strong>{p2 ? `${(p2 * 100).toFixed(1)}%` : 'none'}</strong></span>
                    <input type="range" min="0" max={ERRORS.length - 1} step="1"
                      value={Math.max(0, ERRORS.indexOf(p2))}
                      onChange={(e) => changeP2(ERRORS[Number(e.target.value)])} aria-label="Error per CNOT"
                      aria-valuetext={p2 ? `${(p2 * 100).toFixed(1)} percent per CNOT` : 'no error'} />
                  </label>
                  <label className="qrng-shots">
                    <span>Readout error <strong>{readout ? `${(readout * 100).toFixed(0)}%` : 'none'}</strong></span>
                    <input type="range" min="0" max="0.05" step="0.01" value={readout}
                      onChange={(e) => changeReadout(Number(e.target.value))} aria-label="Readout error"
                      aria-valuetext={readout ? `${(readout * 100).toFixed(0)} percent readout error` : 'no readout error'} />
                  </label>
                  <table className="lab-facts">
                    <tbody>
                      <tr><th>Circuit runs with no gate error</th><td>{pct(survive, 1)}</td></tr>
                      <tr><th>Shots on the ground energy</th><td>{run ? pct(run.nearGround, 1) : '--'}<small> {pct(pIdeal, 1)} on a perfect device</small></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="qrng-attack-verdict is-warn">
                <Cpu size={13} style={{ verticalAlign: '-2px' }} />{' '}
                The noise is Qiskit's two-qubit depolarising channel after every CNOT, plus an
                independent flip of each counting bit on readout. That channel commutes with any gate
                on the same pair, so it can be applied after each controlled gate as a whole and still
                be exactly Aer's model; the code track checks it against Aer. Single-qubit gate errors
                and decoherence while idle are left out, so this is optimistic.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === 0}
              onClick={() => setStage(STAGES[stageIdx - 1].id)}>Back</button>
            <span className="qpc-module-count">{stageIdx + 1} of {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === STAGES.length - 1}
              onClick={() => setStage(STAGES[stageIdx + 1].id)}>Next</button>
          </footer>
        </div>
      </div>
    </div>
  )
}
