import { useCallback, useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import {
  Play, RotateCcw, Loader2, Check, ChevronRight, CircleDot, Lock, Lightbulb,
  ClipboardCheck, Maximize2, Minimize2,
} from 'lucide-react'
import { MathContent } from '../RichMathText.jsx'
import { TabStrip } from './WorkspaceShell.jsx'
import { tabPanelProps } from './workspaceState.js'
import { useMonacoTheme } from '../../lib/editorTheme.js'
import { executeCode, SIGNED_OUT_RUN_MESSAGE } from '../../lib/executeCode.js'
import { useSessionUser } from '../../lib/useSessionUser.js'
import { readCodes, writeCodes } from '../../lib/projectProgress.js'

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

// The run shortcut as this platform writes it.
const RUN_KEYS = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '')
  ? '⌘ Enter'
  : 'Ctrl Enter'

/*
 * The editor and the output share one column, and the reader decides how.
 * The share is the editor's percentage of the height: drag the bar between
 * them, move it with the arrow keys, or press the one button that gives the
 * output most of the room. It is remembered in this browser, since a reader
 * who likes a tall output likes it on every project.
 */
const SPLIT_KEY = 'qcb-code-split'
const SPLIT_DEFAULT = 50
const SPLIT_MIN = 20
const SPLIT_MAX = 80
const SPLIT_OUTPUT_BIG = 28
const clampSplit = (n) => Math.max(SPLIT_MIN, Math.min(SPLIT_MAX, n))

function readSplit() {
  try {
    const n = Number(window.localStorage.getItem(SPLIT_KEY))
    return n >= SPLIT_MIN && n <= SPLIT_MAX ? n : SPLIT_DEFAULT
  } catch {
    return SPLIT_DEFAULT
  }
}

