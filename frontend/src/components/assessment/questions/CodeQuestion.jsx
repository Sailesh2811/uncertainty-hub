import { useEffect, useId, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Play, Loader2, RotateCcw } from 'lucide-react'
import { useMonacoTheme } from '../../../lib/editorTheme.js'
import { executeCode, SIGNED_OUT_RUN_MESSAGE } from '../../../lib/executeCode.js'
import { getUser } from '../../../lib/auth.js'
import HintList from '../HintList.jsx'

/**
 * Code question: real execution through /api/execute, the same pipeline the
 * Compiler uses — not a fabricated animated trace. Grading is a trimmed
 * stdout match against the question's expectedOutput, computed here and
 * stored on the answer so grading.js does not need to re-run anything.
 *
 * Execution costs a real sandboxed subprocess, so it runs on an explicit
 * click (or Ctrl/Cmd+Enter), never on keystroke or on a timer.
 *
 * Monaco keeps Tab for indentation, so the line under the editor says how to
 * leave it (WCAG 2.1.2), and the outcome of a run is announced here as well
 * as drawn in the output panel beside it.
 */
export default function CodeQuestion({ item, answer, onAnswer, readOnly = false }) {
  const { beforeMount, theme } = useMonacoTheme()
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const code = answer?.code ?? item.starterCode
  const signedIn = Boolean(getUser())
  const id = useId()
  const runRef = useRef(null)

  async function run() {
    if (running || readOnly) return
    if (!signedIn) {
      onAnswer({ code, hasRun: true, correct: false, stdout: '', stderr: SIGNED_OUT_RUN_MESSAGE })
      setStatus(SIGNED_OUT_RUN_MESSAGE)
      return
    }
    setRunning(true)
    setStatus('Running your program.')
    const result = await executeCode(code, { surface: 'assessment' })
    setRunning(false)
    // A contest question arrives with no expectedOutput: the server holds the
    // key and grades the *code* at submit, re-running it itself. `correct` is
    // null there rather than false, because nothing on this side knows.
    const knowsKey = typeof item.expectedOutput === 'string'
    const correct = knowsKey
      ? result.ok && result.stdout.trim() === item.expectedOutput.trim()
      : null
    onAnswer({ code, hasRun: true, correct, stdout: result.stdout, stderr: result.stderr })
    if (!result.ok) setStatus('Run finished with an error. The output panel shows it.')
    else if (!knowsKey) setStatus('Run finished. The output panel shows what it printed.')
    else setStatus(correct ? 'Run finished. Output matches.' : 'Run finished. Output differs from the expected line.')
  }

  useEffect(() => { runRef.current = run })

  function resetToStarter() {
    onAnswer({ code: item.starterCode, hasRun: false })
    setStatus('Editor reset to the starter code.')
  }

  function handleMount(editor, monaco) {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.())
  }

  const changed = code !== item.starterCode

  return (
    <div className="qr-code-question">
      <div className="qr-code-editor">
        <Editor
          height="320px"
          defaultLanguage="python"
          value={code}
          onChange={(val) => { if (!readOnly) onAnswer({ ...answer, code: val || '', hasRun: false }) }}
          beforeMount={beforeMount}
          onMount={handleMount}
          theme={theme}
          options={{
            ariaLabel: 'Python code for this question',
            readOnly,
            fontSize: 13,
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
      <p className="qr-code-keys" id={`${id}-keys`}>
        Ctrl+Enter (Cmd+Enter on a Mac) runs the code. Tab indents; press Ctrl+M, then Tab, to move focus out of the editor.
      </p>

      <div className="qr-code-toolbar">
        <button type="button" className="btn-secondary btn-sm" onClick={run} disabled={running || readOnly}>
          {running ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {running ? 'Running' : 'Run'}
        </button>
        {!readOnly && changed && (
          <button type="button" className="btn-quiet btn-sm" onClick={resetToStarter}>
            <RotateCcw size={14} aria-hidden="true" /> Reset to starter
          </button>
        )}
        {!signedIn && <span className="qr-code-hint">{SIGNED_OUT_RUN_MESSAGE}</span>}
      </div>
      <p className="qr-code-status" role="status" aria-live="polite">{status}</p>

      <HintList hints={item.hints} />
    </div>
  )
}
