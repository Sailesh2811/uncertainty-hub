import { useState } from 'react'
import { Merge, Split, Cpu, RefreshCw } from 'lucide-react'
import { logicalCNOTfromState } from '../../lib/research/latticeSurgery.js'

// Lattice-surgery demonstrator: two logical patches merged/split to run a
// logical CNOT via joint-parity measurements. The 2-qubit output is computed by
// the verified exact simulator, so the measured byproducts and the corrected
// result are real, not scripted.

const INPUTS = [
  { id: '00', label: '|00⟩', re: [1, 0, 0, 0] },
  { id: '01', label: '|01⟩ (t=1)', re: [0, 1, 0, 0] },
  { id: '10', label: '|10⟩ (c=1)', re: [0, 0, 1, 0] },
  { id: '11', label: '|11⟩', re: [0, 0, 0, 1] },
  { id: '+0', label: '|+⟩|0⟩ → Bell', re: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] },
]

const KET = ['|00⟩', '|10⟩', '|01⟩', '|11⟩'] // index k = c | (t<<1): c is bit0, t is bit1

export default function LatticeSurgeryPanel() {
  const [inputId, setInputId] = useState('10')
  const [result, setResult] = useState(null)
  const [merged, setMerged] = useState(false)

  const input = INPUTS.find((i) => i.id === inputId)

  function run() {
    const { out, m1, m2, m3 } = logicalCNOTfromState(input.re, input.re.map(() => 0), null)
    const probs = KET.map((_, k) => out.re[k] * out.re[k] + out.im[k] * out.im[k])
    setResult({ probs, m1, m2, m3, out })
    setMerged(true)
  }

  return (
    <div className="qrng-lab" style={{ padding: 0 }}>
      <p className="qrng-lab-intro">
        A logical CNOT needs no transversal two-qubit gate — lattice surgery does it by{' '}
        <strong>merging</strong> and <strong>splitting</strong> code patches. A Z-boundary merge
        measures the joint parity <em>Z<sub>L</sub>⊗Z<sub>L</sub></em>; an X-boundary merge measures{' '}
        <em>X<sub>L</sub>⊗X<sub>L</sub></em>. With one ancilla patch in |+⟩, the sequence
        ZZ-merge → XX-merge → measure ancilla realises a genuine CNOT (up to Pauli byproducts that are
        tracked in software). Pick an input and run it.
      </p>

      <div className="rw-patches">
        <PatchGlyph label="Control" active={merged} />
        <div className="rw-merge-zone">
          {merged ? <Merge size={22} /> : <Split size={22} />}
          <span>{merged ? 'merged: ZZ parity measured' : 'split patches'}</span>
        </div>
        <PatchGlyph label="Ancilla |+⟩" active={merged} />
        <div className="rw-merge-zone">
          {merged ? <Merge size={22} /> : <Split size={22} />}
          <span>{merged ? 'merged: XX parity measured' : 'split patches'}</span>
        </div>
        <PatchGlyph label="Target" active={merged} />
      </div>

      <div className="qrng-register" style={{ marginTop: 12 }}>
        <div className="qrng-register-head">
          <span className="qrng-register-title">Logical input (control, target)</span>
          <span className="vqe-bond-readout">CNOT should flip the target iff control = 1</span>
        </div>
        <div className="bell-gate-row">
          {INPUTS.map((i) => (
            <button key={i.id} type="button" className={`qaoa-pill${inputId === i.id ? ' is-on' : ''}`}
              onClick={() => { setInputId(i.id); setMerged(false); setResult(null) }}>
              {i.label}
            </button>
          ))}
        </div>
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={run}>
            <Cpu size={16} /> Run lattice-surgery CNOT
          </button>
          {result && (
            <button type="button" className="qrng-btn-ghost" onClick={run}>
              <RefreshCw size={14} /> New shot
            </button>
          )}
        </div>
      </div>

      {result && (
        <>
          <div className="qaoa-scoreboard" style={{ marginTop: 4 }}>
            <div className="qaoa-stat">
              <span className="qaoa-stat-label">ZZ merge (m₁)</span>
              <span className="qaoa-stat-value">{result.m1}</span>
              <span className="qaoa-stat-sub">control·ancilla parity</span>
            </div>
            <div className="qaoa-stat">
              <span className="qaoa-stat-label">XX merge (m₂)</span>
              <span className="qaoa-stat-value">{result.m2}</span>
              <span className="qaoa-stat-sub">ancilla·target parity</span>
            </div>
            <div className="qaoa-stat">
              <span className="qaoa-stat-label">Ancilla Z (m₃)</span>
              <span className="qaoa-stat-value">{result.m3}</span>
              <span className="qaoa-stat-sub">byproduct: Z<sup>m₂</sup>·X<sup>m₁⊕m₃</sup></span>
            </div>
          </div>

          <div className="qrng-histogram">
            <div className="qrng-hist-head">
              <span className="qrng-stream-label">Corrected logical output</span>
              <span className="qrng-uniformity is-good">byproducts removed</span>
            </div>
            <div className="bell-amps">
              {KET.map((ket, k) => (
                <div key={k} className="bell-amp-row">
                  <span className="bell-amp-ket">{ket}</span>
                  <span className="bell-amp-track">
                    <span className="bell-amp-fill" style={{ width: `${result.probs[k] * 100}%` }} />
                  </span>
                  <span className="bell-amp-val">{(result.probs[k] * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function PatchGlyph({ label, active }) {
  return (
    <div className={`rw-patch${active ? ' is-active' : ''}`}>
      <div className="rw-patch-grid">
        {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
      </div>
      <span className="rw-patch-label">{label}</span>
    </div>
  )
}
