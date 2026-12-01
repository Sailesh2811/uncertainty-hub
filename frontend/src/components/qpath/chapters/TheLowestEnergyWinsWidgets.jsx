import { useId, useMemo, useState } from 'react'
import {
  CHEMICAL_ACCURACY,
  H2_BOND,
  bondCurve,
  curveMinimum,
  dialEnergy,
  energyFromAverages,
  groundPhi,
  h2Terms,
  mHa,
  noisyEnergy,
  sampleAverages,
} from '../../../lib/qpathMolecules'
import Counts from '../player/Counts'
import Plot from '../player/Plot'

// The interactive figures of the Molecules and drugs track, chapter 3. The
// steps themselves are in TheLowestEnergyWins.jsx. The machine never reads
// an energy directly: it asks many copies one of two questions (up or down,
// front or back), averages the answers, and adds the averages up with the
// molecule's three numbers. Every number is lib/qpathMolecules.js over
// lib/quantum/h2Vqe.js. Counts are measured answers and take --signal
// through Counts; energies are computed, so they are ink.

const TERMS = h2Terms(H2_BOND)
const RAD = Math.PI / 180
const fmtE = (e) => `${e < 0 ? '−' : '+'}${Math.abs(e).toFixed(4)}`
const fmtAvg = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`

/* ── 1. Two questions, one energy ────────────────────────── */
export function TwoQuestions({ complete, phi = -20, shots = 200, random = Math.random }) {
  const [z, setZ] = useState(null)
  const [x, setX] = useState(null)
  function askZ() {
    const r = sampleAverages(phi, shots, random).z
    setZ(r)
    if (x) complete()
  }
  function askX() {
    const r = sampleAverages(phi, shots, random).x
    setX(r)
    if (z) complete()
  }
  const energy = z && x ? energyFromAverages(TERMS, z.average, x.average) : null
  return (
    <div className="qpc-stack">
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">Ask up or down</p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={askZ}>Ask {shots} copies up or down</button>
          </div>
          <Counts rows={[{ key: 'up', n: z?.plus ?? 0 }, { key: 'down', n: z?.minus ?? 0 }]} label={`Up or down, ${shots} answers`} />
          <p className="qpc-readout"><span>Average: <b>{z ? fmtAvg(z.average) : '?'}</b></span></p>
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">Ask front or back</p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={askX}>Ask {shots} copies front or back</button>
          </div>
          <Counts rows={[{ key: 'front', n: x?.plus ?? 0 }, { key: 'back', n: x?.minus ?? 0 }]} label={`Front or back, ${shots} answers`} />
          <p className="qpc-readout"><span>Average: <b>{x ? fmtAvg(x.average) : '?'}</b></span></p>
        </div>
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>
          Energy = {fmtE(TERMS.gI)} {TERMS.gZ < 0 ? '−' : '+'} {Math.abs(TERMS.gZ).toFixed(4)} × (up or down){' '}
          {TERMS.gX < 0 ? '−' : '+'} {Math.abs(TERMS.gX).toFixed(4)} × (front or back)
        </span>
        <span>= <b>{energy === null ? 'ask both questions' : fmtE(energy)}</b></span>
      </p>
    </div>
  )
}

/* ── 3. Turn, read, keep the best ────────────────────────── */
const DIAL_XS = Array.from({ length: 180 }, (_, i) => i - 89)

export function DialDescent({ complete, start = 30 }) {
  const id = useId()
  const [phi, setPhi] = useState(start)
  const [visited, setVisited] = useState(() => new Set([start]))
  const best = [...visited].reduce((b, v) => (dialEnergy(TERMS, v) < dialEnergy(TERMS, b) ? v : b))
  const bestE = dialEnergy(TERMS, best)
  const ys = useMemo(() => DIAL_XS.map((v) => (visited.has(v) ? dialEnergy(TERMS, v) : NaN)), [visited])
  function onChange(e) {
    const v = Number(e.target.value)
    setPhi(v)
    const next = new Set(visited).add(v)
    setVisited(next)
    const b = Math.min(...[...next].map((w) => dialEnergy(TERMS, w)))
    if (b - TERMS.exact <= CHEMICAL_ACCURACY) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>The dial</label>
        <input id={id} type="range" min={-89} max={90} step={1} value={phi} onChange={onChange} />
        <output htmlFor={id}>{phi}° reads {fmtE(dialEnergy(TERMS, phi))}</output>
      </div>
      <Plot
        xs={DIAL_XS}
        ys={ys}
        here={phi}
        visited={visited}
        yMin={-1.2}
        yMax={0.5}
        xTicks={[-89, 0, 90]}
        xLabel="degrees"
        yLabel="energy"
        label="Energies read so far"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Best so far: <b>{fmtE(bestE)}</b> at {best}°</span>
        <span>Above the true lowest by <b>{mHa(bestE - TERMS.exact).toFixed(1)} mHa</b></span>
      </p>
      <p className="qpc-goal">Goal: a best within <b>{mHa(CHEMICAL_ACCURACY).toFixed(1)} mHa</b></p>
    </div>
  )
}

/* ── 5. Noise lifts the score ────────────────────────────── */
const READOUT_LEVELS = [0, 0.02, 0.05]

export function NoisyReadout({ complete, start = 0.02 }) {
  const theta = 2 * groundPhi(TERMS) * RAD
  const [level, setLevel] = useState(start)
  const [seen, setSeen] = useState(() => new Set([start]))
  function pick(r) {
    setLevel(r)
    const next = new Set(seen).add(r)
    setSeen(next)
    if (next.has(0) && next.has(0.05)) complete()
  }
  const energy = noisyEnergy(TERMS, theta, { readout: level })
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Readout error">
        {READOUT_LEVELS.map((r) => (
          <button key={r} type="button" className={`qpc-gate-btn${level === r ? ' is-on' : ''}`} aria-pressed={level === r} onClick={() => pick(r)}>
            {Math.round(r * 100)}% wrong readings
          </button>
        ))}
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>Energy at the best dial: <b>{fmtE(energy)}</b></span>
        <span>Above the true lowest by <b>{mHa(energy - TERMS.exact).toFixed(1)} mHa</b></span>
      </p>
      <table className="qpc-table">
        <thead>
          <tr><th>Wrong readings</th><th>Energy</th><th>Above the truth</th></tr>
        </thead>
        <tbody>
          {READOUT_LEVELS.filter((r) => seen.has(r)).map((r) => {
            const e = noisyEnergy(TERMS, theta, { readout: r })
            return (
              <tr key={r}>
                <td>{Math.round(r * 100)}%</td>
                <td>{fmtE(e)}</td>
                <td>{mHa(e - TERMS.exact).toFixed(1)} mHa</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/* ── 6. The bond length ──────────────────────────────────── */
export function BondScan({ complete, startIndex = null, tolerance = 0.05 }) {
  const id = useId()
  const curve = useMemo(() => bondCurve(), [])
  const xs = useMemo(() => curve.map((r) => r.R), [curve])
  const min = useMemo(() => curveMinimum(curve), [curve])
  const first = startIndex ?? curve.length - 1
  const [i, setI] = useState(first)
  const [visited, setVisited] = useState(() => new Set([xs[first]]))
  const row = curve[i]
  const ys = useMemo(() => curve.map((r) => (visited.has(r.R) ? r.exact : NaN)), [curve, visited])
  const hit = Math.abs(row.R - min.R) <= tolerance + 1e-9
  function onChange(e) {
    const v = Number(e.target.value)
    setI(v)
    setVisited(new Set(visited).add(xs[v]))
    if (Math.abs(curve[v].R - min.R) <= tolerance + 1e-9) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Distance between the atoms</label>
        <input id={id} type="range" min={0} max={curve.length - 1} step={1} value={i} onChange={onChange} />
        <output htmlFor={id}>{row.R.toFixed(2)} Å reads {fmtE(row.exact)}</output>
      </div>
      <Plot
        xs={xs}
        ys={ys}
        here={row.R}
        visited={visited}
        yMin={-1.2}
        yMax={-0.5}
        xTicks={[0.3, 1.4, 2.5]}
        xLabel="Å"
        yLabel="lowest energy"
        label="The lowest energy at each distance"
      />
      <p className="qpc-caption">
        {hit ? `Found the bottom: ${min.R.toFixed(2)} Å, ${fmtE(min.exact)} hartree.` : 'At each distance the dial is turned to its best first. Find the distance with the lowest score.'}
      </p>
    </div>
  )
}
