import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, ClipboardPaste, AlertTriangle, Info } from 'lucide-react'
import { circuitFromQASM, looksLikeQASM } from '../../lib/quantum/qasmImport.js'
import { useDialog } from '../../lib/useDialog.js'

const EXAMPLE = `OPENQASM 2.0;
include "qelib1.inc";
qreg q[3];
creg c[3];
h q[0];
cx q[0], q[1];
cx q[1], q[2];
measure q -> c;`

// A paste-first import dialog for OpenQASM 2. The file-picker in ProjectMenu
// covers .qasm files on disk; this covers the far commoner case of pasting
// from a paper, a chat thread, or the Compiler's output. Parsing runs on
// every change so the reader sees "3 qubits · 4 gates" (or the first warning)
// before they press Load, which is the point of a paste flow over a file one.
export default function QasmImportDialog({ open, onClose, onLoad }) {
  const [text, setText] = useState('')
  const [pasted, setPasted] = useState(false)
  const textareaRef = useRef(null)

  // Reset when the dialog reopens; a stale paste from last week would be
  // more surprising than an empty box.
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setText('')
      setPasted(false)
      // Focus after the modal has painted, otherwise the browser can steal
      // focus back to whatever opened the dialog.
      const id = requestAnimationFrame(() => textareaRef.current?.focus())
      return () => cancelAnimationFrame(id)
    }
    return undefined
  }, [open])

  // Live preview: parse on every change, but only *show* results for input
  // that plausibly is QASM — an empty box or the first three characters of a
  // paste should not scream at the reader.
  const preview = useMemo(() => {
    const trimmed = text.trim()
    if (!trimmed) return null
    const looksLike = looksLikeQASM(trimmed)
    try {
      const { circuit, warnings } = circuitFromQASM(trimmed)
      return { ok: true, circuit, warnings, looksLike }
    } catch (err) {
      return { ok: false, error: err.message, looksLike }
    }
  }, [text])

  const handlePaste = useCallback(async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip) {
        setText(clip)
        setPasted(true)
      }
    } catch {
      // Some browsers refuse clipboard read without a user gesture, and Safari
      // returns "" for cross-origin text; either way the textarea itself is
      // the honest fallback, so we do not surface an error.
    }
  }, [])

  const handleLoad = useCallback(() => {
    if (!preview?.ok || !preview.circuit.gates.length) return
    onLoad(preview.circuit, preview.warnings)
  }, [preview, onLoad])

  // Ctrl/Cmd + Enter loads. Escape, the focus trap and focus return are
  // useDialog's, through a stable close so a parent re-render does not
  // re-run it and pull focus back to the textarea.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); handleLoad() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, handleLoad])

  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  const stableClose = useCallback(() => onCloseRef.current?.(), [])
  useDialog(panelRef, { open, onClose: stableClose })

  if (!open) return null

  const canLoad = preview?.ok && preview.circuit.gates.length > 0

  // Portalled: .sandbox-page is a size container, so a fixed backdrop
  // rendered inside it was placed against the page, not the viewport.
  return createPortal(
    <div className="cs-modal-backdrop" onMouseDown={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        className="cs-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qasm-import-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="cs-modal-head">
          <div>
            <h2 id="qasm-import-title" className="cs-modal-title">Paste OpenQASM 2</h2>
            <p className="cs-modal-sub">
              Import from a paper, a chat thread or the Compiler. The sandbox reads the gate
              set it can draw and reports anything it cannot, rather than dropping it silently.
            </p>
          </div>
          <button
            type="button"
            className="cs-btn is-icon"
            onClick={onClose}
            aria-label="Close"
            title="Close (Esc)"
          >
            <X size={14} />
          </button>
        </header>

        <div className="cs-modal-body">
          <div className="cs-modal-toolbar">
            <button
              type="button"
              className="cs-btn"
              onClick={handlePaste}
              title="Read from clipboard"
            >
              <ClipboardPaste size={13} /> Paste from clipboard
            </button>
            {!text && (
              <button
                type="button"
                className="cs-linkbtn"
                onClick={() => setText(EXAMPLE)}
              >
                Load a Bell-state example
              </button>
            )}
            {pasted && <span className="cs-modal-hint">Pasted from clipboard.</span>}
          </div>

          <textarea
            ref={textareaRef}
            className="cs-modal-textarea"
            value={text}
            onChange={(e) => { setText(e.target.value); setPasted(false) }}
            placeholder={`Paste OpenQASM 2 here.\n\n${EXAMPLE}`}
            spellCheck={false}
            rows={14}
            aria-label="OpenQASM 2 source"
          />

          {preview && (
            <div className="cs-modal-preview">
              {preview.ok ? (
                preview.circuit.gates.length > 0 ? (
                  <div className="cs-note is-ok">
                    <Info size={14} />
                    <span>
                      Ready to load: <strong>{preview.circuit.numQubits}</strong> qubit
                      {preview.circuit.numQubits === 1 ? '' : 's'},{' '}
                      <strong>{preview.circuit.gates.length}</strong> gate
                      {preview.circuit.gates.length === 1 ? '' : 's'}.
                    </span>
                  </div>
                ) : (
                  <div className="cs-note is-warning">
                    <AlertTriangle size={14} />
                    <span>Parsed, but nothing in it could be drawn as a sandbox gate.</span>
                  </div>
                )
              ) : (
                <div className="cs-note is-error">
                  <AlertTriangle size={14} />
                  <span>{preview.error}</span>
                </div>
              )}

              {preview.ok && preview.warnings?.length > 0 && (
                <details className="cs-modal-warnings" open>
                  <summary>
                    <AlertTriangle size={12} /> {preview.warnings.length} line
                    {preview.warnings.length === 1 ? '' : 's'} not imported
                  </summary>
                  <ul>
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>

        <footer className="cs-modal-foot">
          <span className="cs-modal-hint">
            Ctrl+Enter loads · Esc closes
          </span>
          <div className="cs-modal-actions">
            <button type="button" className="cs-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="cs-btn is-primary"
              onClick={handleLoad}
              disabled={!canLoad}
              title={canLoad ? 'Load this circuit into the sandbox' : 'Paste a valid OpenQASM 2 circuit first'}
            >
              Load circuit
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