function useRowSplit() {
  const [pct, setRaw] = useState(readSplit)
  const [dragEl, setDragEl] = useState(null)

  useEffect(() => {
    try { window.localStorage.setItem(SPLIT_KEY, String(Math.round(pct))) } catch { /* not kept, still works */ }
  }, [pct])

  // Listen on the window while dragging, so the pointer may leave the bar.
  // The cleanup also covers an unmount in the middle of a drag.
  useEffect(() => {
    if (!dragEl) return undefined
    const onMove = (e) => {
      const rect = dragEl.getBoundingClientRect()
      if (rect.height > 0) setRaw(clampSplit(((e.clientY - rect.top) / rect.height) * 100))
    }
    const onUp = () => setDragEl(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [dragEl])

  return { pct, setPct: (n) => setRaw(clampSplit(n)), startDrag: setDragEl, dragging: Boolean(dragEl) }
}

/**
 * The code track of one project.
 *
 * `slug` keys the reader's buffers in this browser (lib/projectProgress.js),
 * so a reload or a closed tab no longer starts every step from the starter
 * code. `passed` / `onPassedChange` let the workspace own which steps
 * validated, because it saves them to the account and restores them from it.
 *
 * Layout: the steps and the current task on top, then the editor, then one
 * bottom panel with three tabs (Output, Hint, Solution). The hint and the
 * solution used to open above the editor and push it down, which on a laptop
 * squeezed the output to nothing; in a tab they cost no height at all.
 */
export default function GuidedCodeTrack({ steps, slug, passed: passedProp, onPassedChange, onComplete }) {
  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()
  const signedIn = Boolean(useSessionUser())
  const [codes, setCodes] = useState(() => {
    const saved = slug ? readCodes(slug, steps.length) : null
    return steps.map((s, i) => saved?.[i] ?? s.code)
  })
  const [ownPassed, setOwnPassed] = useState(() => steps.map(() => false))
  const passed = passedProp ?? ownPassed
  // Open on the first step that has not passed, not always on step 1.
  const [stepIndex, setStepIndex] = useState(() => {
    const first = passed.findIndex((p) => !p)
    return first === -1 ? steps.length - 1 : first
  })
  const [storageOk, setStorageOk] = useState(true)
  const [panel, setPanel] = useState('output') // output | hint | solution
  // Failed checks on each step. Two in a row means the reader is stuck, and
  // the verdict then offers the hint outright; four, the solution as well.
  const [fails, setFails] = useState(() => steps.map(() => 0))

  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [runOk, setRunOk] = useState(true)
  const [running, setRunning] = useState(false)
  const [checkResult, setCheckResult] = useState(null) // { pass, message }
  const runIdRef = useRef(0)
  const stageRef = useRef(null)
  const bodyRef = useRef(null)
  const split = useRowSplit()

  // Keep the buffers in this browser, a quarter second after each change
  // (cheap, a few kB), and once more on the way out so the last keystrokes
  // before leaving are not the ones lost.
  const latestCodes = useRef(codes)
  useEffect(() => {
    latestCodes.current = codes
    if (!slug) return undefined
    const t = setTimeout(() => setStorageOk(writeCodes(slug, codes)), 250)
    return () => clearTimeout(t)
  }, [slug, codes])
  useEffect(() => () => { if (slug) writeCodes(slug, latestCodes.current) }, [slug])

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
    setRunOk(true)
    setCheckResult(null)
    setPanel('output')
  }

  function updateCode(val) {
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? (val || '') : c)))
  }

  function applySolution() {
    if (!step.solution) return
    // Same rule as Reset: the reader's own code is about to go, so ask first
    // when there is any of it (anything other than the starter or the
    // solution itself).
    if (code !== step.code && code !== step.solution
      && !window.confirm('Replace your code for this step with the solution? Your version will be lost.')) return
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? step.solution : c)))
    setPanel('output')
  }

  const runAndCheck = useCallback(async () => {
    if (running) return
    // The result is the point of a run, so it is brought into view whatever
    // tab the bottom panel was on.
    setPanel('output')
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    // Projects aren't behind RequireAuth, so a signed-out visitor can reach a
    // lab. /api/execute is authenticated, so tell them that plainly rather than
    // failing the step with a server error they can't act on.
    if (!signedIn) {
      setError(SIGNED_OUT_RUN_MESSAGE)
      setRunOk(false)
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
      setRunOk(false)
      setRunning(false)
      setCheckResult({
        pass: false,
        message: 'Your code did not reach the server, so this step was not checked. The reason is below. Try again in a moment.',
      })
      return
    }

    const { stdout, stderr, images } = run
    setOutput(stdout || (run.ok ? '(no output)' : ''))
    setError(stderr)
    setImages(images)
    setRunOk(Boolean(run.ok))
    setRunning(false)

    const result = step.validate({ code, stdout, stderr, imageCount: images.length })
    setCheckResult(result)
    setFails((prev) => prev.map((n, j) => (j === stepIndex ? (result.pass ? 0 : n + 1) : n)))
    if (result.pass && !passed[stepIndex]) {
      const next = passed.map((p, j) => (j === stepIndex ? true : p))
      if (passedProp) onPassedChange?.(next)
      else setOwnPassed(next)
      if (next.every(Boolean)) onComplete?.()
    }
  }, [code, running, signedIn, step, stepIndex, passed, passedProp, onPassedChange, onComplete])

  function resetStep() {
    // A reset throws the reader's code away, so it asks first when there is
    // anything of theirs to lose.
    if (code !== steps[stepIndex].code
      && !window.confirm('Replace your code for this step with the starter code? Your version will be lost.')) return
    setCodes((prev) => prev.map((c, i) => (i === stepIndex ? steps[i].code : c)))
    setOutput('')
    setError('')
    setImages([])
    setRunOk(true)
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

  function onResizerKey(e) {
    let next = null
    if (e.key === 'ArrowUp') next = split.pct - 4
    else if (e.key === 'ArrowDown') next = split.pct + 4
    else if (e.key === 'Home') next = SPLIT_MIN
    else if (e.key === 'End') next = SPLIT_MAX
    else if (e.key === 'Enter') next = SPLIT_DEFAULT
    if (next === null) return
    e.preventDefault()
    split.setPct(next)
  }

  const stuck = fails[stepIndex]
  const offerHint = stuck >= 2 && Boolean(step.hint)
  const offerSolution = stuck >= 4 && Boolean(step.solution)
  const canAdvance = passed[stepIndex] && stepIndex < steps.length - 1
  const doneCount = passed.filter(Boolean).length
  const outputIsBig = split.pct <= SPLIT_OUTPUT_BIG + 6
  const errorSummary = summarizeError(error)
  const hasResult = Boolean(output || error || images.length || checkResult)

  const panelTabs = [
    { key: 'output', label: 'Output' },
    ...(step.hint ? [{ key: 'hint', label: 'Hint' }] : []),
    ...(step.solution ? [{ key: 'solution', label: 'Solution' }] : []),
  ]

  const errorBlock = error && (
    <section className="compiler-result-block">
      <span className={`compiler-result-label${runOk ? '' : ' compiler-result-label-error'}`}>
        {runOk ? 'Warnings' : 'Error'}
      </span>
      {!runOk && errorSummary && <div className="compiler-error-banner">{errorSummary}</div>}
      <pre className={runOk ? 'compiler-stdout gct-warnings' : 'compiler-stderr'}>{error}</pre>
    </section>
  )

  return (
    <div className="gct">
      <div className="gct-top">
        <nav className="gct-stepper" aria-label="Build steps">
          {steps.map((s, i) => {
            const locked = i > furthestUnlocked
            const state = i === stepIndex ? 'active' : passed[i] ? 'done' : locked ? 'locked' : 'open'
            const said = passed[i] ? 'passed' : locked ? 'locked until the step before it passes' : 'not passed yet'
            return (
              <button
                key={i}
                type="button"
                aria-current={i === stepIndex ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s.title}, ${said}`}
                className={`gct-step-dot is-${state}`}
                onClick={() => goTo(i)}
                disabled={locked}
                title={locked ? `${s.title} (pass step ${i} first)` : s.title}
              >
                {passed[i]
                  ? <Check size={13} aria-hidden="true" />
                  : locked ? <Lock size={12} aria-hidden="true" /> : null}
                <span className="gct-step-num" aria-hidden="true">{i + 1}</span>
              </button>
            )
          })}
        </nav>
        <span className="gct-count">{doneCount} of {steps.length} passed</span>
      </div>

      <div className="gct-head">
        <h3 className="gct-step-title">{step.title}</h3>
        <p className="gct-step-goal"><MathContent value={step.goal} /></p>
      </div>

      <div className={`gct-stage${split.dragging ? ' is-dragging' : ''}`} ref={stageRef} style={{ '--gct-editor': split.pct }}>
        {/* Editor */}
        <div className="gct-window">
          <div className="gct-window-bar">
            <span className="gct-filename">step-{stepIndex + 1}.py</span>
            <div className="gct-window-actions">
              <button type="button" className="gct-icon-btn" onClick={resetStep} title="Go back to the starter code">
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
              <button type="button" className="gct-run-btn" onClick={runAndCheck} disabled={running} aria-busy={running}>
                {running
                  ? <><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Running</>
                  : <><Play size={15} aria-hidden="true" /> Run and check</>}
                <kbd className="gct-run-kbd" aria-hidden="true">{RUN_KEYS}</kbd>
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
                padding: { top: 12, bottom: 12 },
                lineNumbersMinChars: 3,
                tabSize: 4,
                wordWrap: 'on',
                automaticLayout: true,
              }}
            />
          </div>
        </div>

        <div
          className="gct-resizer"
          role="separator"
          tabIndex={0}
          aria-orientation="horizontal"
          aria-label="Resize the editor and the output"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(split.pct)}
          aria-valuetext={`Editor ${Math.round(split.pct)} percent of the height`}
          onPointerDown={(e) => { e.preventDefault(); split.startDrag(stageRef.current) }}
          onDoubleClick={() => split.setPct(SPLIT_DEFAULT)}
          onKeyDown={onResizerKey}
          title="Drag, or use the up and down arrow keys, to resize. Double-click or Enter resets."
        />

        {/* Bottom panel: the result, the hint and the solution */}
        <div className="gct-console">
          <div className="gct-console-bar">
            <TabStrip
              className="gct-tabs"
              tabClassName="gct-tab"
              label="Result and help"
              idPrefix="gct-out"
              tabs={panelTabs}
              value={panel}
              onChange={setPanel}
              renderTab={(t) => (
                <>
                  {t.label}
                  {t.key === 'output' && checkResult && (
                    <span className={`gct-tab-mark ${checkResult.pass ? 'is-pass' : 'is-fail'}`} aria-hidden="true" />
                  )}
                </>
              )}
            />
            <button
              type="button"
              className="gct-icon-btn gct-size-btn"
              onClick={() => split.setPct(outputIsBig ? SPLIT_DEFAULT : SPLIT_OUTPUT_BIG)}
              aria-pressed={outputIsBig}
              title={outputIsBig ? 'Give the editor its room back' : 'Give the output more room'}
            >
              {outputIsBig ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
              <span className="gct-icon-btn-text">{outputIsBig ? 'Smaller' : 'Larger'}</span>
            </button>
          </div>

          <div className="gct-console-body" ref={bodyRef} {...tabPanelProps('gct-out', 'output', panel === 'output')}>
            {/* Always in the DOM so a screen reader hears each verdict: a live
                region that appears with its content is often not announced. */}
            <div role="status" aria-live="polite" aria-atomic="true">
              {running && (
                <p className="gct-running">
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Running your code.
                </p>
              )}
              {checkResult && (
                <div className={`gct-verdict${checkResult.pass ? ' is-pass' : ' is-fail'}`}>
                  {checkResult.pass ? <Check size={16} aria-hidden="true" /> : <CircleDot size={16} aria-hidden="true" />}
                  <span>
                    <strong>{checkResult.pass ? `Step ${stepIndex + 1} passed. ` : 'Not passing yet. '}</strong>
                    {checkResult.message}
                  </span>
                  {canAdvance && (
                    <button type="button" className="gct-next-inline" onClick={() => goTo(stepIndex + 1)}>
                      Next step <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
              {checkResult && !checkResult.pass && (offerHint || offerSolution) && (
                <div className="gct-stuck">
                  <Lightbulb size={15} aria-hidden="true" />
                  <span>{offerSolution ? 'Still stuck? Compare your code with the solution.' : 'Stuck? There is a hint for this step.'}</span>
                  {offerHint && (
                    <button type="button" className="gct-solution-apply" onClick={() => setPanel('hint')}>Show the hint</button>
                  )}
                  {offerSolution && (
                    <button type="button" className="gct-solution-apply" onClick={() => setPanel('solution')}>Show the solution</button>
                  )}
                </div>
              )}
            </div>

            {/* A failed run leads with its error: the traceback is what the
                reader needs, and the partial output above it used to hide it. */}
            {!runOk && errorBlock}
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
            {runOk && errorBlock}

            {!hasResult && !running && (
              passed[stepIndex]
                ? (
                  <div className="gct-empty">
                    <p>You passed this step. Run it again any time to see its output.</p>
                    {canAdvance && (
                      <button type="button" className="gct-next-inline" onClick={() => goTo(stepIndex + 1)}>
                        Next step <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )
                : (
                  <div className="gct-empty">
                    <p>
                      Your output shows here. Edit the code above, then press <strong>Run and check</strong>
                      {step.hint ? '. Stuck? Open the Hint tab.' : '.'}
                    </p>
                  </div>
                )
            )}
          </div>

          {step.hint && (
            <div className="gct-console-body" {...tabPanelProps('gct-out', 'hint', panel === 'hint')}>
              <p className="gct-hint">{step.hint}</p>
            </div>
          )}

          {step.solution && (
            <div className="gct-console-body" {...tabPanelProps('gct-out', 'solution', panel === 'solution')}>
              <div className="gct-solution-head">
                <p className="gct-solution-note">Try it yourself first. Looking is fine when you are stuck.</p>
                <button type="button" className="gct-solution-apply" onClick={applySolution}>
                  <ClipboardCheck size={14} aria-hidden="true" /> Use this code
                </button>
              </div>
              <pre className="gct-solution-code">{step.solution}</pre>
            </div>
          )}
        </div>
      </div>

      {!storageOk && (
        <p className="gct-storage-note" role="alert">
          This browser is not keeping your code (storage is full or blocked).
          Copy anything you want to keep before you leave the page.
        </p>
      )}
    </div>
  )
}
