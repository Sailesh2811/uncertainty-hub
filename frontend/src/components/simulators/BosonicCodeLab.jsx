import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import BosonWignerMap from '../chapters/figures/BosonWignerMap.jsx'
import {
  cat, densityOf, applyLoss, parityOf, meanPhotonsOf, fidelityWith, coherentFidelity,
  catPhaseFlip, bitFlipScale, gkpMonteCarlo, deltaFromDb, psiCoherent, psiCat, psiGkp, wigner, SQRT_PI,
} from '../../lib/quantum/bosonic.js'

/*
 * The bosonic code lab, three modes:
 *
 *  - Cat qubit: an even cat |C+⟩ with mean photon number |α|², stored for κt
 *    under the exact loss channel. Shows the photon-number bars, parity,
 *    phase-flip probability, the bit-flip scale e^{−2|α|²} and fidelities.
 *    Fact labels with exponents or subscripts are JSX (<sup>, <sub>): a
 *    plain string would print the caret or underscore raw.
 *  - GKP: 5,000 seeded shift pairs of width σ, widened by finite squeezing,
 *    decoded modulo √π; counts logical errors against the formula.
 *  - Wigner: the Wigner function of a coherent state, both cats and GKP |0⟩.
 *
 * Every number comes from lib/quantum/bosonic.js. The shifts use one fixed
 * seed, so a setting gives the same count each time and the guided
 * experiments can quote it.
 */

const MODES = [
  { id: 'cat', label: 'Cat qubit' },
  { id: 'gkp', label: 'GKP' },
  { id: 'wigner', label: 'Wigner' },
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
    <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const minus = (s) => s.replace('-', '−')
const small = (v) => (v >= 1e-3 ? v.toFixed(4) : minus(v.toExponential(2)))
const fmt = (v, d) => minus(v.toFixed(d))

function Dial({ label, value, min, max, step, onChange, aria, digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ flex: '0 1 150px' }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={value.toFixed(digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 36, textAlign: 'right' }}>{value.toFixed(digits)}</span>
    </label>
  )
}

function Bars({ probs }) {
  const N = 20
  const top = Math.max(0.2, ...probs.slice(0, N))
  const W = 300
  const H = 110
  const bw = (W - 20) / N
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Photon number distribution after loss"
      style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}>
      <line x1={10} y1={H - 18} x2={W - 10} y2={H - 18} stroke="var(--border)" />
      {probs.slice(0, N).map((p, n) => {
        const h = ((H - 28) * p) / top
        return <rect key={n} x={10 + n * bw + 1} y={H - 18 - h} width={bw - 2} height={h} fill={n % 2 ? 'var(--warning)' : 'var(--accent)'} />
      })}
      {[0, 5, 10, 15].map((n) => (
        <text key={n} x={10 + n * bw + bw / 2} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{n}</text>
      ))}
    </svg>
  )
}

function CatMode() {
  const [nbar, setNbar] = useState(4)
  const [kt, setKt] = useState(0)
  const r = useMemo(() => {
    const psi = cat(Math.sqrt(nbar), 1)
    const rho = applyLoss(densityOf(psi), kt)
    return {
      probs: rho.map((row_, i) => row_[i]),
      par: parityOf(rho),
      mean: meanPhotonsOf(rho),
      fCat: fidelityWith(psi, rho),
      pZ: catPhaseFlip(nbar, kt),
    }
  }, [nbar, kt])
  const fCoh = coherentFidelity(nbar, kt)
  const bx = bitFlipScale(nbar)
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Mean photons |α|²" value={nbar} min={0.5} max={9} step={0.5} onChange={setNbar} aria="Mean photon number |α|²" digits={1} />
        <Dial label="Loss κt" value={kt} min={0} max={0.2} step={0.01} onChange={setKt} aria="Loss κt" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <Bars probs={r.probs} />
        <dl style={facts}>
          <Fact label="Mean photon number">{r.mean.toFixed(2)}</Fact>
          <Fact label="Parity ⟨Π⟩">{fmt(r.par, 3)}</Fact>
          <Fact label="P(phase flip)">{Math.max(0, r.pZ).toFixed(4)}</Fact>
          <Fact label={<>Bit-flip scale e<sup>−2|α|²</sup></>}>{small(bx)}</Fact>
          <Fact label="Fidelity of the cat">{r.fCat.toFixed(3)}</Fact>
          <Fact label="Fidelity of |α⟩ alone">{fCoh.toFixed(3)}</Fact>
        </dl>
        <SettledReadout text={`|α|² ${nbar}, kappa t ${kt.toFixed(2)}: parity ${r.par.toFixed(3)}, phase flip ${r.pZ.toFixed(4)}, bit flip scale ${bx.toExponential(2)}.`} />
      </div>
    </>
  )
}

