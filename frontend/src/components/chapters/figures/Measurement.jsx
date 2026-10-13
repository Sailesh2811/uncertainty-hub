import { useState } from 'react'

/**
 * Fig. — measure once, and the state is gone.
 *
 * Two things have to land here and they pull in opposite directions, which is
 * why they get one figure rather than two. Over many runs the tally converges
 * on |α|², so the amplitudes really are predicting something. But each
 * individual run returns one bit and leaves the qubit at a pole — so no single
 * run ever reveals α, and no amount of staring at one qubit will get it out.
 *
 * The reader has to re-prepare between shots, by hand, every time. That
 * button is the lesson: it is doing what a real experiment does, and the
 * mild tedium of it is the honest cost of the Born rule.
 */

const THETA = 74 // ≈ 63% / 37%, lopsided enough that convergence is visible

export default function Measurement() {
  const rad = (THETA * Math.PI) / 180
  const alpha = Math.cos(rad / 2)
  const beta = Math.sin(rad / 2)
  const p0 = alpha * alpha

  const [tally, setTally] = useState({ 0: 0, 1: 0 })
  const [collapsed, setCollapsed] = useState(null)

  const shots = tally[0] + tally[1]
  const observed = shots > 0 ? tally[0] / shots : 0

  function measure() {
    const outcome = Math.random() < p0 ? 0 : 1
    setCollapsed(outcome)
    setTally((prev) => ({ ...prev, [outcome]: prev[outcome] + 1 }))
  }

  function runMany() {
    let zeros = 0
    for (let i = 0; i < 100; i += 1) if (Math.random() < p0) zeros += 1
    setTally((prev) => ({ 0: prev[0] + zeros, 1: prev[1] + (100 - zeros) }))
    setCollapsed(null)
  }

  function reset() {
    setTally({ 0: 0, 1: 0 })
    setCollapsed(null)
  }

  return (
    <div className="fig-meas">
      <div className="fig-meas-stage">
        <div className={`fig-meas-qubit${collapsed !== null ? ' is-collapsed' : ''}`}>
          <p className="fig-meas-qubit-label">
            {collapsed === null ? 'Prepared' : 'After measuring'}
          </p>
          <p className="fig-meas-ket">
            {collapsed === null
              ? <>{alpha.toFixed(2)} |0⟩ + {beta.toFixed(2)} |1⟩</>
              : <>|{collapsed}⟩</>}
          </p>
          <p className="fig-meas-qubit-note">
            {collapsed === null
              ? 'Two amplitudes. Nothing has happened to it yet.'
              : 'One outcome, and the other amplitude is gone for good. Re-prepare to try again.'}
          </p>
        </div>

        <div className="fig-meas-controls">
          <button
            type="button"
            className="fig-meas-btn is-primary"
            onClick={collapsed === null ? measure : () => setCollapsed(null)}
          >
            {collapsed === null ? 'Measure once' : 'Re-prepare the qubit'}
          </button>
          <button type="button" className="fig-meas-btn" onClick={runMany}>
            Run 100 shots
          </button>
          <button type="button" className="fig-meas-btn is-quiet" onClick={reset} disabled={shots === 0}>
            Clear tally
          </button>
        </div>
      </div>

      <div className="fig-meas-tally">
        <div className="fig-meas-tally-head">
          <span>Tally over {shots} shot{shots === 1 ? '' : 's'}</span>
          <span>
            {shots > 0
              ? <>observed P(0) = <b>{observed.toFixed(3)}</b> · predicted <b>{p0.toFixed(3)}</b></>
              : <>predicted P(0) = <b>{p0.toFixed(3)}</b></>}
          </span>
        </div>

        {[0, 1].map((k) => {
          const predicted = k === 0 ? p0 : 1 - p0
          const share = shots > 0 ? tally[k] / shots : 0
          return (
            <div className="fig-meas-row" key={k}>
              <span className="fig-meas-key">{k}</span>
              <span className="fig-meas-track">
                <span className="fig-meas-fill" style={{ width: `${share * 100}%` }} />
                {/* The prediction as a standing line the bar grows toward —
                    convergence you can see, rather than two numbers to
                    compare in your head. */}
                <span className="fig-meas-target" style={{ left: `${predicted * 100}%` }}>
                  <i />
                </span>
              </span>
              <span className="fig-meas-count">{tally[k]}</span>
            </div>
          )
        })}

        <p className="fig-meas-foot">
          {shots === 0
            ? 'The marks show where the Born rule says the bars will settle.'
            : shots < 30
              ? 'Nowhere near the marks yet. A handful of shots tells you very little.'
              : 'The bars are finding the marks. That convergence is the only way the amplitudes ever become visible.'}
        </p>
      </div>
    </div>
  )
}
