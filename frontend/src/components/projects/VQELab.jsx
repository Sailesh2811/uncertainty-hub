import { useMemo, useState } from 'react'
import {
  Atom, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target,
  TrendingDown, Cpu, SlidersHorizontal, Gauge,
} from 'lucide-react'
import {
  h2Terms, energyAt, optimalTheta, parameterShift, paulis, noiseFactor, noisyEnergy,
  energyStderr, descend, spsa, dissociation, CHEMICAL_ACCURACY,
} from '../../lib/quantum/h2Vqe.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the VQE H2 project (intermediate).
//
// The old lab used the ansatz cos(θ)|01> + sin(θ)|10>, an angle half the code
// track's RY(θ), and a hand-typed table of coefficients that disagreed with
// the code by more than the chemical accuracy the project measures itself
// against. It was also exact-arithmetic only: no shots, no noise, no cost.
//
// Everything here now comes from lib/quantum/h2Vqe.js, which computes the
// STO-3G integrals at the chosen bond length, in the code track's convention.
// Three modules:
//
//   1. **Molecule**: the bond length, the integrals it produces, and the
//      one-qubit Hamiltonian H = gI I + gZ Z + gX X that follows.
//   2. **Ansatz**: θ, the two circuits an energy needs (Z basis and X basis),
//      the landscape, parameter-shift gradients, and gradient descent.
//   3. **Shots and noise**: a shot budget split between the two bases, device
//      noise, and SPSA run on sampled energies, which is what hardware does.

const R_MIN = 0.3
const R_MAX = 2.5
const R_EQ = 0.7414
const SHOT_MIN = 100
const SHOT_MAX = 20000
const SHOT_STEP = 100
const NOISY_DEVICE = { depolarizing: 0.05, readout: 0.02 }

const STAGES = [
  { id: 'molecule', label: 'Molecule' },
  { id: 'ansatz', label: 'Ansatz' },
  { id: 'shots', label: 'Shots and noise' },
]

const mHa = (v) => `${(v * 1000).toFixed(1)}`
const fmt = (v, d = 6) => v.toFixed(d)

/** The two circuits one energy needs: Z needs no basis change, X needs an H. */
function EnergyCircuits({ theta }) {
  const row = (y, label, withH) => (
    <g>
      <text className="vqe-axis" x="6" y={y + 4}>q</text>
      <line className="h2-wire" x1="22" y1={y} x2="250" y2={y} />
      <g className="h2-gate">
        <rect x="42" y={y - 13} width="52" height="26" rx="5" />
        <text x="68" y={y + 4} textAnchor="middle">RY(θ)</text>
      </g>
      {withH && (
        <g className="h2-gate">
          <rect x="120" y={y - 13} width="26" height="26" rx="5" />
          <text x="133" y={y + 4} textAnchor="middle">H</text>
        </g>
      )}
      <g className="h2-gate h2-meter">
        <rect x="186" y={y - 13} width="30" height="26" rx="5" />
        <path d={`M ${192} ${y + 5} A 9 9 0 0 1 ${210} ${y + 5}`} />
        <line x1="201" y1={y + 5} x2="208" y2={y - 6} />
      </g>
      <text className="vqe-axis" x="258" y={y + 4}>{label}</text>
    </g>
  )
  return (
    <div className="h2-circuits" tabIndex={0} role="region" aria-label="Measurement circuits, scrolls sideways">
      <svg viewBox="0 0 330 92" role="img" aria-label="Two circuits: one measures Z, one applies a Hadamard and measures X">
        {row(24, `⟨Z⟩ = ${paulis(theta).z.toFixed(3)}`, false)}
        {row(68, `⟨X⟩ = ${paulis(theta).x.toFixed(3)}`, true)}
      </svg>
    </div>
  )
}

