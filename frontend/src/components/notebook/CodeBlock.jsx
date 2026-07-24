// Code block: edit quantum code, import it from the Compiler, and run it
// against the *same* backend the Compiler uses (/api/execute) — the notebook
// never runs its own engine. Output (stdout/stderr/plots) renders inline and is
// persisted with the note so results survive a reload.

import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Play, Loader2, Copy, Check, Download, ExternalLink, ChevronDown, ChevronRight,
  CircleCheck, CircleX,
} from 'lucide-react'
import { readCompilerDraft } from '../../lib/notebook/notebookStore.js'

const FRAMEWORKS = [
  { id: 'qiskit', label: 'Qiskit' },
  { id: 'cirq', label: 'Cirq' },
  { id: 'pennylane', label: 'PennyLane' },
  { id: 'python', label: 'Python' },
]

// Map a notebook framework to a Compiler SDK tab (Compiler has no plain Python).
const toSdk = (fw) => (fw === 'python' ? 'qiskit' : fw)

export default function CodeBlock({ block, onChange }) {
  const navigate = useNavigate()
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fwOpen, setFwOpen] = useState(false)
  const [outputCollapsed, setOutputCollapsed] = useState(false)
  const taRef = useRef(null)
  const result = block.lastResult

  const run = useCallback(async () => {
    if (running) return
    setRunning(true)
    try {
      const res = await axios.post('/api/execute', { code: block.code })
      const d = res.data || {}
      onChange({
        lastResult: {
          status: d.success ? 'ok' : 'error',
          output: d.stdout || '',
          error: d.stderr || (d.success ? '' : 'Execution failed'),
          images: d.images || [],
          durationMs: typeof d.duration_ms === 'number' ? d.duration_ms : null,
          runAt: Date.now(),
        },
      })
    } catch (err) {
      let msg
      if (err.code === 'ERR_NETWORK') msg = 'Cannot connect to the server. Is the backend running?'
      else msg = err.response?.data?.detail || `Server error (${err.response?.status || 'unknown'})`
      onChange({ lastResult: { status: 'error', output: '', error: msg, images: [], durationMs: null, runAt: Date.now() } })
    } finally {
      setRunning(false)
    }
  }, [block.code, running, onChange])

  function importFromCompiler() {
    const draft = readCompilerDraft()
    if (!draft || !draft.code) {
      onChange({
        lastResult: {
          status: 'error',
          output: '',
          error: 'No Compiler draft found. Open the Compiler, write some code, then try again.',
          images: [],
          durationMs: null,
          runAt: Date.now(),
        },
      })
      return
    }
    onChange({ code: draft.code, framework: draft.sdk || block.framework, lastResult: null })
  }

  function openInCompiler() {
    navigate('/compiler', { state: { code: block.code, sdk: toSdk(block.framework) } })
  }

  function copy() {
    navigator.clipboard.writeText(block.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  function handleCodeChange(e) {
    onChange({ code: e.target.value })
  }

  // Tab inserts 4 spaces instead of moving focus.
  function handleKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = e.target
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = block.code.slice(0, start) + '    ' + block.code.slice(end)
      onChange({ code: next })
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4
      })
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      run()
    }
  }

  const fwLabel = FRAMEWORKS.find((f) => f.id === block.framework)?.label || 'Qiskit'

  return (
    <div className="nb-code">
      <div className="nb-code-toolbar">
        <div className="nb-fw-wrap">
          <button className="nb-fw-btn" onClick={() => setFwOpen((o) => !o)} aria-haspopup="menu" aria-expanded={fwOpen}>
            {fwLabel} <ChevronDown size={13} />
          </button>
          {fwOpen && (
            <div className="nb-fw-menu" role="menu" onMouseLeave={() => setFwOpen(false)}>
              {FRAMEWORKS.map((f) => (
                <button
                  key={f.id}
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

        <button className="nb-run-btn" onClick={run} disabled={running} aria-busy={running}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
          {running ? 'Running…' : 'Run'}
        </button>

        <div className="nb-code-toolbar-spacer" />

        <button className="nb-code-icon-btn" onClick={importFromCompiler} title="Import code from the Compiler">
          <Download size={13} /> Import
        </button>
        <button className="nb-code-icon-btn" onClick={openInCompiler} title="Open this code in the Compiler">
          <ExternalLink size={13} /> Compiler
        </button>
        <button className="nb-code-icon-btn" onClick={copy} title="Copy code">
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      </div>

      <textarea
        ref={taRef}
        className="nb-code-editor"
        value={block.code}
        onChange={handleCodeChange}
        onKeyDown={handleKeyDown}
        spellCheck="false"
        placeholder="# Write quantum code here — Ctrl+Enter to run"
        rows={Math.min(24, Math.max(4, block.code.split('\n').length + 1))}
      />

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
            {result.durationMs != null && <span className="nb-code-runtime">{(result.durationMs / 1000).toFixed(2)}s</span>}
          </button>
          {!outputCollapsed && (
            <>
              {result.output && <pre className="nb-code-stdout">{result.output}</pre>}
              {result.images?.length > 0 && (
                <div className="nb-code-images">
                  {result.images.map((b64, i) => (
                    <img key={i} src={`data:image/png;base64,${b64}`} alt={`Plot ${i + 1}`} className="nb-code-plot" />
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
