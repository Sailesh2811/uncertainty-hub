import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { Play, RotateCcw, ChevronDown, Loader2, Copy, Check, Lock, Save, Trash2, Download, BookOpen } from 'lucide-react'
import { executeCode } from '../lib/executeCode.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { canAccessCompiler } from '../lib/access.js'
import { writeCompilerDraft } from '../lib/notebook/notebookStore.js'
import { useMonacoTheme } from '../lib/editorTheme.js'
import { deleteSnippet, listSnippets, saveSnippet } from '../lib/savedCode.js'
import { TEMPLATES, SDK_OPTIONS, defaultTemplate } from '../lib/compilerTemplates.js'
import TemplatesModal from '../components/compiler/TemplatesModal.jsx'
import RuntimeInfo from '../components/compiler/RuntimeInfo.jsx'
import './lesson.css'
import './compiler.css'

// Pull the final "ErrorType: message" line out of a Python traceback so it can
// be surfaced as a banner above the raw trace.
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

// Traceback line refs come out of the executor as `File "<user_code>", line N`
// or `File "/tmp/…", line N`. Pull each occurrence so the raw trace can be
// rendered as clickable segments the editor jumps to.
function ClickableStderr({ text, onJump }) {
  const segments = useMemo(() => {
    const out = []
    const re = /File "[^"]+", line (\d+)/g
    let last = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const start = m.index
      const end = start + m[0].length
      if (start > last) out.push({ kind: 'text', value: text.slice(last, start) })
      out.push({ kind: 'link', value: m[0], line: Number(m[1]) })
      last = end
    }
    if (last < text.length) out.push({ kind: 'text', value: text.slice(last) })
    return out
  }, [text])

  return (
    <pre className="compiler-stderr">
      {segments.map((s, i) => (
        s.kind === 'link'
          ? (
            <button
              key={i}
              type="button"
              className="compiler-trace-link"
              onClick={() => onJump(s.line)}
              title={`Jump to line ${s.line}`}
            >{s.value}</button>
          )
          : <span key={i}>{s.value}</span>
      ))}
    </pre>
  )
}

function CompilerGate() {
  const navigate = useNavigate()

  return (
    <div className="lesson-locked-gate">
      <div className="lesson-locked-card">
        <div className="lesson-locked-icon">
          <Lock size={32} />
        </div>
        <h2 className="lesson-locked-title">Sign in to run real quantum code</h2>
        <p className="lesson-locked-description">
          The compiler runs your code on our servers, so it needs a free account. Sign in to write and run Qiskit, Cirq and PennyLane programs, and keep them saved.
        </p>
        <button className="btn-cta" onClick={() => navigate(`/login?next=${encodeURIComponent('/compiler')}`)}>
          Sign in to continue
        </button>
      </div>
    </div>
  )
}

/**
 * Close a dropdown on click-outside or Escape.
 *
 * `setOpen` rather than a close callback on purpose: a state setter has a
 * stable identity, so the effect subscribes once instead of tearing down and
 * re-attaching both listeners on every render.
 */
function useDismiss(open, ref, setOpen) {
  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, ref, setOpen])
}

