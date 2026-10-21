import { useMemo, useState } from 'react'
import { Target, Check, RefreshCw, X } from 'lucide-react'
import { CHALLENGES, PASS_FIDELITY, scoreChallenge, targetKet } from '../../lib/quantum/challenges.js'

const LEVELS = ['Warm-up', 'Entanglement', 'Hard']

/**
 * Pick a target state and see how close the circuit on the canvas is to it.
 *
 * Scored live rather than on a "submit" press: the point is to watch fidelity
 * move as gates are placed, which is what connects a gate to what it did.
 */
export default function ChallengePanel({ circuit, onPrepare }) {
  const [activeId, setActiveId] = useState(null)
  const challenge = CHALLENGES.find(c => c.id === activeId) || null

  const score = useMemo(
    () => (challenge ? scoreChallenge(circuit, challenge) : null),
    [circuit, challenge],
  )

  if (!challenge) {
    return (
      <section className="cs-panel cs-challenge">
        <div className="cs-panel-head">
          <div className="cs-panel-heading">
            <h2 className="cs-panel-title cs-panel-title--icon"><Target size={13} aria-hidden="true" /> Challenges</h2>
            <p className="cs-panel-sub">
              Build a named state from scratch and watch the score as you go.
            </p>
          </div>
        </div>

        <div className="cs-panel-body cs-challenge-list">
          {LEVELS.map(level => (
            <div key={level}>
              <div className="cs-menu-label">{level}</div>
              {CHALLENGES.filter(c => c.level === level).map(c => (
                <button key={c.id} className="cs-menu-item" onClick={() => setActiveId(c.id)}>
                  <span className="cs-challenge-name">{c.name}</span>
                  <span className="cs-challenge-meta">{c.numQubits}q · par {c.par}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>
    )
  }

  const pct = Math.round(score.fidelity * 1000) / 10
  // Below about 40% the bar is mostly noise; what matters is the last stretch.
  const tone = score.passed ? 'is-pass' : score.fidelity > 0.6 ? 'is-close' : ''

  return (
    <section className="cs-panel cs-challenge">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title cs-panel-title--icon"><Target size={13} aria-hidden="true" /> {challenge.name}</h2>
          <p className="cs-panel-sub">{challenge.brief}</p>
        </div>
        <button
          className="cs-btn is-icon"
          onClick={() => setActiveId(null)}
          title="Back to the challenge list"
          aria-label="Back to the challenge list"
        >
          <X size={14} />
        </button>
      </div>

      <div className="cs-panel-body">
        <p className="cs-challenge-target">
          Target <span>{targetKet(challenge)}</span>
        </p>

        {score.wrongWidth ? (
          <div className="cs-note is-info">
            <RefreshCw size={14} />
            <span>
              This one is on {challenge.numQubits} qubit{challenge.numQubits === 1 ? '' : 's'};
              the canvas has {circuit.numQubits}.
            </span>
            <button className="cs-linkbtn" onClick={() => onPrepare(challenge.numQubits)}>
              Set up the canvas
            </button>
          </div>
        ) : (
          <>
            <div className={`cs-fidelity ${tone}`}>
              <div className="cs-fidelity-track">
                <div className="cs-fidelity-fill" style={{ width: `${Math.max(0, pct)}%` }} />
              </div>
              <span className="cs-fidelity-value">{pct.toFixed(1)}%</span>
            </div>

            <dl className="cs-challenge-stats">
              <div><dt>Fidelity</dt><dd>{score.passed ? 'reached' : `needs ${(PASS_FIDELITY * 100).toFixed(1)}%`}</dd></div>
              <div><dt>Gates</dt><dd>{score.gates} / par {score.par}</dd></div>
            </dl>

            {score.passed && (
              <div className="cs-note is-ok">
                <Check size={14} />
                <span>
                  {score.underPar
                    ? `Solved in ${score.gates} gate${score.gates === 1 ? '' : 's'}, at or under par.`
                    : `Solved, in ${score.gates} gates. Par is ${score.par}, there is a shorter way.`}
                </span>
              </div>
            )}

            {score.measured && (
              <p className="cs-caption">
                Measure gates are ignored here. A collapsed run is one sample, not the
                state being asked for, so only the unitary part is scored.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
