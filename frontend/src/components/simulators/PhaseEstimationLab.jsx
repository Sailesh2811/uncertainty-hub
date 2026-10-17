import { useMemo, useState } from 'react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { bestEstimate, qpeOps } from '../../lib/quantum/phaseEstimation.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Quantum phase estimation. U has eigenphase φ (U|u⟩ = e^{2πiφ}|u⟩); n counting
// qubits read φ back to n bits.
//
// The distribution below is the marginal of a real simulation of the H →
// controlled-U^{2^j} → inverse-QFT circuit, not a formula printed next to a
// circuit that does something else. It agrees with the textbook Dirichlet
// kernel to machine precision, which is the point: the picture and the gates
// cannot drift apart.

const CHART_H = 150
const DEFAULT_PHI = 0.3
const DEFAULT_N = 3

/** Probability per counting-register outcome, tracing out the eigenstate qubit. */
function countingMarginal(amplitudes, n) {
  return Array.from({ length: 2 ** n }, (_, k) => {
    const key = k.toString(2).padStart(n, '0')
    let p = 0
    for (const eigenBit of ['0', '1']) {
      const amplitude = amplitudes[eigenBit + key]
      if (amplitude) p += amplitude.real ** 2 + amplitude.imag ** 2
    }
    return { k, p }
  })
}

function Distribution({ probs, n, peakK }) {
  const maxP = Math.max(...probs.map(entry => entry.p), 1e-9)

  return (
    // Every column carries an explicit pixel height. The bars used to be sized
    // in percent inside a flex column whose own height was auto — a percentage
    // of auto is nothing, so all 2^n bars rendered at their 2px minimum and the
    // peak was indistinguishable from the tails.
    <div style={{ display: 'flex', gap: n > 3 ? 2 : 5, alignItems: 'flex-end' }}>
      {probs.map(({ k, p }) => {
        const isPeak = k === peakK
        return (
          <div key={k} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 9.5,
              color: isPeak ? 'var(--accent-strong)' : 'var(--text-muted)',
              opacity: p > 0.02 || isPeak ? 1 : 0,
            }}>
              {(p * 100).toFixed(0)}
            </span>
            <div style={{ height: CHART_H, width: '100%', display: 'flex', alignItems: 'flex-end' }}>
              <div style={{
                width: '100%',
                height: Math.max((p / maxP) * CHART_H, p > 0.0005 ? 3 : 0),
                borderRadius: '4px 4px 0 0',
                background: isPeak ? 'var(--accent)' : 'var(--surface-muted)',
                border: `1px solid ${isPeak ? 'var(--accent)' : 'var(--border)'}`,
                transition: 'height 0.25s ease',
              }} />
            </div>
            {n <= 4 && (
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 9,
                color: isPeak ? 'var(--accent-strong)' : 'var(--text-muted)',
              }}>
                {k.toString(2).padStart(n, '0')}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function PhaseEstimationLab({ lesson }) {
  const [phi, setPhi] = useState(DEFAULT_PHI)
  const [n, setN] = useState(DEFAULT_N)
  const N = 2 ** n

  const circuit = useMemo(() => qpeOps(phi, n, { measure: false }), [phi, n])

  const probs = useMemo(() => {
    const amplitudes = runLocalSimulation(circuit, { shots: 1, minQubits: n + 1 })?.result?.amplitudes || {}
    return countingMarginal(amplitudes, n)
  }, [circuit, n])

  const peak = probs.reduce((a, b) => (b.p > a.p ? b : a), probs[0])
  const rounded = bestEstimate(phi, n)
  const exact = Math.abs(phi * N - Math.round(phi * N)) < 1e-9

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Phase Estimation</p>
          <h3 className="section-title">Reading a hidden angle</h3>
        </div>
        <RichMathText as="p" style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
          U has an eigenphase φ that nothing can measure directly. The counting register borrows it
          through phase kickback, and the inverse QFT turns those phases into a number you can read.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Watch what happens to the peak when φ stops being an exact multiple of 1/2ⁿ."
      />

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: with 3 counting qubits set φ to 0.375 (a peak of 100 percent), then move it to 0.390 and watch the peak spread.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setPhi(DEFAULT_PHI); setN(DEFAULT_N) }}
            disabled={phi === DEFAULT_PHI && n === DEFAULT_N}
          >
            Reset
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
              <span className="section-eyebrow">True phase <MathText raw value="\varphi" /></span>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{phi.toFixed(3)}</span>
            </div>
            <input
              type="range" min={0} max={0.999} step={0.001} value={phi}
              onChange={event => setPhi(Number(event.target.value))}
              aria-label="True phase phi, in turns"
              aria-valuetext={`phi ${phi.toFixed(3)} of a turn`}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Counting qubits</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4, 5].map(value => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setN(value)}
                  aria-pressed={n === value}
                  style={{
                    padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14,
                    border: `2px solid ${n === value ? 'var(--accent)' : 'var(--border)'}`,
                    background: n === value ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: n === value ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}
                >{value}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>
          Counting register after the inverse QFT
        </p>
        <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--text-muted)' }}>
          Simulated, then traced over the eigenstate qubit. Bar labels are percentages.
        </p>
        <Distribution probs={probs} n={n} peakK={peak.k} />
        <SettledReadout
          text={`phi ${phi.toFixed(3)} with ${n} counting qubits: most likely readout ${peak.k} of ${N}, which is ${(peak.k / N).toFixed(3)}, with probability ${(peak.p * 100).toFixed(1)} percent.`}
        />
      </div>

      <div className="section-grid" data-columns="3">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Most likely readout</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--accent-strong)' }}>
            {(peak.k / N).toFixed(3)}
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-secondary)' }}>
            = {peak.k}/{N} ({peak.k.toString(2).padStart(n, '0')})
          </p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Peak probability</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
            {(peak.p * 100).toFixed(1)}%
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-secondary)' }}>
            {exact ? 'φ lands exactly on a grid point' : 'spread across neighbours'}
          </p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Resolution</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
            1/{N}
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-secondary)' }}>
            error {rounded.error.toFixed(4)}
          </p>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>The circuit</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          Counting qubit j controls <MathText raw value="U^{2^j}" />, so each one doubles the angle and writes one more
          bit of φ. Here <MathText raw value="U = P(2\pi\varphi)" />, whose eigenvector is <MathText raw value="\ket{1}" />, that is the lone X.
        </p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState={`|${'0'.repeat(n + 1)}>`} />
        </div>
      </div>
    </div>
  )
}
