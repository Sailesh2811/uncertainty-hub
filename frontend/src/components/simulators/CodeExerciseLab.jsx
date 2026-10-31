import { useEffect, useId, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Play, Loader2, RotateCcw, ExternalLink, Lightbulb } from 'lucide-react'
import GuidedExperiments from './GuidedExperiments.jsx'
import CountsChart from '../compiler/CountsChart.jsx'
import { useMonacoTheme } from '../../lib/editorTheme.js'
import { executeCode, SIGNED_OUT_RUN_MESSAGE } from '../../lib/executeCode.js'
import { getUser } from '../../lib/auth.js'
import { encodeProgram, shareUrlFor } from '../../lib/codeShare.js'
import { verdictFor, sdkOf } from '../../lib/codeExercises.js'

/*
 * The code lab shared by the QTM 05 Programming lessons.
 *
 * Each lesson lists its exercises in JSON (`simulation.exercises`, see
 * lib/codeExercises.js). The reader edits the starter in Monaco, runs it on
 * the server through executeCode() with surface 'lesson' (the coursework
 * meter), and reads the output beside a plain check: does the printed output
 * contain what a correct program prints. Nothing is scored. "Open in
 * Compiler" carries the program in the URL fragment, as a share link does.
 *
 * Runs only on a click or Ctrl+Enter, never on a keystroke: each run is a
 * sandboxed process.
 */

const VERDICT_TEXT = {
  pass: 'Output matches. The program prints what a correct one prints.',
  differs: 'The program ran, but its output is not what this exercise expects yet.',
  error: 'The run ended with an error. Read the message below.',
}

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const pre = {
  margin: 0,
  padding: '10px 12px',
  background: 'var(--surface-muted)',
  border: '1px solid var(--border)',
  borderRadius: 4,
  fontFamily: 'var(--font-mono)',
  fontSize: 12.5,
  whiteSpace: 'pre-wrap',
  overflowX: 'auto',
  maxHeight: 280,
}

function Exercise({ ex }) {
  const { beforeMount, theme } = useMonacoTheme()
  const [code, setCode] = useState(ex.starter)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState(null)
  const [showHint, setShowHint] = useState(false)
  const [status, setStatus] = useState('')
  const runRef = useRef(null)
  const id = useId()
  const signedIn = Boolean(getUser())

  async function run() {
    if (running) return
    if (!signedIn) {
      setStatus(SIGNED_OUT_RUN_MESSAGE)
      return
    }
    setRunning(true)
    setStatus('Running your program.')
    const r = await executeCode(code, { surface: 'lesson' })
    setRunning(false)
    setResult(r)
    setStatus(VERDICT_TEXT[verdictFor(r, ex.expect)])
  }

  useEffect(() => { runRef.current = run })

  async function openInCompiler() {
    const res = await encodeProgram(code, sdkOf(code))
    if (res.error) {
      setStatus(res.error)
      return
    }
    window.open(shareUrlFor(res.fragment), '_blank', 'noopener')
  }

  const verdict = result ? verdictFor(result, ex.expect) : null

  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-exercise={ex.id}>
      <div>
        <span className="section-eyebrow">Exercise</span>
        <h4 style={{ margin: '4px 0 6px', fontSize: 17 }}>{ex.title}</h4>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>{ex.task}</p>
      </div>

      <div style={{ border: '1px solid var(--border-strong)', borderRadius: 6, overflow: 'hidden' }}>
        <Editor
          height="300px"
          defaultLanguage="python"
          value={code}
          onChange={(v) => setCode(v || '')}
          beforeMount={beforeMount}
          onMount={(editor, monaco) => editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.())}
          theme={theme}
          options={{
            ariaLabel: `Python code for the exercise ${ex.title}`,
            fontSize: 13,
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
      <p id={`${id}-keys`} style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Ctrl+Enter (Cmd+Enter on a Mac) runs the code. Tab indents; press Ctrl+M, then Tab, to move focus out of the editor.
      </p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn-primary btn-sm" onClick={run} disabled={running}>
          {running ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {running ? 'Running' : 'Run'}
        </button>
        {code !== ex.starter && (
          <button type="button" className="btn-quiet btn-sm" onClick={() => { setCode(ex.starter); setStatus('Editor reset to the starter code.') }}>
            <RotateCcw size={14} aria-hidden="true" /> Reset
          </button>
        )}
        {ex.hint && (
          <button type="button" className="btn-quiet btn-sm" aria-expanded={showHint} onClick={() => setShowHint((s) => !s)}>
            <Lightbulb size={14} aria-hidden="true" /> {showHint ? 'Hide hint' : 'Hint'}
          </button>
        )}
        <button type="button" className="btn-quiet btn-sm" onClick={openInCompiler}>
          <ExternalLink size={14} aria-hidden="true" /> Open in Compiler
        </button>
      </div>
      {showHint && <p style={{ margin: 0, fontSize: 13 }}>{ex.hint}</p>}

      <p role="status" aria-live="polite" data-verdict={verdict || ''} style={{
        margin: 0,
        fontSize: 13,
        color: verdict === 'pass' ? 'var(--signal)' : verdict === 'error' ? 'var(--danger)' : 'var(--text-secondary)',
      }}>
        {status}
      </p>

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {result.stdout && <pre style={pre} aria-label="Program output">{result.stdout}</pre>}
          {result.stderr && <pre style={{ ...pre, color: 'var(--danger)' }} aria-label="Error output">{result.stderr}</pre>}
          {result.images?.map((src, i) => (
            <img key={i} src={`data:image/png;base64,${src}`} alt={`Plot ${i + 1} from the program`}
              style={{ maxWidth: '32rem', width: '100%', borderRadius: 4, border: '1px solid var(--border)' }} />
          ))}
          <CountsChart sets={result.counts} />
        </div>
      )}
    </div>
  )
}

export default function CodeExerciseLab({ lesson }) {
  const exercises = lesson?.simulation?.exercises || []
  const [active, setActive] = useState(0)
  const ex = exercises[active]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then run the program and read what it prints." />

      {exercises.length > 1 && (
        <div role="group" aria-label="Exercises" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {exercises.map((e, i) => (
            <button key={e.id} type="button" aria-pressed={i === active} onClick={() => setActive(i)} style={pill(i === active)}>
              {i + 1}. {e.title}
            </button>
          ))}
        </div>
      )}

      {ex ? <Exercise key={ex.id} ex={ex} /> : <p>This lesson has no exercises yet.</p>}
    </div>
  )
}
