import { useState } from 'react'
import BlochSphere from '../BlochSphere'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import DensityGrid from '../chapters/figures/DensityGrid.jsx'
import {
  KETS, PAIRS, ketKron, mixEnsemble, blochOf, blochLength, purity, spectrum, densityOf,
  partialTrace, schmidtPair, probabilityOf, seededRng,
} from '../../lib/quantum/densityMatrix.js'

/*
 * The density matrices lab, in the two settings the chapter teaches.
 *
 *  - One qubit: a recipe of up to three pure states with weights. The lab
 *    shows ρ, the Bloch vector, the eigenvalues and the purity, and samples
 *    a measurement in X, Y or Z against the prediction ⟨φ|ρ|φ⟩.
 *  - Two qubits: a pure pair, from |00⟩ to Φ+ along cos(θ/2)|00⟩ +
 *    sin(θ/2)|11⟩, or a named pair, with the partial traces beside it.
 *
 * Every number comes from lib/quantum/densityMatrix.js, the module the
 * chapter's figures and the tomography capstone use.
 */

const STATE_KEYS = ['|0>', '|1>', '|+>', '|->', '|+i>', '|-i>']
const pretty = (k) => k.replace('>', '⟩').replace('-', '−')
const BASIS_KETS = {
  Z: ['|0>', '|1>'],
  X: ['|+>', '|->'],
  Y: ['|+i>', '|-i>'],
}

const PAIR_PRESETS = [
  { id: 'dial', label: 'cos(θ/2)|00⟩ + sin(θ/2)|11⟩' },
  { id: 'phi', label: 'Φ+' },
  { id: 'psi', label: 'Ψ−' },
  { id: 'product', label: '|1⟩|+⟩' },
]

const DEFAULT_ROWS = [
  { key: '|0>', w: 0.75, on: true },
  { key: '|+>', w: 0.25, on: true },
  { key: '|1>', w: 0.25, on: false },
]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }

function OneQubit() {
  const [rows, setRows] = useState(DEFAULT_ROWS)
  const [basis, setBasis] = useState('X')
  const [shots, setShots] = useState(null)
  const [seed, setSeed] = useState(1)

  const active = rows.filter((r) => r.on && r.w > 0)
  const total = active.reduce((s, r) => s + r.w, 0)
  const rho = active.length ? mixEnsemble(active.map((r) => ({ p: r.w, psi: KETS[r.key] }))) : null

  const update = (i, patch) => {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))
    setShots(null)
  }

  if (!rho) {
    return <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Switch on at least one state with a weight above zero.</p>
  }

  const r = blochOf(rho)
  const len = blochLength(r)
  const [l1, l2] = spectrum(rho)
  const [plus, minus] = BASIS_KETS[basis]
  const pPlus = probabilityOf(rho, KETS[plus])

  const measure = () => {
    const rng = seededRng(seed)
    let n = 0
    for (let i = 0; i < 1000; i += 1) if (rng() < pPlus) n += 1
    setShots({ basis, n })
    setSeed((s) => s + 1)
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-eyebrow">Recipe</span>
        {rows.map((row, i) => (
          <div key={i} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
              <input type="checkbox" checked={row.on} onChange={(e) => update(i, { on: e.target.checked })} />
              State {i + 1}
            </label>
            <div role="group" aria-label={`State ${i + 1}`} style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {STATE_KEYS.map((k) => (
                <button key={k} type="button" aria-pressed={row.key === k} onClick={() => update(i, { key: k })} style={pill(row.key === k)}>
                  {pretty(k)}
                </button>
              ))}
            </div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, flex: '1 1 200px' }}>
              <span>Weight</span>
              <input
                type="range" min="0" max="1" step="0.05" value={row.w} disabled={!row.on}
                onChange={(e) => update(i, { w: Number(e.target.value) })}
                aria-label={`Weight of state ${i + 1}`} aria-valuetext={`${row.w.toFixed(2)}`}
                style={{ flex: 1, accentColor: 'var(--accent)' }}
              />
              <span className="font-mono">{row.on ? (row.w / total).toFixed(2) : 'off'}</span>
            </label>
          </div>
        ))}
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          The number on the right is each state's probability: its weight divided by the total.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, alignItems: 'start' }}>
        <div>
          <DensityGrid rho={rho} title="ρ = Σ pᵢ |ψᵢ⟩⟨ψᵢ|" />
          <dl style={facts}>
            <Fact label="Bloch vector">({r.x.toFixed(2)}, {r.y.toFixed(2)}, {r.z.toFixed(2)})</Fact>
            <Fact label="Bloch length">{len.toFixed(3)}</Fact>
            <Fact label="Purity">{purity(rho).toFixed(3)}</Fact>
            <Fact label="Eigenvalues">{l1.toFixed(3)} and {l2.toFixed(3)}</Fact>
          </dl>
        </div>
        <BlochSphere state={{ vector: r }} stateLabel="ρ" note="The point sits inside the sphere whenever the recipe mixes different states." />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="section-eyebrow" id="dm-basis">Measure in</span>
          <div role="group" aria-labelledby="dm-basis" style={{ display: 'flex', gap: 6 }}>
            {['Z', 'X', 'Y'].map((b) => (
              <button key={b} type="button" aria-pressed={basis === b} onClick={() => { setBasis(b); setShots(null) }} style={pill(basis === b)}>
                {b}
              </button>
            ))}
          </div>
          <button type="button" className="btn-secondary btn-sm" onClick={measure}>Measure 1,000 shots</button>
        </div>
        <dl style={facts}>
          <Fact label={`Predicted P(${pretty(plus)})`}>{pPlus.toFixed(3)}</Fact>
          <Fact label={`Measured ${pretty(plus)}`}>{shots && shots.basis === basis ? `${shots.n} of 1,000` : 'not yet'}</Fact>
          <Fact label={`Predicted P(${pretty(minus)})`}>{(1 - pPlus).toFixed(3)}</Fact>
        </dl>
        <SettledReadout
          text={`Purity ${purity(rho).toFixed(3)}, eigenvalues ${l1.toFixed(3)} and ${l2.toFixed(3)}. In ${basis}, predicted probability of ${pretty(plus)} ${pPlus.toFixed(3)}.`}
        />
      </div>
    </>
  )
}