/** E(θ) with the Hartree-Fock and exact levels marked. */
function Landscape({ terms, theta, device }) {
  const W = 320
  const H = 180
  const pad = 30
  const f = noiseFactor(device)
  const lo = terms.exact
  const hi = terms.highest
  const span = hi - lo || 1
  const xOf = (t) => pad + ((t + Math.PI) / (2 * Math.PI)) * (W - pad - 10)
  const yOf = (e) => H - pad - ((e - (lo - 0.05 * span)) / (span * 1.1)) * (H - pad - 12)
  const pts = []
  const noisyPts = []
  for (let i = 0; i <= 120; i++) {
    const t = -Math.PI + (i / 120) * 2 * Math.PI
    pts.push(`${xOf(t).toFixed(1)},${yOf(energyAt(terms, t)).toFixed(1)}`)
    if (f < 1) noisyPts.push(`${xOf(t).toFixed(1)},${yOf(noisyEnergy(terms, t, device)).toFixed(1)}`)
  }
  const best = optimalTheta(terms)
  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Energy for every angle θ</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy against the ansatz angle">
        <line className="vqe-ref-exact" x1={pad} y1={yOf(terms.exact)} x2={W - 10} y2={yOf(terms.exact)} />
        <text className="vqe-ref-label" x={W - 12} y={yOf(terms.exact) - 4} textAnchor="end">exact</text>
        <line className="vqe-ref-hf" x1={pad} y1={yOf(terms.hf)} x2={W - 10} y2={yOf(terms.hf)} />
        <text className="vqe-ref-label" x={pad + 2} y={yOf(terms.hf) - 4}>Hartree-Fock</text>
        {f < 1 && <path className="h2-noisy-curve" d={`M${noisyPts.join(' L')}`} />}
        <path className="vqe-curve" d={`M${pts.join(' L')}`} />
        <line className="vqe-marker-line" x1={xOf(best)} y1={yOf(terms.exact) - 6} x2={xOf(best)} y2={H - pad} />
        <circle className="vqe-marker-dot" cx={xOf(theta)} cy={yOf(f < 1 ? noisyEnergy(terms, theta, device) : energyAt(terms, theta))} r="5.5" />
        <text className="vqe-axis" x={pad} y={H - 8}>−π</text>
        <text className="vqe-axis" x={xOf(0)} y={H - 8} textAnchor="middle">0</text>
        <text className="vqe-axis" x={W - 10} y={H - 8} textAnchor="end">π</text>
      </svg>
    </div>
  )
}

/** The dissociation curve, with the student's bond length marked. */
function Dissociation({ terms, curve }) {
  const W = 320
  const H = 180
  const pad = 34
  const all = curve.flatMap((p) => [p.hf, p.exact])
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const xOf = (r) => pad + ((r - R_MIN) / (R_MAX - R_MIN)) * (W - pad - 10)
  const yOf = (e) => H - pad - ((e - lo) / (hi - lo || 1)) * (H - pad - 14)
  const path = (key) => `M${curve.map((p) => `${xOf(p.R).toFixed(1)},${yOf(p[key]).toFixed(1)}`).join(' L')}`
  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Energy as the two atoms move apart</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy against bond length">
        <path className="vqe-ref-hf vqe-diss-line" d={path('hf')} />
        <path className="vqe-curve" d={path('exact')} />
        <line className="vqe-marker-line" x1={xOf(terms.R)} y1={12} x2={xOf(terms.R)} y2={H - pad} />
        <circle className="vqe-marker-dot" cx={xOf(terms.R)} cy={yOf(terms.exact)} r="5" />
        <text className="vqe-axis" x={pad} y={H - 8}>{R_MIN} Å</text>
        <text className="vqe-axis" x={W - 10} y={H - 8} textAnchor="end">{R_MAX} Å</text>
        <text className="vqe-ref-label" x={W - 12} y={yOf(curve[curve.length - 1].hf) - 5} textAnchor="end">Hartree-Fock</text>
      </svg>
    </div>
  )
}

