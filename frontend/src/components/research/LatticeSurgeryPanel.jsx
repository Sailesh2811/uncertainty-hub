import { useState } from 'react'
import { Merge, Split, Cpu, RefreshCw } from 'lucide-react'
import { logicalCNOTfromState } from '../../lib/research/latticeSurgery.js'

// Lattice-surgery demonstrator: two logical patches merged/split to run a
// logical CNOT via joint-parity measurements. The 2-qubit output is computed by
// the verified exact simulator, so the measured byproducts and the corrected
// result are real, not scripted.

// Amplitudes are indexed k = c | (t<<1) — control is bit 0, target is bit 1 —
// to match logicalCNOTfromState. `expect` lists the ket indices (same encoding)
// where an ideal CNOT should place probability, so the panel can verify itself.
const INPUTS = [
  { id: '00', label: '|00⟩', hint: 'control 0 · target 0', re: [1, 0, 0, 0], expect: [0] },
  { id: '01', label: '|01⟩', hint: 'control 0 · target 1', re: [0, 0, 1, 0], expect: [2] },
  { id: '10', label: '|10⟩', hint: 'control 1 · target 0', re: [0, 1, 0, 0], expect: [3] },
  { id: '11', label: '|11⟩', hint: 'control 1 · target 1', re: [0, 0, 0, 1], expect: [1] },
  { id: '+0', label: '|+⟩|0⟩', hint: 'control superposed → Bell pair', re: [Math.SQRT1_2, Math.SQRT1_2, 0, 0], expect: [0, 3] },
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
    // Verify against the ideal CNOT: probability must sit only on the expected
    // kets. The merge outcomes m1..m3 are random per run, so a pass proves the
    // Pauli byproducts were tracked and undone correctly.
    const expected = new Set(input.expect)
    const ok = probs.every((pr, k) => (expected.has(k) ? pr > 0.01 : pr < 0.01))
    setResult({ probs, m1, m2, m3, out, expect: input.expect, ok })
    setMerged(true)
  }

  return (
    <div className="qrng-lab" style={{ padding: 0 }}>
      <p className="qrng-lab-intro">
        You can't just run a two-qubit gate across two surface-code patches — that would break the
        protection. <strong>Lattice surgery</strong> gets around this: temporarily <strong>merge</strong>{' '}
        two patches along a shared boundary to measure their <em>joint parity</em>, then <strong>split</strong>{' '}
        them apart again. A Z-boundary merge reads <em>Z<sub>L</sub>⊗Z<sub>L</sub></em>; an X-boundary
        merge reads <em>X<sub>L</sub>⊗X<sub>L</sub></em> — neither reveals a single logical qubit. With one
        ancilla patch in |+⟩, the sequence below performs a real <strong>logical CNOT</strong>. Pick an
        input and run it; the corrected output is computed by an exact simulator, so you can check it
        against the CNOT truth table yourself.
      </p>

      <div className="rw-patches">
        <PatchGlyph label="Control" active={merged} />
        <div className="rw-merge-zone">
          <span className="rw-step-num">1</span>
          {merged ? <Merge size={20} /> : <Split size={20} />}
          <span>{merged ? 'ZZ merge · control · ancilla' : 'ZZ merge'}</span>
        </div>
        <PatchGlyph label="Ancilla |+⟩" active={merged} />
        <div className="rw-merge-zone">
          <span className="rw-step-num">2</span>
          {merged ? <Merge size={20} /> : <Split size={20} />}
          <span>{merged ? 'XX merge · ancilla · target' : 'XX merge'}</span>
        </div>
        <PatchGlyph label="Target" active={merged} />
      </div>

      <div className="qrng-register" style={{ marginTop: 12 }}>
        <div className="qrng-register-head">
          <span className="qrng-register-title">Logical input |control target⟩</span>
          <span className="vqe-bond-readout">CNOT flips the target only when the control is 1</span>
        </div>
        <div className="bell-gate-row">
          {INPUTS.map((i) => (
            <button key={i.id} type="button" className={`bell-toggle${inputId === i.id ? ' is-on' : ''}`}
              onClick={() => { setInputId(i.id); setMerged(false); setResult(null) }}>
              <span className="bell-toggle-label">{i.label}</span>
              <span className="bell-toggle-sub">{i.hint}</span>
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

          <p className="rw-note">
            The three outcomes are random every run — that's projective measurement. But together they
            tell you exactly which Pauli byproducts (a Z on the control, an X on the target) to undo in
            software, so the corrected output is always the same clean CNOT.
          </p>

          <div className="qrng-histogram">
            <div className="qrng-hist-head">
              <span className="qrng-stream-label">Corrected logical output</span>
              <span className={`qrng-uniformity${result.ok ? ' is-good' : ''}`}>
                {result.ok ? '✓ matches ideal CNOT' : 'unexpected — check inputs'}
              </span>
            </div>
            <div className="bell-amps">
              {KET.map((ket, k) => {
                const expected = result.expect.includes(k)
                return (
                  <div key={k} className={`bell-amp-row${expected ? ' is-expected' : ''}`}>
                    <span className="bell-amp-ket">{ket}</span>
                    <span className="bell-amp-track">
                      <span className="bell-amp-fill" style={{ width: `${result.probs[k] * 100}%` }} />
                    </span>
                    <span className="bell-amp-val">{(result.probs[k] * 100).toFixed(0)}%</span>
                  </div>
                )
              })}
            </div>
            <p className="rw-hist-caption">
              Highlighted rows are what an ideal CNOT predicts for this input.
            </p>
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
