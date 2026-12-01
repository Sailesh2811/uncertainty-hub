// Code block: edit quantum code, import it from the Compiler, and run it
// against the *same* backend the Compiler uses (/api/execute) — the notebook
// never runs its own engine. Output (stdout/stderr/plots/counts) renders
// inline and is persisted with the note so results survive a reload. The run
// itself goes through lib/notebook/runResult.js, which "Run all code" shares:
// a run that never started leaves the last good output alone, a result knows
// which code produced it, and plots are uploaded rather than kept as base64.

import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  Play, Loader2, Copy, Check, Download, ExternalLink, ChevronDown, ChevronRight,
  CircleCheck, CircleX, LogIn, Layers, AlertTriangle,
} from 'lucide-react'
import { readCompilerDraft } from '../../lib/notebook/notebookStore.js'
import { toastSuccess, toastError } from './ui/toast.js'
import { useMonacoTheme } from '../../lib/editorTheme.js'
import { SIGNED_OUT_RUN_MESSAGE } from '../../lib/executeCode.js'
import { runCell, isStale, imageSrc } from '../../lib/notebook/runResult.js'
import CountsChart from '../compiler/CountsChart.jsx'
import { useSessionUser } from '../../lib/useSessionUser.js'
import { useRunAllowance } from '../compiler/useRunAllowance.js'
import { LoadingState } from '../ui/QubitLoader'

// Rough editor height: grow with the code, clamped so a long script scrolls
// internally instead of pushing the whole note down.
function editorHeight(code) {
  const lines = (code || '').split('\n').length
  return Math.min(520, Math.max(140, lines * 20 + 24))
}

const FRAMEWORKS = [
  { id: 'qiskit', label: 'Qiskit' },
  { id: 'cirq', label: 'Cirq' },
  { id: 'pennylane', label: 'PennyLane' },
  { id: 'python', label: 'Python' },
]

// Map a notebook framework to a Compiler SDK tab (Compiler has no plain Python).
const toSdk = (fw) => (fw === 'python' ? 'qiskit' : fw)