function GkpMode() {
  const [sigma, setSigma] = useState(0.2)
  const [db, setDb] = useState(10)
  const r = useMemo(() => gkpMonteCarlo({ sigma, db }), [sigma, db])
  const delta = deltaFromDb(db)
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Noise width σ" value={sigma} min={0} max={0.6} step={0.05} onChange={setSigma} aria="Noise width σ" />
        <Dial label="Squeezing (dB)" value={db} min={4} max={20} step={1} onChange={setDb} aria="Squeezing in decibels" digits={0} />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Δ">{delta.toFixed(3)}</Fact>
          <Fact label={<>Effective width σ<sub>eff</sub></>}>{r.sigmaEff.toFixed(3)}</Fact>
          <Fact label="Correctable shift">below √π/2 = {(SQRT_PI / 2).toFixed(3)}</Fact>
          <Fact label="Logical errors in 5,000">{r.errors}</Fact>
          <Fact label="Formula expects">{(r.exact * r.trials).toFixed(0)}</Fact>
          <Fact label="X flips, Z flips">{r.xFlips}, {r.zFlips}</Fact>
        </dl>
        <SettledReadout text={`Noise ${sigma.toFixed(2)}, squeezing ${db} decibels: ${r.errors} logical errors in 5,000.`} />
      </div>
    </>
  )
}

const WSTATES = [
  { id: 'coh', label: 'Coherent' },
  { id: 'even', label: 'Even cat' },
  { id: 'odd', label: 'Odd cat' },
  { id: 'gkp', label: 'GKP |0⟩ (10 dB)' },
]

function WignerMode() {
  const [state, setState] = useState('even')
  const [nbar, setNbar] = useState(2)
  const grid = useMemo(() => {
    const a = Math.sqrt(nbar)
    const psi = state === 'coh' ? psiCoherent(a)
      : state === 'gkp' ? psiGkp(0, deltaFromDb(10))
        : psiCat(a, state === 'even' ? 1 : -1)
    return wigner(psi, { L: 5, n: 20 })
  }, [state, nbar])
  const w0 = grid.W[20][20]
  const neg = Math.min(0, grid.min)
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Wigner state" style={row}>
          {WSTATES.map((s) => (
            <button key={s.id} type="button" aria-pressed={state === s.id} onClick={() => setState(s.id)} style={pill(state === s.id)}>{s.label}</button>
          ))}
        </div>
        {state !== 'gkp' && (
          <Dial label="Mean photons |α|²" value={nbar} min={0.5} max={6} step={0.5} onChange={setNbar} aria="Wigner |α|²" digits={1} />
        )}
      </div>
      <div className="soft-panel p-4 md:p-5">
        <BosonWignerMap grid={grid} label={`Wigner function, value at the origin ${w0.toFixed(3)}`} />
        <dl style={facts}>
          <Fact label="W(0, 0)">{fmt(w0, 3)}</Fact>
          <Fact label="Most negative W">{fmt(Math.abs(neg) < 5e-4 ? 0 : neg, 3)}</Fact>
          <Fact label="1/π">{(1 / Math.PI).toFixed(3)}</Fact>
        </dl>
        <SettledReadout text={`W at the origin ${w0.toFixed(3)}, most negative ${neg.toFixed(3)}.`} />
      </div>
    </>
  )
}

export default function BosonicCodeLab({ lesson }) {
  const [mode, setMode] = useState('cat')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction before you move a control, then read the number." />

      <div role="group" aria-label="Lab mode" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'cat' && <CatMode />}
      {mode === 'gkp' && <GkpMode />}
      {mode === 'wigner' && <WignerMode />}
    </div>
  )
}
