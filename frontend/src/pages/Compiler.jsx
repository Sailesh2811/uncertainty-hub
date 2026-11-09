import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  Play, RotateCcw, ChevronDown, Loader2, Copy, Check, Lock, Save, Trash2, Download, BookOpen, X,
  Square, Link2, History, WrapText, Eraser, ExternalLink, Pencil,
} from 'lucide-react'
import {
  executeCode, cancelRun, newRunId, fetchExecuteLimits, EXECUTE_LIMITS_FALLBACK,
} from '../lib/executeCode.js'
import { friendlyError } from '../lib/apiError.js'
import { useDialog } from '../lib/useDialog.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { canAccessCompiler } from '../lib/access.js'
import { readCompilerDraft, writeCompilerDraft } from '../lib/notebook/notebookStore.js'
import { useMonacoTheme } from '../lib/editorTheme.js'
import {
  deleteSnippet, listSnippets, saveSnippet, updateSnippet, packSnippetCode, unpackSnippetCode,
} from '../lib/savedCode.js'
import { encodeProgram, decodeProgram, shareUrlFor } from '../lib/codeShare.js'
import { readHistory, recordRun, clearHistory } from '../lib/compilerHistory.js'
import { circuitFromQASM } from '../lib/quantum/qasmImport.js'
import { encodeShare } from '../lib/quantum/persistence.js'
import { TEMPLATES, SDK_OPTIONS, defaultTemplate } from '../lib/compilerTemplates.js'
import TemplatesModal from '../components/compiler/TemplatesModal.jsx'
import RuntimeInfo from '../components/compiler/RuntimeInfo.jsx'
import CountsChart from '../components/compiler/CountsChart.jsx'
import AddToNotebookButton from '../components/notebook/AddToNotebookButton.jsx'
import { useRunAllowance } from '../components/compiler/useRunAllowance.js'
import './lesson.css'
import './compiler.css'
import QubitLoader, { LoadingState } from '../components/ui/QubitLoader'

// The modifier the platform actually uses, for the shortcut hints.
const MOD_KEY = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '') ? 'Cmd' : 'Ctrl'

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

// The line of the reader's own program the error came from. The executor runs
// the source through exec(), so its frames are `File "<string>", line N`;
// frames inside qiskit or numpy have real paths and are not the reader's
// line to fix. The last of the reader's frames is the one that raised.
function userErrorLine(stderr) {
  if (!stderr) return null
  const re = /File "(<string>|<user_code>)", line (\d+)/g
  let m
  let line = null
  while ((m = re.exec(stderr)) !== null) line = Number(m[2])
  return line
}