/** Energy against optimiser step, with the exact level for reference. */
function Convergence({ trace, terms, stderr }) {
  const W = 320
  const H = 180
  const pad = 34
  const energies = trace.map((p) => p.energy)
  const lo = Math.min(terms.exact, ...energies)
  const hi = Math.max(...energies)
  const span = hi - lo || 1
  const xOf = (i) => pad + (trace.length <= 1 ? 0 : (i / (trace.length - 1)) * (W - pad - 10))
  const yOf = (e) => H - pad - ((e - (lo - 0.08 * span)) / (span * 1.2)) * (H - pad - 12)
  const band = stderr ? Math.abs(yOf(terms.exact) - yOf(terms.exact + stderr)) : 0
  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Convergence: the energy after each optimiser step</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy against optimiser step">
        {band > 0 && <rect className="h2-band" x={pad} y={yOf(terms.exact) - band} width={W - pad - 10} height={2 * band} />}
        <line className="vqe-ref-exact" x1={pad} y1={yOf(terms.exact)} x2={W - 10} y2={yOf(terms.exact)} />
        <text className="vqe-ref-label" x={W - 12} y={yOf(terms.exact) - 4} textAnchor="end">exact</text>
        <path className="vqe-curve" d={`M${trace.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.energy).toFixed(1)}`).join(' L')}`} />
        {trace.map((p, i) => <circle key={i} className="vqe-converge-dot" cx={xOf(i)} cy={yOf(p.energy)} r="1.8" />)}
        <text className="vqe-axis" x={pad} y={H - 8}>step 0</text>
        <text className="vqe-axis" x={W - 10} y={H - 8} textAnchor="end">{trace.length - 1}</text>
      </svg>
    </div>
  )
}

export default function VQELab() {
  const [stage, setStage] = useState('molecule')
  const [R, setR] = useState(R_EQ)
  const [theta, setTheta] = useState(0)
  const [device, setDevice] = useState({ depolarizing: 0, readout: 0 })
  const [shots, setShots] = useState(1000)
  const [descentRun, setDescentRun] = useState(null)
  const [sampledRun, setSampledRun] = useState(null)

  const terms = useMemo(() => h2Terms(R), [R])
  const curve = useMemo(() => dissociation(R_MIN, R_MAX, 0.05), [])
  const f = noiseFactor(device)
  const isIdeal = f === 1
  const exactEnergy = energyAt(terms, theta)
  const shownEnergy = isIdeal ? exactEnergy : noisyEnergy(terms, theta, device)
  const error = shownEnergy - terms.exact
  const stderr = energyStderr(terms, theta, shots, device)
  const best = optimalTheta(terms)
  const gradient = parameterShift(terms, theta)
  const { z, x } = paulis(theta)
  const atChemicalAccuracy = Math.abs(error) < CHEMICAL_ACCURACY

  // Changing the molecule or the device throws away runs made with the old one.
  function changeBond(next) { setR(next); setDescentRun(null); setSampledRun(null) }
  function changeTheta(next) { setTheta(next); setDescentRun(null); setSampledRun(null) }
  function changeDevice(patch) { setDevice((d) => ({ ...d, ...patch })); setSampledRun(null) }

  function runDescent() {
    const run = descend(terms, theta)
    setDescentRun(run)
    setSampledRun(null)
    setTheta(run.theta)
  }
  function runSampled() {
    const run = spsa(terms, theta, { steps: 60, shots, device })
    setSampledRun(run)
    setTheta(run.theta)
  }

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (!descentRun && Math.abs(energyAt(terms, theta) - terms.hf) < 1e-9) {
      return {
        text: `θ = 0 is the Hartree-Fock state, the best simple guess: both electrons share the low-energy orbital. It gives ${fmt(terms.hf)} Ha, which is ${mHa(terms.correlation)} mHa above the exact answer. Let the optimiser mix in the second arrangement, with both electrons in the high-energy orbital.`,
        cta: { label: 'Run gradient descent', do: 'descend' },
      }
    }
    if (!descentRun && !sampledRun) {
      return {
        text: `At θ = ${theta.toFixed(3)} the energy is ${fmt(shownEnergy)} Ha, ${mHa(error)} mHa above exact. No angle can go below the exact lowest energy. This rule is called the variational principle. Run the optimiser and watch it stop there.`,
        cta: { label: 'Run gradient descent', do: 'descend' },
      }
    }
    if (descentRun && !sampledRun) {
      return {
        text: `Gradient descent reached ${fmt(descentRun.energy)} Ha in ${descentRun.trace.length - 1} steps. It asked for the energy ${descentRun.evaluations} times, and each energy needs two circuits. Those energies were exact. A real device has to estimate each one from a limited number of shots, so try that next.`,
        cta: { label: `Run SPSA with ${shots.toLocaleString()} shots`, do: 'sampled' },
      }
    }
    if (sampledRun && isIdeal) {
      return {
        text: `SPSA reached ${fmt(sampledRun.energy)} Ha using only measured energies. It spent ${sampledRun.shotsUsed.toLocaleString()} shots. One energy from ${shots.toLocaleString()} shots can be off by ±${mHa(stderr)} mHa, and the target is 1.6 mHa. Now give the device some noise.`,
        cta: { label: 'Use a noisy device', do: 'noisy' },
      }
    }
    if (sampledRun && R < 1.2) {
      const bias = noisyEnergy(terms, best, device) - terms.exact
      return {
        text: `Noise shrinks both ⟨Z⟩ and ⟨X⟩ by the factor F = ${f.toFixed(3)}. So the energy sits ${mHa(bias)} mHa above exact, however many shots you take. The best angle does not move, because shrinking both terms by the same factor cannot change where their sum is smallest. Now stretch the bond.`,
        cta: { label: 'Stretch to 2.0 Å', do: 'stretch' },
        jump: 'molecule',
      }
    }
    return {
      text: `At ${R.toFixed(2)} Å Hartree-Fock is ${mHa(terms.correlation)} mHa above the exact energy. At the natural bond length it was ${mHa(h2Terms(R_EQ).correlation)} mHa. So as the bond breaks, the simple guess gets much worse. One angle still gets the exact answer here, because this small problem has only two arrangements to mix. A real molecule needs far more angles, and that is where VQE gets hard.`,
      cta: { label: 'Back to the natural bond length', do: 'equilibrium' },
    }
  }, [descentRun, sampledRun, terms, theta, shownEnergy, error, shots, stderr, isIdeal, f, device, best, R])

  function runCoach(cta) {
    if (cta.do === 'descend') { runDescent(); setStage('ansatz') }
    else if (cta.do === 'sampled') { runSampled(); setStage('shots') }
    else if (cta.do === 'noisy') { changeDevice(NOISY_DEVICE); setStage('shots') }
    else if (cta.do === 'stretch') changeBond(2.0)
    else if (cta.do === 'equilibrium') changeBond(R_EQ)
  }

  const stageDone = {
    molecule: R > 1.2 || !!sampledRun,
    ansatz: Math.abs(exactEnergy - terms.exact) < CHEMICAL_ACCURACY,
    shots: !!sampledRun,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    bond: Math.abs(R - R_EQ) > 1e-9,
    descent: !!descentRun,
    sampled: !!sampledRun,
    noisy: !isIdeal && !!sampledRun,
    stretched: R >= 1.5,
  })

  return (
    <div className="qrng-lab h2-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Atom size={14} /> Lowest energy of H₂</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {R.toFixed(3)} Å</span>
            <span className={`qrng-lamp is-${isIdeal ? 'idle' : 'warn'}`} role="status">
              <span className="qrng-lamp-dot" /> {isIdeal ? 'No noise' : `F = ${f.toFixed(3)}`}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> find the lowest energy of the H₂ molecule (its ground state) to
            within 1.6 mHa, the error chemists accept. Then see what shots and noise cost you.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Energy of the trial state, ⟨H⟩</span>
            <span className="qrng-readout-value h2-energy">{fmt(shownEnergy)}</span>
            <span className="sr-only" aria-live="polite">
              {sampledRun || descentRun
                ? `${sampledRun ? 'Sampled run' : 'Gradient descent'} finished: ${fmt(shownEnergy)} Hartree, ${mHa(error)} mHa above exact.`
                : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="h2-meta-line">in Hartree (Ha), at θ = {theta.toFixed(3)}</span>
              <span className="h2-meta-line">{mHa(error)} mHa above exact {fmt(terms.exact)}</span>
              <span className={`h2-meta-line${atChemicalAccuracy ? ' is-good' : ''}`}>
                {atChemicalAccuracy ? 'within chemical accuracy' : 'the target is within 1.6 mHa'}
              </span>
            </span>
          </div>

          <div className="h2-display">
            {stage === 'molecule' && <Dissociation terms={terms} curve={curve} />}
            {stage === 'ansatz' && <Landscape terms={terms} theta={theta} device={device} />}
            {stage === 'shots' && (sampledRun
              ? <Convergence trace={sampledRun.trace} terms={terms} stderr={stderr} />
              : <Landscape terms={terms} theta={theta} device={device} />)}
            <span className="qrng-screen-hint">
              {stage === 'molecule' && 'The solid line is the exact energy. The dashed line is Hartree-Fock, the best simple guess. The gap between them is called the correlation energy.'}
              {stage === 'ansatz' && `The dot is your angle. The vertical line marks the best angle, θ = ${best.toFixed(3)}. No angle goes below the exact level.`}
              {stage === 'shots' && (sampledRun
                ? `Each dot is one step of the optimiser, using energies measured from shots. The band shows how far one such energy can be off at ${shots.toLocaleString()} shots.`
                : 'Press Run SPSA to draw its steps here.')}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          {stage === 'shots' ? (
            <>
              <label className="qrng-shots">
                <span>Shots per energy <strong>{shots.toLocaleString()}</strong></span>
                <input type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots} aria-valuetext={`${shots.toLocaleString()} shots per energy`} onChange={(e) => { setShots(Number(e.target.value)); setSampledRun(null) }} />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary" onClick={runSampled}>
                  <Dices size={16} /> Run SPSA
                </button>
                <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setSampledRun(null)} disabled={!sampledRun} aria-label="Clear results" title="Clear results">
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          ) : stage === 'ansatz' ? (
            <>
              <label className="qrng-shots">
                <span>Trial angle θ <strong>{theta.toFixed(3)}</strong></span>
                <input type="range" min={-Math.PI.toFixed(3)} max={Math.PI.toFixed(3)} step="0.002" value={theta} aria-valuetext={`theta ${theta.toFixed(3)} radians`} onChange={(e) => changeTheta(Number(e.target.value))} />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary" onClick={runDescent}>
                  <TrendingDown size={16} /> Run gradient descent
                </button>
                <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => changeTheta(0)} disabled={theta === 0} aria-label="Set θ back to 0" title="Set θ back to 0">
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <label className="qrng-shots">
                <span>Bond length R <strong>{R.toFixed(3)} Å</strong></span>
                <input type="range" min={R_MIN} max={R_MAX} step="0.005" value={R} aria-valuetext={`${R.toFixed(3)} ångström bond length`} onChange={(e) => changeBond(Number(e.target.value))} />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary" onClick={() => changeBond(R_EQ)} disabled={Math.abs(R - R_EQ) < 1e-9}>
                  <Atom size={15} /> Go to the natural bond length
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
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
      )}

      {/* ── Modules ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'molecule' && <span className="qrng-rail-note">{R.toFixed(2)} Å</span>}
              {st.id === 'ansatz' && <span className="qrng-rail-note">θ {theta.toFixed(2)}</span>}
              {st.id === 'shots' && <span className="qrng-rail-note">{isIdeal ? 'exact' : `F ${f.toFixed(2)}`}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'molecule' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The molecule</span>
                <span className="qrng-stage-note">
                  Two hydrogen atoms with one orbital each. This is the smallest standard model,
                  called the STO-3G basis. Every number below is computed for this bond length.
                </span>
              </header>

              <div className="h2-molecule-row">
                <svg viewBox="0 0 220 96" className="vqe-molecule" role="img" aria-label={`Hydrogen molecule at ${R.toFixed(2)} angstrom`}>
                  <defs>
                    <radialGradient id="h2-cloud-grad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="var(--_level-color)" stopOpacity={0.1 + 0.5 * terms.overlap} />
                      <stop offset="100%" stopColor="var(--_level-color)" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {(() => {
                    const sep = 24 + ((R - R_MIN) / (R_MAX - R_MIN)) * 120
                    const xL = 110 - sep / 2
                    const xR = 110 + sep / 2
                    return (
                      <>
                        <ellipse className="vqe-cloud" cx="110" cy="48" rx={sep / 2 + 20} ry="22" fill="url(#h2-cloud-grad)" />
                        <line className="vqe-bond" x1={xL} y1="48" x2={xR} y2="48" style={{ opacity: 0.2 + 0.8 * terms.overlap }} />
                        {[xL, xR].map((cx2) => (
                          <g key={cx2}>
                            <circle className="vqe-nucleus" cx={cx2} cy="48" r="13" />
                            <text className="vqe-atom-label" x={cx2} y="48" dy="0.35em" textAnchor="middle">H</text>
                          </g>
                        ))}
                      </>
                    )
                  })()}
                </svg>

                <table className="lab-facts">
                  <tbody>
                    <tr><th>Orbital overlap S</th><td>{terms.overlap.toFixed(4)}</td></tr>
                    <tr><th>The two nuclei push apart</th><td>{fmt(terms.nuclear, 4)} Ha</td></tr>
                    <tr><th>Both electrons in the low orbital (a)</th><td>{fmt(terms.a, 4)} Ha, the Hartree-Fock energy</td></tr>
                    <tr><th>Both in the high orbital (b)</th><td>{fmt(terms.b, 4)} Ha</td></tr>
                    <tr><th>How strongly the two mix (K)</th><td>{fmt(terms.K, 4)} Ha</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="bell-state-card">
                <span className="qrng-stream-label">The energy as a one-qubit Hamiltonian</span>
                <p className="h2-hamiltonian">
                  H = {fmt(terms.gI, 4)} I + {fmt(terms.gZ, 4)} Z + {fmt(terms.gX, 4)} X
                </p>
                <p className="qrng-fault-hint">
                  |0⟩ stands for both electrons in the low orbital and |1⟩ for both in the high
                  one. So the energy matrix is [[a, K], [K, b]]. Written with the Pauli matrices
                  I, Z and X it has g<sub>I</sub> = (a + b)/2, g<sub>Z</sub> = (a − b)/2 and
                  g<sub>X</sub> = K.
                </p>
                <p className="qrng-fault-hint">
                  Its lower eigenvalue is g<sub>I</sub> − √(g<sub>Z</sub>² + g<sub>X</sub>²)
                  = {fmt(terms.exact)} Ha. That is the answer VQE has to find by measuring, without
                  solving the matrix.
                </p>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Hartree-Fock (simple guess)</th><td>{fmt(terms.hf)} Ha</td></tr>
                  <tr><th>Exact, for this model</th><td>{fmt(terms.exact)} Ha</td></tr>
                  <tr><th>Gap between them (correlation energy)</th><td>{mHa(terms.correlation)} mHa, {(terms.correlation / Math.abs(terms.exact) * 100).toFixed(2)}% of the total</td></tr>
                </tbody>
              </table>
            </section>
          )}

          {stage === 'ansatz' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The trial state</span>
                <span className="qrng-stage-note">
                  The trial state (also called the ansatz) is one gate on |0⟩:
                  |ψ(θ)⟩ = RY(θ)|0⟩ = cos(θ/2)|0⟩ + sin(θ/2)|1⟩. The code track uses the same angle.
                </span>
              </header>

              <div className="bell-amps">
                {[['|0⟩', Math.cos(theta / 2)], ['|1⟩', Math.sin(theta / 2)]].map(([ket, amp]) => (
                  <div key={ket} className="bell-amp-row">
                    <span className="bell-amp-ket">{ket}</span>
                    <span className="bell-amp-track">
                      <span className={`bell-amp-fill${amp < 0 ? ' is-neg' : ''}`} style={{ width: `${Math.abs(amp) * 100}%` }} />
                    </span>
                    <span className="bell-amp-val">{amp.toFixed(3)}</span>
                  </div>
                ))}
              </div>
              <span className="tele-bloch-note">
                |0⟩ is both electrons in the low orbital. |1⟩ is both in the high one. A negative
                amplitude means the second arrangement is mixed in with a minus sign.
              </span>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">One energy, two circuits</span>
                <span className="qrng-stage-note">
                  One measurement cannot give both ⟨Z⟩ and ⟨X⟩, so each needs its own circuit.
                </span>
              </header>
              <EnergyCircuits theta={theta} />

              <table className="lab-facts">
                <tbody>
                  <tr><th>Energy</th><td>{fmt(terms.gI, 4)} + ({fmt(terms.gZ, 4)})({z.toFixed(3)}) + ({fmt(terms.gX, 4)})({x.toFixed(3)}) = {fmt(exactEnergy)} Ha</td></tr>
                  <tr><th>Slope (parameter-shift rule)</th><td>[E(θ+π/2) − E(θ−π/2)] / 2 = {gradient.toFixed(6)}</td></tr>
                  <tr><th>Best angle</th><td>θ = {best.toFixed(4)}, giving {fmt(terms.exact)} Ha</td></tr>
                  {descentRun && <tr><th>Last descent</th><td>{descentRun.trace.length - 1} steps, {descentRun.evaluations} energies measured, ended at {fmt(descentRun.energy)} Ha</td></tr>}
                </tbody>
              </table>

              <p className="qrng-fault-hint">
                The parameter-shift rule gets the slope from two energies, at θ + π/2 and
                θ − π/2. For a single RY gate it is exact, not an estimate. That is how a device
                can follow the slope downhill using nothing but energy measurements.
              </p>
            </section>
          )}

          {stage === 'shots' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Gauge size={13} /> How many shots</span>
                <span className="qrng-stage-note">Half the shots go to the Z circuit and half to the X circuit.</span>
              </header>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Shots per energy</th><td>{shots.toLocaleString()}, so {(shots / 2).toLocaleString()} per circuit</td></tr>
                  <tr><th>One energy can be off by</th><td>± {mHa(stderr)} mHa</td></tr>
                  <tr><th>Shots needed to get within 1.6 mHa</th><td>{(Math.ceil(shots * (stderr / CHEMICAL_ACCURACY) ** 2 / 100) * 100).toLocaleString()}</td></tr>
                  {sampledRun && <tr><th>Last SPSA run</th><td>{sampledRun.trace.length - 1} steps, {sampledRun.shotsUsed.toLocaleString()} shots in total, ended at θ = {sampledRun.theta.toFixed(4)}</td></tr>}
                </tbody>
              </table>

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Device</span>
                <span className="qrng-stage-note">Changing either slider clears the last run.</span>
              </header>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span><SlidersHorizontal size={13} /> Gate error (depolarising) <strong>{(device.depolarizing * 100).toFixed(1)}%</strong></span>
                  <input type="range" min="0" max="0.2" step="0.005" value={device.depolarizing} aria-valuetext={`${(device.depolarizing * 100).toFixed(1)} percent depolarising error`} onChange={(e) => changeDevice({ depolarizing: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span><SlidersHorizontal size={13} /> Readout error <strong>{(device.readout * 100).toFixed(1)}%</strong></span>
                  <input type="range" min="0" max="0.1" step="0.005" value={device.readout} aria-valuetext={`${(device.readout * 100).toFixed(1)} percent readout error`} onChange={(e) => changeDevice({ readout: Number(e.target.value) })} />
                </label>
              </div>

              <div className={`qrng-attack-verdict${atChemicalAccuracy ? ' is-safe' : ''}`}>
                <Gauge size={15} />
                <span>
                  {isIdeal
                    ? <>No noise. The only error comes from using a limited number of shots. Four times the shots halves it.</>
                    : <><strong>Noise biases the answer up.</strong> Both ⟨Z⟩ and ⟨X⟩ shrink by the factor F = {f.toFixed(3)}. So the energy moves toward g<sub>I</sub> = {fmt(terms.gI, 4)} Ha. The best it can reach is {fmt(noisyEnergy(terms, best, device))} Ha, which is {mHa(noisyEnergy(terms, best, device) - terms.exact)} mHa above exact. More shots cannot remove this. Only better gates or error mitigation can.</>}
                </span>
              </div>

              <p className="qrng-alpha-note">
                SPSA is an optimiser made for noisy measurements. Each step it nudges every angle
                at random, once up and once down, and compares the two energies. So it needs only
                two energies per step, however many angles there are. That is why it is the usual
                choice on hardware, where every energy costs real shots.
              </p>
              <p className="qrng-alpha-note">
                The variational principle still holds for the state you really prepared. It is
                the noise in the measurement, not the trial state, that pushes the number up.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