// A safe file name for a saved program: title if we have one, else a stamp.
function programFilename(title) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')
  const base = (title || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `${base || 'program-' + stamp}.py`
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function downloadPng(b64, name) {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  downloadBlob(new Blob([bytes], { type: 'image/png' }), name)
}

export default function Compiler() {
  const location = useLocation()
  // Verified against Supabase rather than read straight from the localStorage
  // mirror, so a dead session shows the sign-in gate instead of an editor
  // whose every run 401s.
  const user = useSessionUser()
  const hasCompilerAccess = canAccessCompiler(user)

  const [selectedSdk, setSelectedSdk] = useState(() => location.state?.sdk || 'qiskit')
  const [code, setCode] = useState(() => location.state?.code || TEMPLATES[0].code)
  const [currentTitle, setCurrentTitle] = useState(TEMPLATES[0].label)

  useEffect(() => {
    if (location.state?.code) {
      setCode(location.state.code)
      if (location.state?.title) setCurrentTitle(location.state.title)
    }
    if (location.state?.sdk) {
      setSelectedSdk(location.state.sdk)
    }
  }, [location.state])

  // Mirror the current editor state to localStorage so the Research Notebook's
  // code blocks can "Import from Compiler" without a backend round-trip.
  useEffect(() => {
    const t = setTimeout(() => writeCompilerDraft({ code, sdk: selectedSdk }), 400)
    return () => clearTimeout(t)
  }, [code, selectedSdk])

  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [running, setRunning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [snippetsOpen, setSnippetsOpen] = useState(false)
  const [snippets, setSnippets] = useState([])
  const [snippetsBusy, setSnippetsBusy] = useState(false)
  const [snippetError, setSnippetError] = useState('')
  const [snippetTitle, setSnippetTitle] = useState('')
  // Id awaiting a second click before it is actually deleted. An inline
  // two-step beats confirm(): a native modal blocks the whole page and looks
  // nothing like the rest of the app.
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [durationMs, setDurationMs] = useState(null)
  const [zoomedImage, setZoomedImage] = useState(null)
  const editorRef = useRef(null)
  const monacoRef = useRef(null)
  // Registers the palette-derived editor theme and re-registers it on switch.
  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()
  const snippetsRef = useRef(null)
  const runIdRef = useRef(0)
  // Monaco's addCommand captures its callback once at mount, so it would freeze
  // onto the initial `runCode` closure (stale `code`). Route the keybinding
  // through a ref that always points at the latest runCode instead.
  const runCodeRef = useRef(null)
  const selectedSdkLabel = SDK_OPTIONS.find((sdk) => sdk.id === selectedSdk)?.label || 'Qiskit'

  useDismiss(snippetsOpen, snippetsRef, setSnippetsOpen)

  // Snippets are fetched when the menu opens rather than on mount: most visits
  // never open it, and the list is stale the moment another tab saves anything.
  useEffect(() => {
    if (!snippetsOpen) return
    let cancelled = false
    setSnippetsBusy(true)
    setSnippetError('')
    listSnippets()
      .then((rows) => { if (!cancelled) setSnippets(rows) })
      .catch((err) => { if (!cancelled) setSnippetError(err.message) })
      .finally(() => { if (!cancelled) setSnippetsBusy(false) })
    return () => { cancelled = true }
  }, [snippetsOpen])

  // Close the plot lightbox on Escape
  useEffect(() => {
    if (!zoomedImage) return
    function handleKey(e) {
      if (e.key === 'Escape') setZoomedImage(null)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [zoomedImage])

  const runCode = useCallback(async () => {
    if (running) return
    const thisRunId = ++runIdRef.current
    setRunning(true)
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)

    // executeCode carries the auth header and maps the failure modes; this
    // page keeps only the race guard, which is genuinely its own concern.
    const result = await executeCode(code) // never throws
    // Only update state if this is still the latest run
    if (runIdRef.current !== thisRunId) return

    setOutput(result.ok ? (result.stdout || '(no output)') : result.stdout)
    setError(result.stderr)
    setImages(result.images)
    setDurationMs(result.durationMs)
    setRunning(false)
  }, [code, running])

  // Keep the ref pointed at the freshest runCode so the Ctrl+Enter keybinding
  // always runs the current editor contents, not the code captured at mount.
  useEffect(() => { runCodeRef.current = runCode }, [runCode])

  function resetCode() {
    const t = defaultTemplate(selectedSdk)
    setCode(t.code)
    setCurrentTitle(t.label)
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)
  }

  function clearRunState() {
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)
    setZoomedImage(null)
  }

  function selectSdk(sdk) {
    if (sdk === selectedSdk) return
    const t = defaultTemplate(sdk)
    setSelectedSdk(sdk)
    setCode(t.code)
    setCurrentTitle(t.label)
    clearRunState()
  }

  function loadTemplate(template) {
    setCode(template.code)
    setCurrentTitle(template.label)
    setSelectedSdk(template.sdk)
    clearRunState()
    setTemplatesOpen(false)
  }

  function copyOutput() {
    navigator.clipboard.writeText(output + error)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function downloadCode() {
    downloadBlob(new Blob([code], { type: 'text/x-python' }), programFilename(currentTitle))
  }

  function jumpToLine(line) {
    const editor = editorRef.current
    if (!editor || !line) return
    editor.revealLineInCenter(line)
    editor.setPosition({ lineNumber: line, column: 1 })
    editor.focus()
  }

  function handleEditorMount(editor, monaco) {
    editorRef.current = editor
    monacoRef.current = monaco
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
      () => runCodeRef.current?.(),
    )
  }

  if (!hasCompilerAccess) return <CompilerGate />

  // Return-channel job status: makes the write → dispatch → return loop visible.
  const jobStatus = running ? 'executing' : error ? 'error' : (output || images.length > 0) ? 'returned' : 'ready'
  const statusMeta = {
    ready: { label: 'Ready', glyph: '●' },
    executing: { label: 'Executing', glyph: '◐' },
    returned: { label: 'Returned', glyph: '●' },
    error: { label: 'Halted', glyph: '▲' },
  }[jobStatus]

  async function handleSaveSnippet(e) {
    e.preventDefault()
    const title = snippetTitle.trim()
    if (!title || snippetsBusy) return
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      const id = await saveSnippet(title, code)
      // Prepended rather than refetched: the list is ordered by updated_at
      // descending, so a new snippet belongs at the top either way.
      setSnippets((prev) => [{ id, title, code }, ...prev])
      setSnippetTitle('')
    } catch (err) {
      setSnippetError(err.message)
    } finally {
      setSnippetsBusy(false)
    }
  }

  async function handleDeleteSnippet(id) {
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      await deleteSnippet(id)
      setSnippets((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      setSnippetError(err.message)
    } finally {
      setConfirmDelete(null)
      setSnippetsBusy(false)
    }
  }

  function loadSnippet(snippet) {
    setCode(snippet.code)
    setCurrentTitle(snippet.title)
    setSnippetsOpen(false)
  }

  function toggleSnippets() {
    // Drop a half-armed delete when the menu closes, so reopening it later
    // does not leave a row one stray click from disappearing.
    setConfirmDelete(null)
    setSnippetsOpen((open) => !open)
  }

  return (
    <div className="compiler-page">
      {/* Toolbar */}
      <div className="compiler-toolbar">
        <div className="compiler-toolbar-left">
          <div className="compiler-sdk-tabs" aria-label="Choose quantum SDK">
            {SDK_OPTIONS.map((sdk) => (
              <button
                key={sdk.id}
                className={`compiler-sdk-tab${selectedSdk === sdk.id ? ' is-active' : ''}`}
                type="button"
                onClick={() => selectSdk(sdk.id)}
                aria-pressed={selectedSdk === sdk.id}
              >
                {sdk.label}
              </button>
            ))}
          </div>

          <button
            className="compiler-run-btn"
            onClick={runCode}
            disabled={running}
            aria-busy={running}
            aria-label={running ? 'Code is running' : 'Run code'}
          >
            {running
              ? <><Loader2 size={16} className="animate-spin" /> Running...</>
              : <><Play size={16} /> Run</>
            }
          </button>

          <button className="compiler-reset-btn" onClick={resetCode} aria-label="Reset to default code">
            <RotateCcw size={14} /> <span className="compiler-btn-text">Reset</span>
          </button>

          {/* Template gallery */}
          <button
            className="compiler-template-btn"
            onClick={() => setTemplatesOpen(true)}
            aria-haspopup="dialog"
            aria-label="Browse starter programs"
          >
            <BookOpen size={14} /> <span className="compiler-btn-text">Examples</span>
          </button>

          {/* Download the current program */}
          <button
            className="compiler-reset-btn"
            onClick={downloadCode}
            aria-label="Download current program as a .py file"
            title="Download the current program (.py)"
          >
            <Download size={14} /> <span className="compiler-btn-text">Download</span>
          </button>

          {/* Saved snippets */}
          <div className="compiler-template-wrap" ref={snippetsRef}>
            <button
              className="compiler-template-btn"
              onClick={toggleSnippets}
              aria-haspopup="menu"
              aria-expanded={snippetsOpen}
              aria-label="Saved snippets"
            >
              <Save size={14} /> <span className="compiler-btn-text">Snippets</span> <ChevronDown size={14} />
            </button>
            {snippetsOpen && (
              <div className="compiler-template-dropdown compiler-snippet-dropdown" role="menu">
                <form className="compiler-snippet-save" onSubmit={handleSaveSnippet}>
                  <input
                    className="compiler-snippet-input"
                    value={snippetTitle}
                    onChange={(e) => setSnippetTitle(e.target.value)}
                    placeholder="Save current code as..."
                    aria-label="Snippet title"
                    maxLength={120}
                  />
                  <button
                    type="submit"
                    className="compiler-snippet-save-btn"
                    disabled={!snippetTitle.trim() || snippetsBusy}
                  >
                    Save
                  </button>
                </form>

                {snippetError && (
                  <p className="compiler-snippet-error" role="alert">{snippetError}</p>
                )}

                {snippetsBusy && snippets.length === 0 && (
                  <p className="compiler-snippet-empty">Loading...</p>
                )}

                {!snippetsBusy && snippets.length === 0 && !snippetError && (
                  <p className="compiler-snippet-empty">No saved snippets yet.</p>
                )}

                {snippets.map((snippet) => (
                  <div key={snippet.id} className="compiler-snippet-row">
                    <button
                      className="compiler-template-item compiler-snippet-load"
                      role="menuitem"
                      onClick={() => loadSnippet(snippet)}
                      title={snippet.title}
                    >
                      {snippet.title}
                    </button>
                    <button
                      className={`compiler-snippet-delete${confirmDelete === snippet.id ? ' is-confirming' : ''}`}
                      onClick={() => (
                        confirmDelete === snippet.id
                          ? handleDeleteSnippet(snippet.id)
                          : setConfirmDelete(snippet.id)
                      )}
                      disabled={snippetsBusy}
                      aria-label={confirmDelete === snippet.id
                        ? `Confirm deleting ${snippet.title}`
                        : `Delete ${snippet.title}`}
                    >
                      {confirmDelete === snippet.id ? <Check size={14} /> : <Trash2 size={14} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <RuntimeInfo />
        </div>

        <div className="compiler-toolbar-right">
          <span className="compiler-hint">Ctrl + Enter to run</span>
        </div>
      </div>

      {/* Split view */}
      <div className="compiler-split">
        {/* Editor (left) */}
        <div className="compiler-editor-pane">
          <div className="compiler-pane-header">
            <span className="compiler-pane-label" title={currentTitle}>Source · {currentTitle}</span>
            <span className="compiler-backend-chip"><span className="compiler-backend-dot" /> {selectedSdkLabel}</span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="python"
            value={code}
            onChange={(val) => setCode(val || '')}
            onMount={handleEditorMount}
            beforeMount={monacoBeforeMount}
            theme={monacoTheme}
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', Consolas, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              lineNumbersMinChars: 3,
              renderLineHighlight: 'line',
              tabSize: 4,
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        </div>

        {/* Output (right) — the return channel */}
        <div className="compiler-output-pane">
          <div className={`compiler-pane-header compiler-return-header is-${jobStatus}`}>
            <span className="compiler-status" aria-live="polite">
              <span className="compiler-status-led" aria-hidden="true">{statusMeta.glyph}</span>
              <span className="compiler-status-label">{statusMeta.label}</span>
              <span className="compiler-status-sep">·</span>
              <span className="compiler-status-backend">
                {jobStatus === 'executing' ? `${selectedSdkLabel}…`
                  : jobStatus === 'returned' ? `exit 0 · ${(durationMs / 1000).toFixed(2)}s`
                  : jobStatus === 'error' ? 'exit 1' : selectedSdkLabel}
              </span>
            </span>
            <div className="compiler-output-actions">
              {(output || error || images.length > 0) && (
                <button className="compiler-copy-btn" onClick={copyOutput} aria-label="Copy output to clipboard">
                  {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                </button>
              )}
            </div>
            {running && <span className="compiler-scanline" aria-hidden="true" />}
          </div>
          <div className="compiler-output-body">
            {!output && !error && !running && images.length === 0 && (
              <div className="compiler-placeholder">
                <span className="compiler-placeholder-prompt">$</span>
                <p>No output yet. Run your program to send it to the {selectedSdkLabel} runtime, printed results, measurement counts, and plots return here.</p>
              </div>
            )}
            {running && (
              <div className="compiler-running">
                <Loader2 size={18} className="animate-spin" />
                <span>Executing on {selectedSdkLabel}…</span>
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
                <span className="compiler-result-label">
                  {images.length === 1 ? 'Plot' : `Plots (${images.length})`}
                </span>
                <div className="compiler-images">
                  {images.map((b64, i) => (
                    <div key={i} className="compiler-plot-wrap">
                      <button
                        type="button"
                        className="compiler-plot-btn"
                        onClick={() => setZoomedImage(b64)}
                        aria-label={`Expand plot ${i + 1}`}
                      >
                        <img src={`data:image/png;base64,${b64}`} alt={`Plot ${i + 1}`} className="compiler-plot" />
                      </button>
                      <button
                        type="button"
                        className="compiler-plot-download"
                        onClick={() => downloadPng(b64, `${programFilename(currentTitle).replace(/\.py$/, '')}-plot-${i + 1}.png`)}
                        aria-label={`Download plot ${i + 1} as PNG`}
                        title="Download plot (PNG)"
                      >
                        <Download size={12} /> PNG
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {error && (
              <section className="compiler-result-block">
                <span className="compiler-result-label compiler-result-label-error">Errors</span>
                {summarizeError(error) && (
                  <div className="compiler-error-banner">{summarizeError(error)}</div>
                )}
                <ClickableStderr text={error} onJump={jumpToLine} />
              </section>
            )}
          </div>
        </div>
      </div>

      <TemplatesModal
        open={templatesOpen}
        currentSdk={selectedSdk}
        onSelect={loadTemplate}
        onClose={() => setTemplatesOpen(false)}
      />

      {zoomedImage && (
        <div
          className="compiler-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded plot"
          onClick={() => setZoomedImage(null)}
        >
          <img
            src={`data:image/png;base64,${zoomedImage}`}
            alt="Expanded plot"
            className="compiler-lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="compiler-lightbox-close"
            onClick={() => setZoomedImage(null)}
            aria-label="Close expanded plot"
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
