import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import MbqcGraphDiagram from '../chapters/figures/MbqcGraphDiagram.jsx'
import { linePos } from '../chapters/figures/mbqcLayout.js'
import MbqcBlochSketch from '../chapters/figures/MbqcBlochSketch.jsx'
import {
  deg, KET, linearEdges, runWire, allPatterns, blochOfKet, byproductLabel, fmt, fmtDeg,
} from '../../lib/quantum/mbqc.js'
import { seededRng } from '../../lib/quantum/densityMatrix.js'

/*
 * The cluster-state lab: computing by measurement on a linear cluster.
 *
 * Choose the length n (2 to 6), the input on qubit 1 and one angle per
 * measured qubit. Measure qubits 1 to n − 1 one at a time; outcomes come from
 * a seeded generator, so a seed always gives the same run. Each step shows
 * the intended angle, the angle actually used (flipped when an X byproduct is
 * waiting and adaptation is on), the outcome and the Pauli frame after it.
 * When only qubit n is left, the lab shows its raw and corrected Bloch
 * vectors against the intended H Rz(θ) ... H Rz(θ1)|ψ⟩, the fidelity, and the
 * worst and average fidelity over every outcome pattern.
 *
 * Every number comes from lib/quantum/mbqc.js.
 */

const INPUTS = [
  { id: 'zero', label: '|0⟩', ket: KET.zero },
  { id: 'one', label: '|1⟩', ket: KET.one },
  { id: 'plus', label: '|+⟩', ket: KET.plus },
  { id: 'minus', label: '|−⟩', ket: KET.minus },
  { id: 'plusI', label: '|+i⟩', ket: KET.plusI },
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
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const cell = { padding: '3px 10px', textAlign: 'left', fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'nowrap' }
const vec = (r) => `(${fmt(r.x, 2)}, ${fmt(r.y, 2)}, ${fmt(r.z, 2)})`

export default function ClusterStateLab({ lesson }) {
  const [n, setN] = useState(4)
  const [input, setInput] = useState('zero')
  const [angles, setAngles] = useState([0, 90, 0, 0, 0])
  const [adapt, setAdapt] = useState(true)
  const [seed, setSeed] = useState(1)
  const [done, setDone] = useState(0)

  const k = n - 1
  const used = angles.slice(0, k)
  const ket = INPUTS.find((i) => i.id === input).ket
  const rad = used.map(deg)
  const run = runWire({ input: ket, angles: rad, pick: seededRng(seed), adapt })
  const finished = done >= k
  const shown = run.steps.slice(0, done)
  const frame = done ? run.steps[done - 1].after : { x: 0, z: 0 }
  const next = finished ? null : run.steps[done]
  const pats = allPatterns(k).map((pick) => runWire({ input: ket, angles: rad, pick, adapt }).fidelity)
  const worst = Math.min(...pats)
  const mean = pats.reduce((s, x) => s + x, 0) / pats.length

  const reset = () => setDone(0)
  const change = (fn) => (...args) => { fn(...args); reset() }

  const target = blochOfKet(run.target)
  const corrected = blochOfKet(run.corrected)
  const raw = blochOfKet(run.raw)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict before you measure, then read the numbers." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Cluster length" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Qubits</span>
          {[2, 3, 4, 5, 6].map((v) => (
            <button key={v} type="button" aria-pressed={n === v} onClick={change(() => setN(v))} style={pill(n === v)}>{v}</button>
          ))}
        </div>
        <div role="group" aria-label="Input state" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Input</span>
          {INPUTS.map((i) => (
            <button key={i.id} type="button" aria-pressed={input === i.id} onClick={change(() => setInput(i.id))} style={pill(input === i.id)}>{i.label}</button>
          ))}
        </div>
        {used.map((a, i) => (
          <label key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <span style={{ minWidth: 110 }}>θ{i + 1} (qubit {i + 1})</span>
            <input type="range" min="-180" max="180" step="15" value={a}
              onChange={change((e) => setAngles((prev) => prev.map((x, j) => (j === i ? Number(e.target.value) : x))))}
              aria-label={`Angle theta ${i + 1}`} aria-valuetext={`${a} degrees`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
            <span className="font-mono">{a}°</span>
          </label>
        ))}
        <div style={row}>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={adapt} onChange={change(() => setAdapt((x) => !x))} aria-label="Adapt angles to earlier outcomes" />
            Adapt angles to earlier outcomes
          </label>
          <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>Seed {seed}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={change(() => setSeed((s) => s + 1))}>New outcomes</button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <MbqcGraphDiagram pos={linePos(n)} edges={linearEdges(n)} maxWidth={420}
          kind={(q) => (q === n - 1 ? 'output' : q < done ? 'measured' : q === done ? 'next' : 'plain')}
          tag={(q) => (q < done ? `m=${run.steps[q].outcome}` : q === n - 1 ? 'out' : null)}
          label={`A linear cluster of ${n} qubits; ${done} of ${k} measured.`} />

        <div style={{ ...row, marginTop: 12 }}>
          <button type="button" className="btn-secondary btn-sm" disabled={finished} onClick={() => setDone((d) => Math.min(k, d + 1))}>Measure next qubit</button>
          <button type="button" className="btn-secondary btn-sm" disabled={finished} onClick={() => setDone(k)}>Measure all</button>
          <button type="button" className="btn-secondary btn-sm" disabled={!done} onClick={reset}>Start again</button>
        </div>

        <dl style={facts}>
          <Fact label="Next qubit">{finished ? 'none, all measured' : `qubit ${done + 1}`}</Fact>
          <Fact label="Next angle">{next ? fmtDeg(next.used) : '·'}</Fact>
          <Fact label="Frame now">{byproductLabel(frame)}</Fact>
        </dl>

        {shown.length > 0 && (
          <div style={{ overflowX: 'auto', marginTop: 12 }}>
            <table aria-label="Measurements so far" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th scope="col" style={cell}>qubit</th>
                  <th scope="col" style={cell}>intended</th>
                  <th scope="col" style={cell}>used</th>
                  <th scope="col" style={cell}>outcome</th>
                  <th scope="col" style={cell}>P</th>
                  <th scope="col" style={cell}>frame after</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.qubit} style={{ borderTop: '1px solid var(--border)' }}>
                    <th scope="row" style={cell}>{s.qubit + 1}</th>
                    <td style={cell}>{fmtDeg(s.intended)}</td>
                    <td style={cell}>{fmtDeg(s.used)}</td>
                    <td style={cell}>{s.outcome}</td>
                    <td style={cell}>{fmt(s.prob)}</td>
                    <td style={cell}>{byproductLabel(s.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {finished && (
        <div className="soft-panel p-4 md:p-5">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'center' }}>
            <MbqcBlochSketch
              points={[{ r: target, hollow: true, label: 'intended' }, { r: corrected, label: 'output' }]}
              label={`Output Bloch vector ${vec(corrected)} against the intended ${vec(target)}.`} />
            <dl style={{ ...facts, margin: 0 }}>
              <Fact label="Byproduct on output">{byproductLabel(run.byproduct)}</Fact>
              <Fact label="Raw output">{vec(raw)}</Fact>
              <Fact label="Corrected output">{vec(corrected)}</Fact>
              <Fact label="Intended output">{vec(target)}</Fact>
              <Fact label="Fidelity">{fmt(run.fidelity)}</Fact>
              <Fact label={`Worst of ${pats.length} patterns`}>{fmt(worst)}</Fact>
              <Fact label={`Average of ${pats.length} patterns`}>{fmt(mean)}</Fact>
            </dl>
          </div>
          <SettledReadout text={`All ${k} qubits measured. Byproduct ${byproductLabel(run.byproduct)}. Corrected output ${vec(corrected)}, fidelity ${fmt(run.fidelity)} with the intended state.`} />
        </div>
      )}
    </div>
  )
}
