import { useEffect, useRef } from 'react'
import { animate, stagger } from 'animejs'
import { CheckCircle, XCircle, Terminal } from 'lucide-react'
import { prefersReducedMotion } from '../prefersReducedMotion.js'

/**
 * Right panel for a code question: the real output from the last run. No
 * fabricated step-by-step animation — /api/execute runs real Python/Qiskit
 * server-side, and that output (or a Python traceback) is the honest thing
 * to show, the same as the Compiler does.
 *
 * The reveal itself is animated (fade/rise on the panel, a per-line stagger
 * on stdout/stderr) with animejs, so a run reads as something *arriving*
 * rather than the empty state instantly being replaced.
 */
export default function CodeTracePanel({ item, answer }) {
  const traceRef = useRef(null)
  const hasRun = Boolean(answer?.hasRun)

  useEffect(() => {
    if (!hasRun || !traceRef.current || prefersReducedMotion()) return
    animate(traceRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 320, ease: 'outQuad' })
    const lines = traceRef.current.querySelectorAll('.qr-code-output-line')
    if (lines.length) {
      animate(lines, {
        opacity: [0, 1],
        translateX: [-6, 0],
        delay: stagger(28, { start: 140 }),
        duration: 240,
        ease: 'outQuad',
      })
    }
  }, [hasRun, answer?.stdout, answer?.stderr])

  if (!hasRun) {
    return (
      <div className="cs-empty">
        Run the program to see its output here.
      </div>
    )
  }

  const stdoutLines = (answer.stdout || '(no output)').split('\n')
  const stderrLines = answer.stderr ? answer.stderr.split('\n') : []

  return (
    <div ref={traceRef} className="qr-code-trace">
      {/* In a contest the key is on the server, so `correct` is null and there
          is no expected output to quote. Saying nothing is the honest
          verdict: the server re-runs this program at submit and grades it. */}
      {answer.correct !== null && answer.correct !== undefined && (
        <div className={`cs-note ${answer.correct ? 'is-ok' : 'is-info'}`}>
          {answer.correct ? <CheckCircle size={14} /> : <XCircle size={14} />}
          <span>
            {answer.correct
              ? 'Output matches — correct.'
              : `Expected "${item.expectedOutput}".`}
          </span>
        </div>
      )}

      <div className="qr-code-output">
        <p className="qr-code-output-label"><Terminal size={12} /> stdout</p>
        <pre>
          {stdoutLines.map((line, i) => (
            <span key={i} className="qr-code-output-line">
              {line}
              {i < stdoutLines.length - 1 ? '\n' : ''}
            </span>
          ))}
        </pre>
        {stderrLines.length > 0 && (
          <>
            <p className="qr-code-output-label">stderr</p>
            <pre className="is-error">
              {stderrLines.map((line, i) => (
                <span key={i} className="qr-code-output-line">
                  {line}
                  {i < stderrLines.length - 1 ? '\n' : ''}
                </span>
              ))}
            </pre>
          </>
        )}
      </div>
    </div>
  )
}
