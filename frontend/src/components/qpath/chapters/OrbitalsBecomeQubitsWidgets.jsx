import { useId, useState } from 'react'
import { product } from '../../../lib/qpathTwoQubits'
import { CHEMICAL_ACCURACY, H2_BOND, dialEnergy, groundPhi, h2Terms, mHa, pairState } from '../../../lib/qpathMolecules'
import { BitSwitch } from '../player/Bits'
import QubitDial from '../player/QubitDial'
import { AmpBars } from './TwoQubitsWidgets'
import { OrbitalLadder } from './WhyMoleculesAreHardWidgets'

// The interactive figures of the Molecules and drugs track, chapter 2. The
// steps themselves are in OrbitalsBecomeQubits.jsx. Hydrogen is two orbital
// qubits, low and high, "on" for a pair of electrons in that orbital, so the
// four bars are in qpathTwoQubits order (00, 01, 10, 11) with the first
// qubit the low orbital: 10 is the pair low, 01 the pair high. Every energy
// is h2Terms from lib/quantum/h2Vqe.js through lib/qpathMolecules.js.

const TERMS = h2Terms(H2_BOND)
const fmt = (e) => `${e < 0 ? '−' : '+'}${Math.abs(e).toFixed(4)}`

/* ── 1. Two atoms, two levels ────────────────────────────── */
const R_MIN = 0.3
const R_MAX = 2.5
const R_STEP = 0.05
const E_LO = -1.2
const E_HI = 2.7
const height = (e) => (e - E_LO) / (E_HI - E_LO)
// Far apart the two levels are a tenth of a hartree apart, a few pixels on
// this scale, and their labels would overprint; the high rung is drawn at
// least this far above the low one. The readout prints the true values.
const MIN_GAP = 0.08

