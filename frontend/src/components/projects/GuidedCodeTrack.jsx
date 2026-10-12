import { useCallback, useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import {
  Play, RotateCcw, Loader2, Check, ChevronLeft, ChevronRight,
  Lightbulb, CircleCheck, CircleDot, Lock, Eye, EyeOff, ClipboardCheck,
} from 'lucide-react'
import { MathContent } from '../RichMathText.jsx'
import { useMonacoTheme } from '../../lib/editorTheme.js'
import { executeCode, SIGNED_OUT_RUN_MESSAGE } from '../../lib/executeCode.js'
import { useSessionUser } from '../../lib/useSessionUser.js'

function summarizeError(stderr) {
  if (!stderr) return null
  const lines = stderr.trimEnd().split('\n')
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim()
    if (line && /^[A-Za-z_][\w.]*(Error|Exception|Warning|Interrupt|Exit)\b/.test(line)) {
      return line
    }
  }
  return null
}

export default function GuidedCodeTrack({ steps, onComplete }) {
  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()
  const signedIn = Boolean(useSessionUser())
  const [stepIndex, setStepIndex] = useState(0)
  const [codes, setCodes] = useState(() => steps.map((s) => s.code))
  const [passed, setPassed] = useState(() => steps.map(() => false))
  const [showHint, setShowHint] = useState(false)
  const [showSolution, setShowSolution] = useState(false)

  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [running, setRunning] = useState(false)
  const [checkResult, setCheckResult] = useState(null) // { pass, message }
  const runIdRef = useRef(0)

  const step = steps[stepIndex]
  const code = codes[stepIndex]
  const furthestUnlocked = passed.findIndex((p) => !p) === -1
    ? steps.length - 1
    : passed.findIndex((p) => !p)

  // Reset transient run state when switching steps.
  //
  // Done during render, not in an effect. As an effect this ran a *second*
  // render pass after every step change — the new step painted once carrying
  // the previous step's output and check result, then again cleared. React's
  // documented pattern for "reset state when a value changes" is to compare
  // against the previous value while rendering, which discards the stale pass
  // before it is ever committed.
  const [prevStepIndex, setPrevStepIndex] = useState(stepIndex)
  if (prevStepIndex !== stepIndex) {
    setPrevStepIndex(stepIndex)
    setOutput('')
    setError('')
    setImages([])
    setCheckResult(null)
    setShowHint(false)
    setShowSolution(false)
  }

  function updateCode(val) {
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? (val || '') : c)))
  }

  function applySolution() {
    if (!step.solution) return
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? step.solution : c)))
    setShowSolution(false)
  }

  const runAndCheck = useCallback(async () => {
    if (running) return
    // Projects aren't behind RequireAuth, so a signed-out visitor can reach a
    // lab. /api/execute is authenticated, so tell them that plainly rather than
    // failing the step with a server error they can't act on.
    if (!signedIn) {
      setError(SIGNED_OUT_RUN_MESSAGE)
      setCheckResult({ pass: false, message: 'Sign in to run this step.' })
      return
    }
    const thisRunId = ++runIdRef.current
    setRunning(true)
    setOutput('')
    setError('')
    setImages([])
    setCheckResult(null)

    const run = await executeCode(code, { surface: 'project' }) // never throws
    if (runIdRef.current !== thisRunId) return

    if (run.failed) {
      // The request never completed, so there is no output to validate against.
      // Running `step.validate` on empty stdout would report the step as failed
      // for a reason that has nothing to do with the learner's code.
      setError(run.stderr)
      setRunning(false)
      setCheckResult({ pass: false, message: 'Could not run your code.' })
      return
    }

    const { stdout, stderr, images } = run
    setOutput(stdout || (run.ok ? '(no output)' : ''))
    setError(stderr)
    setImages(images)
    setRunning(false)

    const result = step.validate({ code, stdout, stderr, imageCount: images.length })
    setCheckResult(result)
    if (result.pass) {
      setPassed((prev) => {
        if (prev[stepIndex]) return prev
        const next = prev.map((p, i) => (i === stepIndex ? true : p))
        if (next.every(Boolean)) onComplete?.()
        return next
      })
    }
  }, [code, running, signedIn, step, stepIndex, onComplete])

  function resetStep() {
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? steps[i].code : c)))
    setOutput('')
    setError('')
    setImages([])
    setCheckResult(null)
  }

  function goTo(i) {
    if (i < 0 || i >= steps.length) return
    if (i > furthestUnlocked) return // locked
    setStepIndex(i)
  }

  // The editor only mounts once, so its Ctrl+Enter command would capture the
  // first runAndCheck closure and keep running step 1's code forever. Route the
  // command through a ref that always points at the latest runAndCheck.
  const runRef = useRef(runAndCheck)
  useEffect(() => { runRef.current = runAndCheck }, [runAndCheck])

  function handleEditorMount(editor, monaco) {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.())
  }

  const canAdvance = passed[stepIndex] && stepIndex < steps.length - 1

  const doneCount = passed.filter(Boolean).length

  return (
    <div className="gct">
      {/* Build checklist — the steps as a connected rail */}
      <div className="gct-stepper" role="tablist" aria-label="Build steps">
        <span className="gct-stepper-track" aria-hidden="true">
          <span
            className="gct-stepper-fill"
            style={{ width: steps.length > 1 ? `${(doneCount / steps.length) * 100}%` : '0%' }}
          />
        </span>
        {steps.map((s, i) => {
          const locked = i > furthestUnlocked
          const state = passed[i] ? 'done' : i === stepIndex ? 'active' : locked ? 'locked' : 'open'
          return (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === stepIndex}
              className={`gct-step-dot is-${state}`}
              onClick={() => goTo(i)}
              disabled={locked}
              title={s.title}
            >
              {passed[i]
                ? <CircleCheck size={15} />
                : locked
                  ? <Lock size={13} />
                  : <CircleDot size={15} />}
              <span className="gct-step-num">{i + 1}</span>
            </button>
          )
        })}
      </div>

      {/* Current step header */}
      <div className="gct-head">
        <span className="gct-step-kicker">Step {stepIndex + 1} / {steps.length}</span>
        <h3 className="gct-step-title">{step.title}</h3>
        <p className="gct-step-goal"><MathContent value={step.goal} /></p>
      </div>

      {showHint && step.hint && (
        <div className="gct-hint"><Lightbulb size={15} /> <span>{step.hint}</span></div>
      )}

      {showSolution && step.solution && (
        <div className="gct-solution">
          <div className="gct-solution-head">
            <span className="gct-solution-label">Reference solution</span>
            <button className="gct-solution-apply" onClick={applySolution}>
              <ClipboardCheck size={14} /> Apply to my code
            </button>
          </div>
          <pre className="gct-solution-code">{step.solution}</pre>
          <p className="gct-solution-note">Try it yourself first, peeking is fine when you're stuck. Apply replaces your editor with this code.</p>
        </div>
      )}

      {/* Editor window */}
      <div className="gct-window">
        <div className="gct-window-bar">
          <span className="gct-filename">
            <span className="gct-file-dot" aria-hidden="true" />
            step-{stepIndex + 1}.py
          </span>
          <div className="gct-window-actions">
            <button className="gct-icon-btn" onClick={resetStep} title="Reset to starter code">
              <RotateCcw size={14} /> <span className="gct-icon-btn-text">Reset</span>
            </button>
            <button
              className={`gct-icon-btn${showHint ? ' is-active' : ''}`}
              onClick={() => setShowHint((v) => !v)}
              title="Show a hint"
            >
              <Lightbulb size={14} /> <span className="gct-icon-btn-text">Hint</span>
            </button>
            {step.solution && (
              <button
                className={`gct-icon-btn${showSolution ? ' is-active' : ''}`}
                onClick={() => setShowSolution((v) => !v)}
                title="Reveal the solution"
              >
                {showSolution ? <EyeOff size={14} /> : <Eye size={14} />}
                <span className="gct-icon-btn-text">Solution</span>
              </button>
            )}
            <button className="gct-run-btn" onClick={runAndCheck} disabled={running} aria-busy={running}>
              {running
                ? <><Loader2 size={15} className="animate-spin" /> Checking…</>
                : <><Play size={15} /> Run &amp; check</>}
              <kbd className="gct-run-kbd">⌘⏎</kbd>
            </button>
          </div>
        </div>
        <div className="gct-editor">
          <Editor
            height="100%"
            defaultLanguage="python"
            path={`step-${stepIndex}.py`}
            value={code}
            onChange={updateCode}
            onMount={handleEditorMount}
            beforeMount={monacoBeforeMount}
            theme={monacoTheme}
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', Consolas, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 14, bottom: 14 },
              lineNumbersMinChars: 3,
              tabSize: 4,
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        </div>
      </div>

      {/* Console — verdict + program output */}
      <div className="gct-console">
        <div className="gct-console-bar">
          <span className="gct-console-title">
            <span className="gct-console-prompt">›_</span> Console
          </span>
          {checkResult && (
            <span className={`gct-status${checkResult.pass ? ' is-pass' : ' is-fail'}`}>
              {checkResult.pass ? <Check size={13} /> : <CircleDot size={13} />}
              {checkResult.pass ? 'Step passed' : 'Not passing yet'}
            </span>
          )}
        </div>

        <div className="gct-console-body">
          {checkResult && (
            <div className={`gct-verdict${checkResult.pass ? ' is-pass' : ' is-fail'}`}>
              {checkResult.pass ? <Check size={16} /> : <CircleDot size={16} />}
              <span>{checkResult.message}</span>
              {canAdvance && (
                <button className="gct-next-inline" onClick={() => goTo(stepIndex + 1)}>
                  Next step <ChevronRight size={15} />
                </button>
              )}
            </div>
          )}

          {output && (
            <section className="compiler-result-block">
              <span className="compiler-result-label">Output</span>
              <pre className="compiler-stdout">{output}</pre>
            </section>
          )}
          {images.length > 0 && (
            <section className="compiler-result-block">
              <span className="compiler-result-label">{images.length === 1 ? 'Plot' : `Plots (${images.length})`}</span>
              <div className="compiler-images">
                {images.map((b64, i) => (
                  <img key={i} src={`data:image/png;base64,${b64}`} alt={`Plot ${i + 1}`} className="compiler-plot" />
                ))}
              </div>
            </section>
          )}
          {error && (
            <section className="compiler-result-block">
              <span className="compiler-result-label compiler-result-label-error">Errors</span>
              {summarizeError(error) && <div className="compiler-error-banner">{summarizeError(error)}</div>}
              <pre className="compiler-stderr">{error}</pre>
            </section>
          )}
          {!output && !error && !images.length && !running && !checkResult && (
            <p className="compiler-placeholder">Edit the code, then <strong>Run &amp; check</strong> to pass this step.</p>
          )}
        </div>
      </div>

      {/* Footer nav */}
      <div className="gct-nav">
        <button className="gct-nav-btn" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex === 0}>
          <ChevronLeft size={15} /> Back
        </button>
        <span className="gct-nav-count">{doneCount} / {steps.length} steps done</span>
        <button className="gct-nav-btn is-primary" onClick={() => goTo(stepIndex + 1)} disabled={!canAdvance}>
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
