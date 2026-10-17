import { useEffect, useRef } from 'react'
import { animate } from 'animejs'
import { Check } from 'lucide-react'
import VizDock from '../../circuit/VizDock.jsx'
import { targetKet, PASS_FIDELITY } from '../../../lib/quantum/challenges.js'
import { prefersReducedMotion } from '../prefersReducedMotion.js'

/**
 * Right panel for a circuit question: the same State Analysis dock the
 * Sandbox uses (Bloch sphere, Q-sphere, probabilities, statevector), plus a
 * fidelity strip against the question's target — the live "how close am I"
 * readout the Sandbox's ChallengePanel already established.
 *
 * The percentage itself is animejs-tweened (the bar's width already
 * transitions via CSS) rather than snapping frame to frame, and the strip
 * gets a one-shot settle animation the instant the target is actually
 * reached — both driven by direct ref mutation, not React state, so a
 * fast-changing circuit doesn't re-render the tree every animation frame.
 */
export default function LiveVizPanel({ item, circuit, sim, grade }) {
  const fidelity = grade?.detail?.fidelity ?? 0
  const pct = Math.round(fidelity * 1000) / 10
  const tone = grade?.correct ? 'is-pass' : fidelity > 0.6 ? 'is-close' : ''

  const valueRef = useRef(null)
  const shownPct = useRef(pct)
  const stripRef = useRef(null)
  const wasCorrect = useRef(Boolean(grade?.correct))

  useEffect(() => {
    if (valueRef.current) valueRef.current.textContent = `${shownPct.current.toFixed(1)}%`
  }, [])

  useEffect(() => {
    if (prefersReducedMotion()) {
      shownPct.current = pct
      if (valueRef.current) valueRef.current.textContent = `${pct.toFixed(1)}%`
      return
    }
    const tween = { value: shownPct.current }
    animate(tween, {
      value: pct,
      duration: 420,
      ease: 'outQuad',
      onUpdate: () => {
        shownPct.current = tween.value
        if (valueRef.current) valueRef.current.textContent = `${tween.value.toFixed(1)}%`
      },
    })
  }, [pct])

  useEffect(() => {
    const nowCorrect = Boolean(grade?.correct)
    if (nowCorrect && !wasCorrect.current && stripRef.current && !prefersReducedMotion()) {
      animate(stripRef.current, { scale: [0.97, 1], duration: 420, ease: 'outBack' })
    }
    wasCorrect.current = nowCorrect
  }, [grade?.correct])

  return (
    <div className="qr-circuit-viz">
      <div ref={stripRef} className="qr-fidelity-strip">
        <p className="qr-fidelity-target">
          Target <span>{targetKet({ target: item.target })}</span>
        </p>
        <div className={`cs-fidelity ${tone}`}>
          <div className="cs-fidelity-track" aria-hidden="true">
            <div className="cs-fidelity-fill" style={{ width: `${Math.max(0, pct)}%` }} />
          </div>
          <span className="sr-only">Fidelity {pct.toFixed(1)}%</span>
          <span ref={valueRef} className="cs-fidelity-value" aria-hidden="true" />
        </div>
        <p className="qr-fidelity-pass">Pass at {Math.round(PASS_FIDELITY * 1000) / 10}% fidelity</p>
        <div role="status">
          {grade?.correct && (
            <div className="cs-note is-ok">
              <Check size={14} aria-hidden="true" />
              <span>Target reached.</span>
            </div>
          )}
        </div>
      </div>
      <VizDock circuit={circuit} sim={sim} />
    </div>
  )
}