export function TwoLevels({ complete, need = 0.7 }) {
  const id = useId()
  const steps = Math.round((R_MAX - R_MIN) / R_STEP)
  const [i, setI] = useState(steps)
  const R = Number((R_MIN + i * R_STEP).toFixed(2))
  const t = h2Terms(R)
  function onChange(e) {
    const v = Number(e.target.value)
    setI(v)
    if (R_MIN + v * R_STEP <= need + 1e-9) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <OrbitalLadder
          label={`Two levels at ${R.toFixed(2)} ångström`}
          height={240}
          levels={[
            { key: 'high', label: 'high', filled: 0, y: Math.max(height(t.b), height(t.a) + MIN_GAP) },
            { key: 'low', label: 'low', filled: 2, y: height(t.a) },
          ]}
        />
        <div className="qpc-panel">
          <div className="qpc-range">
            <label htmlFor={id}>Distance between the atoms</label>
            <input id={id} type="range" min={0} max={steps} step={1} value={i} onChange={onChange} />
            <output htmlFor={id}>{R.toFixed(2)} Å</output>
          </div>
          <p className="qpc-readout">
            <span>Pair in the low orbital: <b>{fmt(t.a)}</b></span>
            <span>Pair in the high orbital: <b>{fmt(t.b)}</b></span>
          </p>
          <p className="qpc-caption">
            {R <= need + 1e-9
              ? 'Close together the two levels sit far apart: the low one is the bond.'
              : 'Far apart, the two levels sit almost level. Bring the atoms closer.'}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 3. The one-filling guess ────────────────────────────── */
export function OneFilling({ complete }) {
  const [bits, setBits] = useState([0, 0])
  const pattern = bits.join('')
  const energy = pattern === '10' ? TERMS.a : pattern === '01' ? TERMS.b : null
  function flip(i) {
    const next = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(next)
    if (next.join('') === '10') complete()
  }
  const state = [0, 0, 0, 0]
  state[parseInt(pattern, 2)] = 1
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <OrbitalLadder
          label="Hydrogen's two orbitals"
          height={160}
          levels={[
            { key: 'high', label: 'high', filled: bits[1] ? 2 : 0 },
            { key: 'low', label: 'low', filled: bits[0] ? 2 : 0 },
          ]}
        />
        <div className="qpc-panel">
          <div className="qpc-switch-row">
            <BitSwitch value={bits[0]} size="md" label="Low orbital" onToggle={() => flip(0)} />
            <BitSwitch value={bits[1]} size="md" label="High orbital" onToggle={() => flip(1)} />
          </div>
          <p className="qpc-readout" aria-live="polite">
            <span>Pattern <b>{pattern}</b></span>
            <span>
              Energy:{' '}
              <b>{energy === null ? `not two electrons (${pattern === '00' ? 'none' : 'four'})` : `${fmt(energy)} hartree`}</b>
            </span>
          </p>
        </div>
      </div>
      <AmpBars state={state} label="Low orbital, high orbital" />
    </div>
  )
}

/* ── 4. Tilt the pair ────────────────────────────────────── */
export function TiltPair({ complete, start = 0 }) {
  const [phi, setPhi] = useState(start)
  const energy = dialEnergy(TERMS, phi)
  const gap = energy - TERMS.exact
  const hit = gap <= CHEMICAL_ACCURACY
  function onChange(a) {
    setPhi(a)
    if (dialEnergy(TERMS, a) - TERMS.exact <= CHEMICAL_ACCURACY) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={phi} onChange={onChange} label="The pair's arrow: right is pattern 10, up is pattern 01" />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: within <b>{mHa(CHEMICAL_ACCURACY).toFixed(1)}</b> millihartree of the true energy</p>
          <p className="qpc-readout" aria-live="polite">
            <span>Energy: <b>{fmt(energy)}</b></span>
            <span>True lowest: <b>{fmt(TERMS.exact)}</b></span>
            <span>Above it by: <b>{mHa(gap).toFixed(1)} mHa</b></span>
          </p>
          <p className="qpc-caption">
            {hit ? `Found: the arrow at ${Math.round(phi)} degrees.` : 'Turn the arrow a little at a time and watch the energy.'}
          </p>
        </div>
      </div>
      <AmpBars state={pairState(phi)} label="Low orbital, high orbital" />
    </div>
  )
}

/* ── 6. Two separate arrows cannot do it ─────────────────── */
const GROUND = pairState(groundPhi(TERMS))

export function SeparateArrows({ complete, done }) {
  const [angles, setAngles] = useState([45, 45])
  const [checks, setChecks] = useState(0)
  const [shown, setShown] = useState(done)
  const state = product(angles[0], angles[1])
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">Low orbital</p>
          <QubitDial angle={angles[0]} onChange={(a) => setAngles([a, angles[1]])} label="Low orbital's arrow, drag to point it" />
        </div>
        <div>
          <p className="qpc-twin-name">High orbital</p>
          <QubitDial angle={angles[1]} onChange={(a) => setAngles([angles[0], a])} label="High orbital's arrow, drag to point it" />
        </div>
      </div>
      <p className="qpc-goal">
        Goal: 10 at <b>+{GROUND[2].toFixed(2)}</b>, 01 at <b>−{Math.abs(GROUND[1]).toFixed(2)}</b>, 00 and 11 at <b>0</b>
      </p>
      <AmpBars state={state} label="Low orbital, high orbital" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={() => setChecks(checks + 1)} disabled={shown}>Check</button>
        {checks >= 2 && !shown && (
          <button type="button" className="btn-secondary" onClick={() => { setShown(true); complete() }}>
            Show me why it cannot be done
          </button>
        )}
      </div>
      {checks > 0 && !shown && (
        <p className="qpc-feedback is-wrong">
          <b>Not it.</b>{' '}
          {checks < 2 ? 'Whenever 10 and 01 both have a bar, look at 00 and 11.' : 'Try once more, or ask why.'}
        </p>
      )}
      {shown && (
        <p className="qpc-feedback is-right">
          <b>It cannot be done.</b> Two separate arrows always give 00 times 11 equal to 01 times 10. Here 01 times
          10 is about −{Math.abs(GROUND[1] * GROUND[2]).toFixed(2)}, so 00 and 11 cannot both be zero. The ground state is entangled: the two orbitals are
          not two separate qubits.
        </p>
      )}
    </div>
  )
}
