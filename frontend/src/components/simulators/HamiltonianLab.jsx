import { useState } from 'react'
import BlochSphere from '../BlochSphere'
import RichMathText from '../RichMathText.jsx'
import { cabs2, exactState, trotter1State as trotterState } from '../../lib/quantum/hamiltonianSim.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const DEFAULT_T = 1.0
const DEFAULT_M = 4

// Single-qubit time evolution under H = X + Z. The arithmetic (exact closed
// form and the first-order Trotter approximation) lives in
// lib/quantum/hamiltonianSim.js, which the chapter's figures also import, so
// this lab and the chapter cannot disagree about a number.

export default function HamiltonianLab({ lesson }) {
  const [t, setT] = useState(DEFAULT_T)
  const [m, setM] = useState(DEFAULT_M)

  const exact = exactState(t)
  const trotter = trotterState(t, m)
  const pExact = cabs2(exact[1])
  const pTrotter = cabs2(trotter[1])
  const error = Math.abs(pExact - pTrotter)

  const blochState = { alpha: { real: exact[0].re, imag: exact[0].im }, beta: { real: exact[1].re, imag: exact[1].im } }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          A qubit starting in |0⟩ evolves under H = X + Z. Slide time t to watch the state precess on the
          Bloch sphere, and change the number of Trotter steps to see how the digital approximation
          converges to the exact evolution.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="The Trotter curve is the same one part 06 of the chapter draws. Watch it pull onto the exact curve as m grows."
      />

      {/* Controls and the view they change share one panel, so the sphere and
          the three numbers stay in sight while a slider moves. */}
      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: set t to 2.00, then raise m from 1 until the Trotter error drops below 0.01.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setT(DEFAULT_T); setM(DEFAULT_M) }}
            disabled={t === DEFAULT_T && m === DEFAULT_M}
          >
            Reset
          </button>
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-eyebrow">Evolution time t</span>
            <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={2 * Math.PI} step={0.01} value={t}
            onChange={e => setT(Number(e.target.value))}
            aria-label="Evolution time t" aria-valuetext={`t ${t.toFixed(2)}`}
            style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-eyebrow">Trotter steps m</span>
            <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{m}</span>
          </div>
          <input type="range" min={1} max={20} step={1} value={m}
            onChange={e => setM(Number(e.target.value))}
            aria-label="Trotter steps m" aria-valuetext={`${m} Trotter ${m === 1 ? 'step' : 'steps'}, error ${error.toFixed(4)}`}
            style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>

        <p className="section-eyebrow" style={{ margin: '20px 0 14px' }}>Exact state on the Bloch sphere</p>
        <SettledReadout
          text={`At t ${t.toFixed(2)} with ${m} Trotter ${m === 1 ? 'step' : 'steps'}: P(1) exact ${(pExact * 100).toFixed(1)} percent, Trotter ${(pTrotter * 100).toFixed(1)} percent, error ${error.toFixed(4)}.`}
        />
        {/* auto-fit rather than lg:grid-cols-2 — that breakpoint keys off the
            viewport, but this lab renders inside the lesson's right rail, which
            is under 500px on a 1512px screen. The wide-window case therefore
            forced two columns into a container half that size. */}
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))' }}>
          <BlochSphere state={blochState} sourceLabel="|ψ(t)⟩" stateLabel="|ψ(t)⟩" showDetails={false} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">P(1), exact</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--accent-strong)' }}>{(pExact * 100).toFixed(1)}%</p>
            </div>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">P(1), {m}-step Trotter</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{(pTrotter * 100).toFixed(1)}%</p>
            </div>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">Trotter error</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: error < 0.01 ? 'var(--accent-strong)' : 'var(--warning)' }}>{error.toFixed(4)}</p>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>shrinks as m grows</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