// Traceback line refs to the learner's own program come out of the executor
// as `File "<string>", line N`. Only those become jump links: a frame inside
// qiskit or numpy carries that library's line number, and linking it sent the
// cursor to an unrelated line of the reader's program.
function ClickableStderr({ text, onJump }) {
  const segments = useMemo(() => {
    const out = []
    const re = /File "(?:<string>|<user_code>)", line (\d+)/g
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

// The expanded plot. A real dialog: focus moves to its close button, Escape
// closes it, the page behind is inert, and focus returns to the thumbnail.
function PlotLightbox({ src, onClose }) {
  const panelRef = useRef(null)
  useDialog(panelRef, { onClose })
  return createPortal(
    <div className="compiler-lightbox" onClick={onClose}>
      <div
        ref={panelRef}
        className="compiler-lightbox-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Expanded plot"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <img src={`data:image/png;base64,${src}`} alt="Expanded plot" className="compiler-lightbox-img" />
        <button
          type="button"
          className="compiler-lightbox-close btn-secondary btn-sm"
          onClick={onClose}
          data-autofocus
        >
          <X size={16} aria-hidden="true" /> Close
        </button>
      </div>
    </div>,
    document.body,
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
      if (e.key !== 'Escape') return
      setOpen(false)
      // The panel is about to unmount; put focus back on its toggle rather
      // than letting it fall to <body>.
      ref.current?.querySelector('button')?.focus()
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

  // The buffer survives a reload or a trip to another page: it is restored
  // from the draft the page already mirrors to localStorage. Code handed over
  // by the sandbox's export (location.state) outranks the draft, because that
  // is an explicit request to open *that* program.
  const [restored] = useState(() => readCompilerDraft())
  const [selectedSdk, setSelectedSdk] = useState(() => location.state?.sdk || restored?.sdk || 'qiskit')
  const [code, setCode] = useState(() => location.state?.code || restored?.code || TEMPLATES[0].code)
  const [currentTitle, setCurrentTitle] = useState(() =>
    location.state?.code ? (location.state?.title || 'Exported circuit') : (restored?.title || TEMPLATES[0].label))

  // The program an export displaced is kept for one step (the same offer
  // Reset makes), and the router state is cleared once applied: history state
  // survives a reload, so leaving it would bring the export back over every
  // edit made since.
  const navigate = useNavigate()
  const [undoBuffer, setUndoBuffer] = useState(() => {
    const incoming = location.state?.code
    if (incoming && restored?.code && restored.code !== incoming) {
      return { code: restored.code, title: restored.title, sdk: restored.sdk }
    }
    return null
  })
  useEffect(() => {
    const incoming = location.state
    if (!incoming?.code && !incoming?.sdk) return
    const current = draftRef.current
    if (incoming.code) {
      if (current?.code && current.code !== incoming.code) setUndoBuffer({ ...current })
      setCode(incoming.code)
      if (incoming.title) setCurrentTitle(incoming.title)
    }
    if (incoming.sdk) setSelectedSdk(incoming.sdk)
    navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location.state, location.pathname, location.search, navigate])

  // A shared program arrives in the URL fragment (lib/codeShare.js). Like an
  // export it outranks the draft, keeps the displaced program for one step,
  // and is cleared from the address bar once read so a reload does not bring
  // it back over the edits made since.
  useEffect(() => {
    if (!window.location.hash.includes('code=')) return
    let cancelled = false
    decodeProgram(window.location.hash).then((shared) => {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
      if (cancelled || !shared) return
      const current = draftRef.current
      if (current?.code && current.code !== shared.code) setUndoBuffer({ ...current })
      setCode(shared.code)
      setSelectedSdk(shared.sdk)
      setCurrentTitle('Shared program')
      setLoadedSnippet(null)
    })
    return () => { cancelled = true }
  }, [])

  // Mirror the current editor state to localStorage: it is what restores the
  // buffer on the next visit, and what the Research Notebook's code blocks
  // read for "Import from Compiler". Debounced while typing, and flushed on
  // the way out so the last keystrokes before a navigation are not dropped.
  const draftRef = useRef(null)
  useEffect(() => {
    draftRef.current = { code, sdk: selectedSdk, title: currentTitle }
    const t = setTimeout(() => writeCompilerDraft(draftRef.current), 400)
    return () => clearTimeout(t)
  }, [code, selectedSdk, currentTitle])
  useEffect(() => {
    const flush = () => { if (draftRef.current) writeCompilerDraft(draftRef.current) }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  // True when the last run never reached the interpreter (offline, 402, 5xx):
  // its message is ours, not Python's, and it must not read as "exit 1".
  // null before any run, then 'ok' | 'error' (Python raised) | 'failed'.
  const [outcome, setOutcome] = useState(null)
  const [failedStatus, setFailedStatus] = useState(null)
  // What the live region says once a run settles. Set only on completion,
  // so a screen reader hears the outcome once rather than every state flip.
  const [announcement, setAnnouncement] = useState('')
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
  const [queuedMs, setQueuedMs] = useState(0)
  // Structured results beside stdout: show_counts() histograms, and the last
  // small QuantumCircuit as OpenQASM for "Open in Sandbox".
  const [countSets, setCountSets] = useState([])
  const [circuitQasm, setCircuitQasm] = useState(null)
  // 'timeout' | 'cancelled' when the last run was stopped before it ended.
  const [stopped, setStopped] = useState(null)
  const [stopping, setStopping] = useState(false)
  const [wrapOutput, setWrapOutput] = useState(true)
  const [zoomedImage, setZoomedImage] = useState(null)
  // The snippet the editor was loaded from, so Save updates it in place
  // instead of adding a copy every time. Cleared by anything that replaces
  // the program with something else (a template, Reset, an SDK switch).
  const [loadedSnippet, setLoadedSnippet] = useState(null)
  const [renaming, setRenaming] = useState(null) // { id, title }
  const [history, setHistory] = useState(() => readHistory())
  const [historyOpen, setHistoryOpen] = useState(false)
  const historyRef = useRef(null)
  // One line for outcomes that are not a run: a share link copied, a link
  // that could not be built, a circuit that could not be opened.
  const [notice, setNotice] = useState(null)
  const [limits, setLimits] = useState(EXECUTE_LIMITS_FALLBACK)
  const editorRef = useRef(null)
  const monacoRef = useRef(null)
  // Registers the palette-derived editor theme and re-registers it on switch.
  const { beforeMount: monacoBeforeMount, theme: monacoTheme } = useMonacoTheme()
  const snippetsRef = useRef(null)
  const runIdRef = useRef(0)
  // The server-side id and the request's abort handle of the run in flight,
  // for Stop.
  const liveRunRef = useRef(null)
  const saveRef = useRef(null)
  // Monaco's addCommand captures its callback once at mount, so it would freeze
  // onto the initial `runCode` closure (stale `code`). Route the keybinding
  // through a ref that always points at the latest runCode instead.
  const runCodeRef = useRef(null)
  const selectedSdkLabel = SDK_OPTIONS.find((sdk) => sdk.id === selectedSdk)?.label || 'Qiskit'

  useDismiss(snippetsOpen, snippetsRef, setSnippetsOpen)
  useDismiss(historyOpen, historyRef, setHistoryOpen)

  // The real limits, so the timeout the page quotes is the one that applies.
  useEffect(() => {
    let cancelled = false
    fetchExecuteLimits().then((l) => { if (!cancelled && l) setLimits(l) })
    return () => { cancelled = true }
  }, [])
  const timeoutS = limits.timeout_seconds || 30

  // Snippets are fetched when the menu opens rather than on mount: most visits
  // never open it, and the list is stale the moment another tab saves anything.
  useEffect(() => {
    if (!snippetsOpen) return
    let cancelled = false
    setSnippetsBusy(true)
    setSnippetError('')
    listSnippets()
      .then((rows) => { if (!cancelled) setSnippets(rows) })
      .catch((err) => { if (!cancelled) setSnippetError(friendlyError(err, 'Could not load your saved snippets. Try again in a moment.')) })
      .finally(() => { if (!cancelled) setSnippetsBusy(false) })
    return () => { cancelled = true }
  }, [snippetsOpen])

  const { allowance, refresh: refreshAllowance } = useRunAllowance(user)
  // 'danger' means the free runs are gone and the wallet cannot pay for the
  // next one, so a click could only come back as a 402. Run is disabled and
  // points at the allowance line, which says why and links to Pricing.
  const cannotRun = allowance?.tone === 'danger'
  // Stable identities: useDialog re-runs (and moves focus) when onClose changes.
  const closeLightbox = useCallback(() => setZoomedImage(null), [])
  const closeTemplates = useCallback(() => setTemplatesOpen(false), [])

  const runCode = useCallback(async () => {
    if (running || cannotRun) return
    const thisRunId = ++runIdRef.current
    // The previous result stays on screen, marked as the previous run, until
    // this one returns: clearing it first left the reader comparing against
    // nothing, and a failed request wiped output they had not read yet.
    setRunning(true)
    setAnnouncement('')
    setNotice(null)

    // executeCode carries the auth header and maps the failure modes; this
    // page keeps only the race guard, which is genuinely its own concern.
    const serverRunId = newRunId()
    const controller = new AbortController()
    liveRunRef.current = { serverRunId, controller }
    const ranCode = code
    const result = await executeCode(ranCode, {
      surface: 'compiler', runId: serverRunId, signal: controller.signal,
    }) // never throws
    if (liveRunRef.current?.serverRunId === serverRunId) liveRunRef.current = null
    // Only update state if this is still the latest run
    if (runIdRef.current !== thisRunId) return

    // A request aborted by Stop never reached an answer: that is a stop, not
    // a server failure, and it must not offer "Try the run again" as an error.
    const aborted = controller.signal.aborted && result.failed
    const stopKind = result.stopped || (aborted ? 'cancelled' : null)

    setOutput(result.ok ? (result.stdout || '(no output)') : result.stdout)
    setError(result.stderr)
    setImages(result.images)
    setDurationMs(result.durationMs)
    setQueuedMs(result.queuedMs || 0)
    setCountSets(result.counts || [])
    setCircuitQasm(result.circuitQasm || null)
    setStopped(stopKind)
    setStopping(false)
    setOutcome(stopKind ? 'stopped' : result.failed ? 'failed' : result.ok ? 'ok' : 'error')
    setFailedStatus(result.status ?? null)
    setRunning(false)
    if (!result.failed || aborted) {
      setHistory(recordRun({
        code: ranCode,
        title: currentTitle,
        sdk: selectedSdk,
        outcome: stopKind ? 'stopped' : result.ok ? 'ok' : 'error',
        stdout: result.stdout,
        stderr: result.stderr,
        durationMs: result.durationMs,
      }))
    }

    const secs = typeof result.durationMs === 'number' ? ` in ${(result.durationMs / 1000).toFixed(2)} seconds` : ''
    if (stopKind) {
      setAnnouncement(stopKind === 'timeout'
        ? `The run reached the ${timeoutS} second limit and was stopped. Its output so far is shown.`
        : 'Run stopped. Its output so far is shown.')
    } else if (result.failed) {
      setAnnouncement(`The run did not start. ${result.stderr}`)
    } else if (result.ok) {
      const plots = result.images.length ? ` and ${result.images.length} plot${result.images.length === 1 ? '' : 's'}` : ''
      const warned = result.stderr ? ' Python also printed warnings.' : ''
      const charts = result.counts?.length ? ` and ${result.counts.length} counts chart${result.counts.length === 1 ? '' : 's'}` : ''
      setAnnouncement(`Run finished${secs}, with output${plots}${charts}.${warned}`)
    } else {
      setAnnouncement(`Run stopped with an error${secs}. ${summarizeError(result.stderr) || ''}`.trim())
    }
    refreshAllowance()
  }, [code, running, cannotRun, refreshAllowance, currentTitle, selectedSdk, timeoutS])

  // Stop asks the server to end the run, which answers with whatever it had
  // printed. If that request does not land (a run still queued, a dropped
  // connection), the page lets go of the request itself after a moment.
  const stopRun = useCallback(async () => {
    const live = liveRunRef.current
    if (!live || stopping) return
    setStopping(true)
    const ok = await cancelRun(live.serverRunId)
    if (!ok) live.controller.abort()
    else setTimeout(() => { if (liveRunRef.current === live) live.controller.abort() }, 4000)
  }, [stopping])
  const stopRunRef = useRef(null)
  useEffect(() => { stopRunRef.current = stopRun }, [stopRun])

  // Esc stops a run from anywhere on the page.
  useEffect(() => {
    if (!running) return undefined
    function onKey(e) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (e.target.closest?.('[role="dialog"]')) return
      stopRunRef.current?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [running])

  // Ctrl+S: update the loaded snippet, or open Snippets to name a new one.
  // The save functions are declarations further down (hoisted), so the
  // effect can point the ref at them; the editor's own Ctrl+S reads it too.
  useEffect(() => {
    saveRef.current = () => {
      if (loadedSnippet) saveLoadedSnippet()
      else {
        setSnippetsOpen(true)
        requestAnimationFrame(() => document.getElementById('compiler-snippet-title')?.focus())
      }
    }
  })
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveRef.current?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Keep the ref pointed at the freshest runCode so the Ctrl+Enter keybinding
  // always runs the current editor contents, not the code captured at mount.
  useEffect(() => { runCodeRef.current = runCode }, [runCode])

  // Mark the line that raised in the editor itself, so the error is visible
  // where the fix goes and not only in the output pane.
  useEffect(() => {
    const monaco = monacoRef.current
    const model = editorRef.current?.getModel?.()
    if (!monaco || !model) return
    const raw = outcome === 'error' ? userErrorLine(error) : null
    const line = raw && raw <= model.getLineCount() ? raw : null
    monaco.editor.setModelMarkers(model, 'run', line ? [{
      startLineNumber: line,
      endLineNumber: line,
      startColumn: 1,
      endColumn: model.getLineMaxColumn(line),
      message: summarizeError(error) || 'This line raised an error.',
      severity: monaco.MarkerSeverity.Error,
    }] : [])
  }, [error, outcome])

  function clearRunState() {
    setOutput('')
    setError('')
    setImages([])
    setDurationMs(null)
    setQueuedMs(0)
    setCountSets([])
    setCircuitQasm(null)
    setStopped(null)
    setZoomedImage(null)
    setOutcome(null)
    setFailedStatus(null)
  }

  // Reset replaces the reader's program with the starter, so it is undoable:
  // the replaced buffer (undoBuffer, declared above) is kept for one step.
  function resetCode() {
    const t = defaultTemplate(selectedSdk)
    if (code !== t.code) setUndoBuffer({ code, title: currentTitle, snippet: loadedSnippet })
    setCode(t.code)
    setCurrentTitle(t.label)
    setLoadedSnippet(null)
    clearRunState()
  }

  function undoReset() {
    if (!undoBuffer) return
    setCode(undoBuffer.code)
    setCurrentTitle(undoBuffer.title)
    if (undoBuffer.sdk) setSelectedSdk(undoBuffer.sdk)
    setLoadedSnippet(undoBuffer.snippet || null)
    setUndoBuffer(null)
  }

  function selectSdk(sdk) {
    if (sdk === selectedSdk) return
    const t = defaultTemplate(sdk)
    setUndoBuffer({ code, title: currentTitle, sdk: selectedSdk, snippet: loadedSnippet })
    setSelectedSdk(sdk)
    setCode(t.code)
    setCurrentTitle(t.label)
    setLoadedSnippet(null)
    clearRunState()
  }

  function loadTemplate(template) {
    if (code !== template.code) setUndoBuffer({ code, title: currentTitle, sdk: selectedSdk, snippet: loadedSnippet })
    setCode(template.code)
    setCurrentTitle(template.label)
    setSelectedSdk(template.sdk)
    setLoadedSnippet(null)
    clearRunState()
    setTemplatesOpen(false)
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText([output, error].filter(Boolean).join('\n'))
      setCopied(true)
      setAnnouncement('Output copied.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setAnnouncement('Could not copy. Your browser blocked the clipboard.')
    }
  }

  function downloadCode() {
    downloadBlob(new Blob([code], { type: 'text/x-python' }), programFilename(currentTitle))
  }

  async function shareCode() {
    const res = await encodeProgram(code, selectedSdk)
    if (res.error) {
      setNotice({ tone: 'warn', text: res.error })
      setAnnouncement(res.error)
      return
    }
    const url = shareUrlFor(res.fragment)
    try {
      await navigator.clipboard.writeText(url)
      setNotice({ tone: 'info', text: 'Share link copied. The program travels inside the link, so it never passes through our servers.' })
      setAnnouncement('Share link copied.')
    } catch {
      setNotice({ tone: 'warn', text: 'Your browser blocked the clipboard. Copy the link from the address bar instead.' })
      window.history.replaceState(window.history.state, '', `/compiler#${res.fragment}`)
    }
  }

  // The last QuantumCircuit the program built, opened as a sandbox circuit.
  // The importer is partial by design and says what did not come across.
  function openInSandbox() {
    if (!circuitQasm) return
    try {
      const { circuit, warnings } = circuitFromQASM(circuitQasm)
      navigate(`/sandbox?c=${encodeShare(circuit)}`)
      if (warnings.length) {
        // The sandbox opens regardless; the warnings were already decided by
        // the importer and would only be lost if we stayed silent here.
        console.warn('[compiler] Open in Sandbox:', warnings.join('; '))
      }
    } catch (err) {
      setNotice({ tone: 'warn', text: `This circuit cannot open in the Sandbox: ${err?.message || 'it uses something the Sandbox cannot draw.'}` })
    }
  }

  function restoreFromHistory(entry) {
    if (code !== entry.code) setUndoBuffer({ code, title: currentTitle, sdk: selectedSdk, snippet: loadedSnippet })
    setCode(entry.code)
    setCurrentTitle(entry.title || currentTitle)
    if (entry.sdk) setSelectedSdk(entry.sdk)
    setLoadedSnippet(null)
    clearRunState()
    setOutput(entry.stdout || '')
    setError(entry.stderr || '')
    setOutcome(entry.outcome === 'stopped' ? 'stopped' : entry.outcome)
    setStopped(entry.outcome === 'stopped' ? 'cancelled' : null)
    setDurationMs(entry.durationMs ?? null)
    setHistoryOpen(false)
    setAnnouncement('Restored a previous run, its code and its output.')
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
    // Ctrl+S saves the snippet rather than the browser's "save page".
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      () => saveRef.current?.(),
    )
  }

  if (!hasCompilerAccess) return <CompilerGate />

  // Return-channel job status: makes the write → dispatch → return loop visible.
  // Each state carries a word as well as a colour and a glyph.
  const jobStatus = running ? 'executing'
    : outcome === 'stopped' ? 'stopped'
    : outcome === 'failed' ? 'failed' : outcome === 'error' ? 'error' : outcome === 'ok' ? 'returned' : 'ready'
  const statusMeta = {
    ready: { label: 'Ready', glyph: '●' },
    executing: { label: stopping ? 'Stopping' : 'Running', glyph: '◐' },
    returned: { label: 'Finished', glyph: '●' },
    error: { label: 'Error', glyph: '▲' },
    failed: { label: 'Not run', glyph: '▲' },
    stopped: { label: 'Stopped', glyph: '■' },
  }[jobStatus]
  const hasResult = Boolean(output || error || images.length > 0 || countSets.length > 0)
  const timing = durationMs != null
    ? `${(durationMs / 1000).toFixed(2)} s${queuedMs >= 100 ? `, after ${(queuedMs / 1000).toFixed(1)} s waiting for a free runner` : ''}`
    : null
  const errorSummary = outcome === 'error' ? summarizeError(error) : null

  // "Save as new": a fresh snippet named in the field.
  async function handleSaveSnippet(e) {
    e.preventDefault()
    const title = snippetTitle.trim()
    if (!title || snippetsBusy) return
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      const stored = packSnippetCode(code, selectedSdk)
      const id = await saveSnippet(title, stored)
      // Prepended rather than refetched: the list is ordered by updated_at
      // descending, so a new snippet belongs at the top either way.
      setSnippets((prev) => [{ id, title, code: stored }, ...prev])
      setSnippetTitle('')
      setLoadedSnippet({ id, title })
      setCurrentTitle(title)
      setAnnouncement(`Saved "${title}".`)
    } catch (err) {
      setSnippetError(friendlyError(err, 'Could not save that snippet. Try again in a moment.'))
    } finally {
      setSnippetsBusy(false)
    }
  }

  // Save over the snippet the editor was loaded from.
  async function saveLoadedSnippet() {
    if (!loadedSnippet || snippetsBusy) return
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      const stored = packSnippetCode(code, selectedSdk)
      await updateSnippet(loadedSnippet.id, { code: stored })
      setSnippets((prev) => [
        { id: loadedSnippet.id, title: loadedSnippet.title, code: stored },
        ...prev.filter((s) => s.id !== loadedSnippet.id),
      ])
      setAnnouncement(`Saved changes to "${loadedSnippet.title}".`)
      setNotice({ tone: 'info', text: `Saved changes to ${loadedSnippet.title}.` })
    } catch (err) {
      const message = friendlyError(err, 'Could not save that snippet. Try again in a moment.')
      setSnippetError(message)
      setNotice({ tone: 'warn', text: message })
    } finally {
      setSnippetsBusy(false)
    }
  }

  async function handleRenameSnippet(e) {
    e.preventDefault()
    const title = renaming?.title.trim()
    if (!renaming || !title || snippetsBusy) return
    setSnippetsBusy(true)
    setSnippetError('')
    try {
      await updateSnippet(renaming.id, { title })
      setSnippets((prev) => prev.map((s) => (s.id === renaming.id ? { ...s, title } : s)))
      if (loadedSnippet?.id === renaming.id) {
        setLoadedSnippet({ id: renaming.id, title })
        setCurrentTitle(title)
      }
      setAnnouncement(`Renamed to "${title}".`)
      setRenaming(null)
    } catch (err) {
      setSnippetError(friendlyError(err, 'Could not rename that snippet. Try again in a moment.'))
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
      if (loadedSnippet?.id === id) setLoadedSnippet(null)
    } catch (err) {
      setSnippetError(friendlyError(err, 'Could not delete that snippet. Try again in a moment.'))
    } finally {
      setConfirmDelete(null)
      setSnippetsBusy(false)
    }
  }

  function loadSnippet(snippet) {
    const { code: body, sdk } = unpackSnippetCode(snippet.code)
    if (code !== body) setUndoBuffer({ code, title: currentTitle, sdk: selectedSdk, snippet: loadedSnippet })
    setCode(body)
    setCurrentTitle(snippet.title)
    if (sdk) setSelectedSdk(sdk)
    setLoadedSnippet({ id: snippet.id, title: snippet.title })
    // The output on screen belonged to the program that was just replaced.
    clearRunState()
    setSnippetsOpen(false)
  }

  function toggleSnippets() {
    // Drop a half-armed delete when the menu closes, so reopening it later
    // does not leave a row one stray click from disappearing.
    setConfirmDelete(null)
    setRenaming(null)
    setSnippetsOpen((open) => !open)
  }



  return (
    <div className="compiler-page">
      <h1 className="sr-only">Compiler</h1>
      {/* One polite region for every outcome the reader cannot see happen:
          a run settling, a copy, a save. */}
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>

      {/* Toolbar */}
      <div className="compiler-toolbar">
        <div className="compiler-toolbar-left">
          <div className="compiler-sdk-tabs" role="group" aria-label="Quantum SDK">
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

          {running ? (
            <button
              type="button"
              className="btn-secondary btn-sm compiler-run-btn compiler-stop-btn"
              onClick={stopRun}
              disabled={stopping}
              aria-keyshortcuts="Escape"
              title="Stop this run (Esc). Whatever it printed so far is kept."
            >
              {stopping
                ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Stopping</>
                : <><Square size={14} aria-hidden="true" /> Stop</>}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary btn-sm compiler-run-btn"
              onClick={runCode}
              disabled={cannotRun}
              aria-describedby={cannotRun ? 'compiler-allowance' : undefined}
              title={cannotRun ? allowance.text : undefined}
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              <Play size={16} aria-hidden="true" /> Run
            </button>
          )}

          <button type="button" className="btn-secondary btn-sm compiler-tool-btn" onClick={resetCode} title="Replace the editor with the starter program">
            <RotateCcw size={14} aria-hidden="true" /> <span className="compiler-btn-text">Reset</span>
          </button>

          {/* Template gallery */}
          <button
            type="button"
            className="btn-secondary btn-sm compiler-tool-btn"
            onClick={() => setTemplatesOpen(true)}
            aria-haspopup="dialog"
            title="Browse starter programs"
          >
            <BookOpen size={14} aria-hidden="true" /> <span className="compiler-btn-text">Examples</span>
          </button>

          {/* Download the current program */}
          <button
            type="button"
            className="btn-secondary btn-sm compiler-tool-btn"
            onClick={downloadCode}
            title="Download the current program as a .py file"
          >
            <Download size={14} aria-hidden="true" /> <span className="compiler-btn-text">Download</span>
          </button>

          <button
            type="button"
            className="btn-secondary btn-sm compiler-tool-btn"
            onClick={shareCode}
            title="Copy a link that opens this program in the Compiler"
          >
            <Link2 size={14} aria-hidden="true" /> <span className="compiler-btn-text">Share</span>
          </button>

          {/* Saved snippets: a disclosure holding a form and a list, not a
              menu, so it carries no menu roles. */}
          <div className="compiler-template-wrap" ref={snippetsRef}>
            <button
              type="button"
              className="btn-secondary btn-sm compiler-tool-btn"
              onClick={toggleSnippets}
              aria-expanded={snippetsOpen}
              aria-controls="compiler-snippets"
            >
              <Save size={14} aria-hidden="true" /> <span className="compiler-btn-text">Snippets</span> <ChevronDown size={14} aria-hidden="true" />
            </button>
            {snippetsOpen && (
              <div id="compiler-snippets" className="compiler-template-dropdown compiler-snippet-dropdown">
                {loadedSnippet && (
                  <div className="compiler-snippet-current">
                    <span>Editing <strong>{loadedSnippet.title}</strong></span>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={saveLoadedSnippet}
                      disabled={snippetsBusy}
                      aria-keyshortcuts="Control+S Meta+S"
                    >
                      Save changes
                    </button>
                  </div>
                )}
                <form className="compiler-snippet-save" onSubmit={handleSaveSnippet}>
                  <label className="sr-only" htmlFor="compiler-snippet-title">Snippet title</label>
                  <input
                    id="compiler-snippet-title"
                    className="compiler-snippet-input"
                    value={snippetTitle}
                    onChange={(e) => setSnippetTitle(e.target.value)}
                    placeholder={loadedSnippet ? 'Or save as a new snippet' : 'Save current code as'}
                    maxLength={120}
                    aria-describedby={snippetError ? 'compiler-snippet-error' : undefined}
                  />
                  <button
                    type="submit"
                    className="btn-primary btn-sm"
                    disabled={!snippetTitle.trim() || snippetsBusy}
                  >
                    {loadedSnippet ? 'Save new' : 'Save'}
                  </button>
                </form>

                {snippetError && (
                  <p id="compiler-snippet-error" className="compiler-snippet-error" role="alert">{snippetError}</p>
                )}

                {snippetsBusy && snippets.length === 0 && (
                  <p className="compiler-snippet-empty" role="status"><QubitLoader size="sm" /> Loading your snippets.</p>
                )}

                {!snippetsBusy && snippets.length === 0 && !snippetError && (
                  <p className="compiler-snippet-empty">No saved snippets yet. Name the program above and press Save.</p>
                )}

                {snippets.length > 0 && (
                  <ul className="compiler-snippet-list" aria-label="Saved snippets">
                    {snippets.map((snippet) => (
                      <li key={snippet.id} className={`compiler-snippet-row${loadedSnippet?.id === snippet.id ? ' is-current' : ''}`}>
                        {renaming?.id === snippet.id ? (
                          <form className="compiler-snippet-rename" onSubmit={handleRenameSnippet}>
                            <label className="sr-only" htmlFor={`rename-${snippet.id}`}>New title for {snippet.title}</label>
                            <input
                              id={`rename-${snippet.id}`}
                              className="compiler-snippet-input"
                              value={renaming.title}
                              onChange={(e) => setRenaming({ id: snippet.id, title: e.target.value })}
                              onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null) } }}
                              maxLength={120}
                              autoFocus
                            />
                            <button type="submit" className="btn-primary btn-sm" disabled={!renaming.title.trim() || snippetsBusy}>Rename</button>
                          </form>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="compiler-template-item compiler-snippet-load"
                              onClick={() => loadSnippet(snippet)}
                              title={snippet.title}
                            >
                              {snippet.title}
                            </button>
                            <button
                              type="button"
                              className="compiler-snippet-delete"
                              onClick={() => { setConfirmDelete(null); setRenaming({ id: snippet.id, title: snippet.title }) }}
                              disabled={snippetsBusy}
                              aria-label={`Rename ${snippet.title}`}
                              title="Rename"
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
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
                          {confirmDelete === snippet.id
                            ? <><Check size={14} aria-hidden="true" /><span className="compiler-snippet-confirm">Delete?</span></>
                            : <Trash2 size={14} aria-hidden="true" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="compiler-template-wrap" ref={historyRef}>
            <button
              type="button"
              className="btn-secondary btn-sm compiler-tool-btn"
              onClick={() => setHistoryOpen((o) => !o)}
              aria-expanded={historyOpen}
              aria-controls="compiler-history"
              title="Your last runs in this tab"
            >
              <History size={14} aria-hidden="true" /> <span className="compiler-btn-text">History</span> <ChevronDown size={14} aria-hidden="true" />
            </button>
            {historyOpen && (
              <div id="compiler-history" className="compiler-template-dropdown compiler-snippet-dropdown">
                {history.length === 0 ? (
                  <p className="compiler-snippet-empty">No runs in this tab yet. Each run is kept here until the tab closes.</p>
                ) : (
                  <>
                    <ul className="compiler-snippet-list" aria-label="Recent runs">
                      {history.map((h) => (
                        <li key={h.id} className="compiler-snippet-row">
                          <button
                            type="button"
                            className="compiler-template-item compiler-snippet-load compiler-history-item"
                            onClick={() => restoreFromHistory(h)}
                            title="Restore this code and its output"
                          >
                            <span className={`compiler-history-dot is-${h.outcome}`} aria-hidden="true" />
                            <span className="compiler-history-title">{h.title || 'Untitled'}</span>
                            <span className="compiler-history-meta">
                              {new Date(h.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {' · '}
                              {h.outcome === 'ok' ? 'finished' : h.outcome === 'stopped' ? 'stopped' : 'error'}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="btn-quiet btn-sm compiler-history-clear"
                      onClick={() => { clearHistory(); setHistory([]) }}
                    >
                      Clear history
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <RuntimeInfo limits={limits} />
        </div>

        <div className="compiler-toolbar-right">
          {allowance && (
            <span id="compiler-allowance" className={`compiler-allowance is-${allowance.tone}`}>
              {allowance.text}
              {allowance.freeLeft === 0 && <> <Link to="/pricing">Pricing</Link></>}
            </span>
          )}
          <span className="compiler-hint">
            <kbd>{MOD_KEY}</kbd> + <kbd>Enter</kbd> runs, <kbd>{MOD_KEY}</kbd> + <kbd>S</kbd> saves
          </span>
        </div>
      </div>

      {undoBuffer && (
        <div className="compiler-undo" role="status">
          <span>The editor now holds {currentTitle}. Your previous program is kept for one step.</span>
          <button type="button" className="btn-quiet btn-sm" onClick={undoReset}>Bring it back</button>
          <button type="button" className="btn-quiet btn-sm" onClick={() => setUndoBuffer(null)}>Dismiss</button>
        </div>
      )}

      {notice && (
        <div className={`compiler-undo compiler-notice is-${notice.tone}`} role="status">
          <span>{notice.text}</span>
          <button type="button" className="btn-quiet btn-sm" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      {/* Split view */}
      <div className="compiler-split">
        {/* Editor (left) */}
        <div className="compiler-editor-pane">
          <div className="compiler-pane-header">
            <span className="compiler-pane-label" title={currentTitle}>
              Source · {currentTitle}{loadedSnippet ? ' (saved snippet)' : ''}
            </span>
            <span className="compiler-backend-chip">{selectedSdkLabel}</span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="python"
            value={code}
            onChange={(val) => setCode(val || '')}
            onMount={handleEditorMount}
            beforeMount={monacoBeforeMount}
            theme={monacoTheme}
            loading={<LoadingState className="compiler-editor-loading" label="Loading the editor." />}
            options={{
              ariaLabel: `Program source, Python. ${MOD_KEY}+Enter runs it. Press ${MOD_KEY}+M, then Tab, to move focus out of the editor.`,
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

        {/* Output (right): the return channel */}
        <section className="compiler-output-pane" aria-label="Run output" aria-busy={running}>
          <div className={`compiler-pane-header compiler-return-header is-${jobStatus}`}>
            <span className="compiler-status">
              <span className="compiler-status-led" aria-hidden="true">{statusMeta.glyph}</span>
              <span className="compiler-status-label">{statusMeta.label}</span>
              <span className="compiler-status-sep" aria-hidden="true">·</span>
              <span className="compiler-status-backend">
                {jobStatus === 'executing' ? `${selectedSdkLabel}, up to ${timeoutS} s`
                  : jobStatus === 'returned' && timing ? timing
                  : jobStatus === 'error' ? 'Python raised an error'
                  : jobStatus === 'failed' ? 'the server did not run it'
                  : jobStatus === 'stopped' ? (stopped === 'timeout' ? `at the ${timeoutS} s limit` : 'by you')
                  : selectedSdkLabel}
              </span>
            </span>
            <div className="compiler-output-actions">
              {circuitQasm && !running && (
                <button
                  type="button"
                  className="btn-quiet btn-sm"
                  onClick={openInSandbox}
                  title="Open the last circuit this program built in the Circuit Sandbox"
                >
                  <ExternalLink size={14} aria-hidden="true" /> Open in Sandbox
                </button>
              )}
              {output && (
                <button
                  type="button"
                  className="btn-quiet btn-sm"
                  onClick={() => setWrapOutput((w) => !w)}
                  aria-pressed={wrapOutput}
                  title={wrapOutput ? 'Show long lines unwrapped' : 'Wrap long lines'}
                >
                  <WrapText size={14} aria-hidden="true" /> Wrap
                </button>
              )}
              {hasResult && !running && (
                <button type="button" className="btn-quiet btn-sm" onClick={copyOutput}>
                  {copied ? <><Check size={14} aria-hidden="true" /> Copied</> : <><Copy size={14} aria-hidden="true" /> Copy output</>}
                </button>
              )}
              {!running && code.trim() && (
                <AddToNotebookButton
                  className="btn-quiet btn-sm"
                  label="Notebook"
                  what={hasResult && outcome !== 'failed' ? 'this program and its output' : 'this program'}
                  defaultTitle={currentTitle}
                  getBlocks={async () => (await import('../lib/notebook/appendToNote.js')).compilerBlocks({
                    code,
                    sdk: selectedSdk,
                    title: currentTitle,
                    result: hasResult && (outcome === 'ok' || outcome === 'error')
                      ? { ok: outcome === 'ok', stdout: output, stderr: error, images, counts: countSets, durationMs }
                      : null,
                  })}
                />
              )}
              {hasResult && !running && (
                <button type="button" className="btn-quiet btn-sm" onClick={clearRunState} title="Clear the output">
                  <Eraser size={14} aria-hidden="true" /> Clear
                </button>
              )}
            </div>
            {running && <span className="compiler-scanline" aria-hidden="true" />}
          </div>
          <div className="compiler-output-body">
            {!hasResult && !running && (
              <div className="compiler-placeholder">
                <span className="compiler-placeholder-prompt" aria-hidden="true">$</span>
                <p>No output yet. Press Run to send your program to the {selectedSdkLabel} runtime. Printed results, measurement counts and plots come back here.</p>
              </div>
            )}
            {running && (
              <div className="compiler-running">
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                <span>
                  Running on {selectedSdkLabel}. Press Stop or Esc to end it; it stops by itself after {timeoutS} seconds.
                  {hasResult && ' The result below is from your previous run.'}
                </span>
              </div>
            )}

            <div className={`compiler-results${running ? ' is-stale' : ''}`}>
              {outcome === 'failed' && error && (
                <div className="compiler-failed" role="alert">
                  <p>{error}</p>
                  {failedStatus === 402 && <Link to="/pricing" className="btn-secondary btn-sm">See credits and Pro</Link>}
                  {failedStatus !== 402 && failedStatus !== 401 && (
                    <button type="button" className="btn-secondary btn-sm" onClick={runCode}>
                      Try the run again
                    </button>
                  )}
                </div>
              )}

              {outcome === 'stopped' && (
                <div className="compiler-stopped" role="status">
                  <p>
                    {stopped === 'timeout'
                      ? `The run reached the ${timeoutS} second limit and was stopped.`
                      : 'You stopped this run.'}
                    {' '}{output ? 'The output below is what it printed before then.' : 'It had not printed anything yet.'}
                  </p>
                </div>
              )}

              {output && (
                <section className="compiler-result-block">
                  <h2 className="compiler-result-label">{outcome === 'stopped' ? 'Output so far' : 'Output'}</h2>
                  <pre
                    className={`compiler-stdout${wrapOutput ? '' : ' is-nowrap'}`}
                    tabIndex={0}
                    aria-label="Program output"
                  >{output}</pre>
                </section>
              )}

              {countSets.length > 0 && (
                <section className="compiler-result-block">
                  <h2 className="compiler-result-label">
                    {countSets.length === 1 ? 'Counts' : `Counts (${countSets.length})`}
                  </h2>
                  <CountsChart sets={countSets} />
                </section>
              )}

              {images.length > 0 && (
                <section className="compiler-result-block">
                  <h2 className="compiler-result-label">
                    {images.length === 1 ? 'Plot' : `Plots (${images.length})`}
                  </h2>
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
                          className="btn-secondary btn-sm compiler-plot-download"
                          onClick={() => downloadPng(b64, `${programFilename(currentTitle).replace(/\.py$/, '')}-plot-${i + 1}.png`)}
                          aria-label={`Download plot ${i + 1} as PNG`}
                        >
                          <Download size={14} aria-hidden="true" /> PNG
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {error && outcome !== 'failed' && outcome !== 'stopped' && (
                <section className="compiler-result-block">
                  <h2 className="compiler-result-label compiler-result-label-error">
                    {outcome === 'ok' ? 'Warnings' : 'Error'}
                  </h2>
                  {errorSummary && (
                    <div className="compiler-error-banner">
                      {userErrorLine(error) && (
                        <button
                          type="button"
                          className="compiler-error-line"
                          onClick={() => jumpToLine(userErrorLine(error))}
                        >
                          Line {userErrorLine(error)}
                        </button>
                      )}
                      <span>{errorSummary}</span>
                    </div>
                  )}
                  <ClickableStderr text={error} onJump={jumpToLine} />
                </section>
              )}
            </div>
          </div>
        </section>
      </div>

      <TemplatesModal
        open={templatesOpen}
        currentSdk={selectedSdk}
        onSelect={loadTemplate}
        onClose={closeTemplates}
      />

      {zoomedImage && <PlotLightbox src={zoomedImage} onClose={closeLightbox} />}
    </div>
  )
}
