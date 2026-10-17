import { useEffect, useRef, useState } from 'react'
import { Info } from 'lucide-react'

/**
 * Small reveal that names the runtime a program is dispatched to and the
 * limits that apply, so a reader who hits one is not left guessing.
 *
 * The numbers here mirror execute.py: 30 s per run, 50 KB of captured
 * stdout, 100 KB of code, and the safety list in check_safety. The
 * package list mirrors backend/requirements.txt; keep it in step.
 */
const PACKAGES = [
  'qiskit',
  'qiskit-aer',
  'cirq',
  'pennylane',
  'numpy',
  'scipy',
  'matplotlib',
  'sympy',
]

export default function RuntimeInfo() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('button')?.focus()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="compiler-info-wrap" ref={ref}>
      <button
        type="button"
        className="compiler-info-btn"
        onClick={() => setOpen((v) => !v)}
        aria-controls="compiler-runtime-info"
        aria-expanded={open}
        aria-label="Runtime information"
        title="Runtime information"
      >
        <Info size={16} aria-hidden="true" />
      </button>

      {/* A disclosure, not a dialog: it holds reading, nothing to decide, and
          it does not take focus or trap it. */}
      {open && (
        <div id="compiler-runtime-info" className="compiler-info-panel" role="region" aria-label="Runtime information">
          <h3 className="compiler-info-title">Runtime</h3>
          <p className="compiler-info-line">
            Programs run on our servers, in an isolated Python process, one at a time per account.
          </p>

          <div className="compiler-info-row">
            <span className="compiler-info-label">Timeout</span>
            <span className="compiler-info-value">30 seconds per run</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Output</span>
            <span className="compiler-info-value">50 KB, truncated past that</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Source</span>
            <span className="compiler-info-value">100 KB per program</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Rate</span>
            <span className="compiler-info-value">30 runs per minute per account</span>
          </div>

          <h4 className="compiler-info-subtitle">Packages available</h4>
          <div className="compiler-info-pkgs">
            {PACKAGES.map((p) => (
              <span key={p} className="compiler-info-pkg">{p}</span>
            ))}
          </div>

          <h4 className="compiler-info-subtitle">What is not allowed</h4>
          <ul className="compiler-info-list">
            <li>Filesystem writes outside the run directory</li>
            <li>Network I/O and subprocesses</li>
            <li>Shell commands (os.system, subprocess)</li>
          </ul>
        </div>
      )}
    </div>
  )
}
