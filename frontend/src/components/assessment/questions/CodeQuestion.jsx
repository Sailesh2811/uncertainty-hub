import { useState } from 'react'
import Editor from '@monaco-editor/react'
import { Play, Loader2 } from 'lucide-react'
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
 * click, never on keystroke or on a timer.
 */
export default function CodeQuestion({ item, answer, onAnswer }) {
  const { beforeMount, theme } = useMonacoTheme()
  const [running, setRunning] = useState(false)
  const code = answer?.code ?? item.starterCode
  const signedIn = Boolean(getUser())

  async function run() {
    if (!signedIn) {
      onAnswer({ code, hasRun: true, correct: false, stdout: '', stderr: SIGNED_OUT_RUN_MESSAGE })
      return
    }
    setRunning(true)
    const result = await executeCode(code, { surface: 'assessment' })
    setRunning(false)
    // A contest question arrives with no expectedOutput: the server holds the
    // key and grades the *code* at submit, re-running it itself. `correct` is
    // null there rather than false, because nothing on this side knows.
    const correct = typeof item.expectedOutput === 'string'
      ? result.ok && result.stdout.trim() === item.expectedOutput.trim()
      : null
    onAnswer({ code, hasRun: true, correct, stdout: result.stdout, stderr: result.stderr })
  }

  return (
    <div className="qr-code-question">
      <div className="qr-code-editor">
        <Editor
          height="320px"
          defaultLanguage="python"
          value={code}
          onChange={(val) => onAnswer({ ...answer, code: val || '', hasRun: false })}
          beforeMount={beforeMount}
          theme={theme}
          options={{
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

      <div className="qr-code-toolbar">
        <button type="button" className="cs-btn" onClick={run} disabled={running}>
          {running ? <Loader2 size={13} className="spin" /> : <Play size={13} />}
          {running ? 'Running…' : 'Run'}
        </button>
        {!signedIn && <span className="qr-code-hint">{SIGNED_OUT_RUN_MESSAGE}</span>}
      </div>

      <HintList hints={item.hints} />
    </div>
  )
}