function TwoQubits() {
  const [preset, setPreset] = useState('dial')
  const [theta, setTheta] = useState(90)

  const psi = preset === 'dial'
    ? schmidtPair((theta * Math.PI) / 180)
    : preset === 'phi' ? PAIRS['Φ+'] : preset === 'psi' ? PAIRS['Ψ−'] : ketKron(KETS['|1>'], KETS['|+>'])
  const rho = densityOf(psi)
  const rhoA = partialTrace(rho, 'A')
  const rhoB = partialTrace(rho, 'B')

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Pair" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {PAIR_PRESETS.map((p) => (
            <button key={p.id} type="button" aria-pressed={preset === p.id} onClick={() => setPreset(p.id)} style={pill(preset === p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === 'dial' && (
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <span>θ</span>
            <input
              type="range" min="0" max="180" step="1" value={theta}
              onChange={(e) => setTheta(Number(e.target.value))}
              aria-label="Entangling angle theta" aria-valuetext={`${theta} degrees`}
              style={{ flex: 1, accentColor: 'var(--accent)' }}
            />
            <span className="font-mono">{theta}°</span>
          </label>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
        <DensityGrid rho={rho} title="The pair AB" compact />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <DensityGrid rho={rhoA} title="Qubit A alone (trace over B)" />
          <DensityGrid rho={rhoB} title="Qubit B alone (trace over A)" />
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Purity of the pair">{purity(rho).toFixed(3)}</Fact>
          <Fact label="Purity of A">{purity(rhoA).toFixed(3)}</Fact>
          <Fact label="Purity of B">{purity(rhoB).toFixed(3)}</Fact>
          <Fact label="Bloch length of A">{blochLength(blochOf(rhoA)).toFixed(3)}</Fact>
        </dl>
        <SettledReadout text={`Pair purity ${purity(rho).toFixed(3)}. Qubit A purity ${purity(rhoA).toFixed(3)}, qubit B purity ${purity(rhoB).toFixed(3)}.`} />
      </div>
    </>
  )
}

const MODES = [
  { key: 'one', label: 'One qubit: build a recipe' },
  { key: 'two', label: 'Two qubits: split a pair' },
]

const INTRO = {
  one: 'Choose up to three pure states and give each a weight. The lab builds ρ, places it in the Bloch ball and predicts every measurement. Measure to check a prediction against 1,000 shots.',
  two: 'Choose a pure state of two qubits. The large grid is the pair. The two small grids are the partial traces, the states of A alone and of B alone.',
}

export default function DensityMatrixLab({ lesson }) {
  const [mode, setMode] = useState('one')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Each experiment names the mode it uses. Make one change at a time and read the matrix after each." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Mode" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {MODES.map((m) => (
            <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>{INTRO[mode]}</p>
      </div>

      {mode === 'one' ? <OneQubit /> : <TwoQubits />}
    </div>
  )
}