// `getCodeAbove` returns the code of the cells above this one, in order, for
// "Include cells above". `noteId` files uploaded plots under the right note.
export default function CodeBlock({ block, onChange, noteId = null, getCodeAbove = null }) {
  const navigate = useNavigate()
  const sessionUser = useSessionUser()
  const signedIn = Boolean(sessionUser)
  // Notebook runs draw on the same daily code-run meter as the Compiler.
  const { allowance, refresh: refreshAllowance } = useRunAllowance(sessionUser)
  const [announcement, setAnnouncement] = useState('')
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fwOpen, setFwOpen] = useState(false)
  const [outputCollapsed, setOutputCollapsed] = useState(false)
  const runRef = useRef(null)
  const result = block.lastResult
  const stale = isStale(result, block.code)

  const run = useCallback(async () => {
    if (running) return
    // Being signed out isn't an execution failure, and writing it into
    // `lastResult` would render it in the red output panel as though the code
    // had crashed — and persist that with the note. Say the actual thing.
    if (!signedIn) {
      toastError(SIGNED_OUT_RUN_MESSAGE)
      return
    }
    setRunning(true)
    setAnnouncement('')
    const above = block.withAbove && getCodeAbove ? getCodeAbove() : []
    const res = await runCell(block.code, { withAbove: block.withAbove, above, noteId }) // never throws
    refreshAllowance()
    setRunning(false)
    // A run that never started is not a result: the output from the last
    // run that did is still true, and is what the learner is writing up.
    if (res.failed) {
      toastError(res.message)
      setAnnouncement(`The run did not start. ${res.message} The previous output is unchanged.`)
      return
    }
    setAnnouncement(
      res.lastResult.status === 'ok'
        ? 'Run finished. The output is below the code.'
        : 'Run stopped with an error. The error is below the code.',
    )
    onChange({ lastResult: res.lastResult })
  }, [block.code, block.withAbove, running, signedIn, onChange, refreshAllowance, getCodeAbove, noteId])

  // Keep a stable ref so the Monaco Ctrl+Enter command always runs the latest.
  useEffect(() => {
    runRef.current = run
  }, [run])

  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()

  function handleEditorMount(editor, monaco) {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.())
  }

  function importFromCompiler() {
    const draft = readCompilerDraft()
    // A missing draft isn't a failed run. Writing it into `lastResult` rendered
    // it in the red execution-output panel, as though the code had crashed.
    if (!draft || !draft.code) {
      toastError('No Compiler draft found. Open the Compiler, write some code, then try again.')
      return
    }
    onChange({ code: draft.code, framework: draft.sdk || block.framework, lastResult: null })
    toastSuccess('Imported the current Compiler draft')
  }

  function openInCompiler() {
    navigate('/compiler', { state: { code: block.code, sdk: toSdk(block.framework) } })
  }

  function copy() {
    navigator.clipboard.writeText(block.code).then(
      () => {
        setCopied(true)
        toastSuccess('Code copied to clipboard')
        setTimeout(() => setCopied(false), 1600)
      },
      () => toastError("Couldn't copy, clipboard blocked"),
    )
  }

  const fwLabel = FRAMEWORKS.find((f) => f.id === block.framework)?.label || 'Qiskit'

  return (
    <div className="nb-code">
      <div className="nb-code-toolbar">
        <div
          className="nb-fw-wrap"
          onKeyDown={(e) => {
            if (e.key === 'Escape' && fwOpen) {
              e.stopPropagation()
              setFwOpen(false)
              e.currentTarget.querySelector('button')?.focus()
            }
          }}
        >
          <button
            type="button"
            className="nb-fw-btn"
            onClick={() => setFwOpen((o) => !o)}
            aria-expanded={fwOpen}
            aria-label={`Framework: ${fwLabel}`}
          >
            {fwLabel} <ChevronDown size={13} aria-hidden="true" />
          </button>
          {fwOpen && (
            <div className="nb-fw-menu" role="group" aria-label="Framework" onMouseLeave={() => setFwOpen(false)}>
              {FRAMEWORKS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={f.id === block.framework}
                  className={`nb-fw-item${f.id === block.framework ? ' is-active' : ''}`}
                  onClick={() => {
                    onChange({ framework: f.id })
                    setFwOpen(false)
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Signed out, the button is replaced rather than disabled: a greyed
            "Run" explains nothing, and the useful next step is the sign-in. */}
        {signedIn ? (
          <button
            type="button"
            className="nb-run-btn"
            onClick={run}
            disabled={running}
            aria-busy={running}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            title="Run (Ctrl+Enter in the editor)"
          >
            {running ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {running ? 'Running' : 'Run'}
          </button>
        ) : (
          <button
            className="nb-run-btn nb-run-btn-signin"
            onClick={() => navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`)}
            title={SIGNED_OUT_RUN_MESSAGE}
          >
            <LogIn size={14} /> Sign in to run
          </button>
        )}

        {signedIn && allowance && (
          <span className={`nb-code-allowance is-${allowance.tone}`}>{allowance.text}</span>
        )}

        <button
          type="button"
          className={`nb-code-icon-btn${block.withAbove ? ' is-on' : ''}`}
          onClick={() => onChange({ withAbove: !block.withAbove })}
          aria-pressed={Boolean(block.withAbove)}
          title={block.withAbove
            ? 'This cell runs after the code of every cell above it. Each run is still a fresh interpreter.'
            : 'Run the code of every cell above first, so this cell can use their variables'}
        >
          <Layers size={13} aria-hidden="true" /> Cells above
        </button>

        <div className="nb-code-toolbar-spacer" />

        <button type="button" className="nb-code-icon-btn" onClick={importFromCompiler} title="Replace this code with the Compiler's current program">
          <Download size={13} aria-hidden="true" /> Import
        </button>
        <button type="button" className="nb-code-icon-btn" onClick={openInCompiler} title="Open this code in the Compiler">
          <ExternalLink size={13} aria-hidden="true" /> Compiler
        </button>
        <button type="button" className="nb-code-icon-btn" onClick={copy} title="Copy code" aria-label="Copy code">
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
        </button>
      </div>
      <span className="sr-only" role="status">{announcement}</span>

      <div className="nb-code-editor-monaco" style={{ height: editorHeight(block.code) }}>
        <Editor
          height="100%"
          defaultLanguage="python"
          language="python"
          value={block.code}
          onChange={(val) => onChange({ code: val || '' })}
          onMount={handleEditorMount}
          beforeMount={monacoBeforeMount}
          theme={monacoTheme}
          loading={<LoadingState inline className="nb-block-loading" label="Loading editor…" />}
          options={{
            ariaLabel: `${fwLabel} code block. Ctrl+Enter runs it. Press Ctrl+M, then Tab, to move focus out of the editor.`,
            fontSize: 13.5,
            fontFamily: "'JetBrains Mono', Consolas, monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 12 },
            lineNumbersMinChars: 3,
            renderLineHighlight: 'line',
            tabSize: 4,
            wordWrap: 'on',
            automaticLayout: true,
            scrollbar: { alwaysConsumeMouseWheel: false },
          }}
        />
      </div>

      {result && (
        <div className={`nb-code-output${result.status === 'error' ? ' is-error' : ''}`}>
          <button className="nb-code-output-head" onClick={() => setOutputCollapsed((c) => !c)} aria-expanded={!outputCollapsed}>
            {outputCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
            <span className={`nb-code-status nb-code-status-${result.status === 'error' ? 'error' : 'ok'}`}>
              {result.status === 'error' ? <CircleX size={12} /> : <CircleCheck size={12} />}
              {result.status === 'error' ? 'Error' : 'Success'}
            </span>
            <span className="nb-code-output-label">Output</span>
            <span className="nb-code-output-spacer" />
            {stale && (
              <span className="nb-code-stale" title="The code changed after this run. Run it again to refresh the output.">
                <AlertTriangle size={12} aria-hidden="true" /> Out of date
              </span>
            )}
            {result.durationMs != null && <span className="nb-code-runtime">{(result.durationMs / 1000).toFixed(2)}s</span>}
          </button>
          {stale && <span className="sr-only">This output is out of date: the code changed since it ran.</span>}
          {!outputCollapsed && (
            <>
              {result.output && <pre className="nb-code-stdout">{result.output}</pre>}
              {result.counts?.length > 0 && (
                <div className="nb-code-counts"><CountsChart sets={result.counts} /></div>
              )}
              {result.images?.length > 0 && (
                <div className="nb-code-images">
                  {result.images.map((img, i) => (
                    <img key={i} src={imageSrc(img)} alt={`Plot ${i + 1}`} className="nb-code-plot" />
                  ))}
                </div>
              )}
              {result.error && <pre className="nb-code-stderr">{result.error}</pre>}
            </>
          )}
        </div>
      )}
    </div>
  )
}
