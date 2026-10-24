import { useEffect, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { fetchExecuteLimits, EXECUTE_LIMITS_FALLBACK } from '../../lib/executeCode.js'

/**
 * Small reveal that names the runtime a program is dispatched to and the
 * limits that apply, so a reader who hits one is not left guessing.
 *
 * The numbers come from GET /api/execute/limits, which builds them from the
 * constants the server enforces. This panel used to carry its own copy, and
 * that copy said "one at a time" against a concurrency of two, promised a
 * filesystem nobody could open, and left half the importable packages out.
 * EXECUTE_LIMITS_FALLBACK is shown until the request lands or when it fails.
 */

// Standard-library roots are listed separately from the quantum and science
// packages a reader is actually looking for.
const STDLIB = new Set([
  'math', 'cmath', 'random', 'statistics', 'fractions', 'decimal', 'numbers',
  'itertools', 'functools', 'collections', 'typing', 'dataclasses', 'enum',
  'abc', 'operator', 'array', 'bisect', 'heapq', 'json', 're', 'string',
  'textwrap', 'pprint', 'copy', 'warnings', 'datetime', 'time',
])

const kb = (bytes) => `${Math.round(bytes / 1000)} KB`

export default function RuntimeInfo({ limits: given }) {
  const [open, setOpen] = useState(false)
  const [fetched, setFetched] = useState(null)
  const ref = useRef(null)
  const limits = given || fetched || EXECUTE_LIMITS_FALLBACK

  // Fetched on first open unless the page already holds the limits.
  useEffect(() => {
    if (!open || given || fetched) return
    let cancelled = false
    fetchExecuteLimits().then((l) => { if (!cancelled && l) setFetched(l) })
    return () => { cancelled = true }
  }, [open, given, fetched])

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

  const packages = limits.allowed_imports.filter((p) => !STDLIB.has(p))
  const stdlib = limits.allowed_imports.filter((p) => STDLIB.has(p))
  const blocked = limits.blocked_builtins.filter((n) => !['copyright', 'credits', 'license'].includes(n))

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
            Programs run on our servers in an isolated Python process. Each run starts with a fresh
            namespace, so nothing carries over from the run before.
          </p>

          <div className="compiler-info-row">
            <span className="compiler-info-label">Timeout</span>
            <span className="compiler-info-value">{limits.timeout_seconds} seconds per run, or press Stop</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">At once</span>
            <span className="compiler-info-value">{limits.max_concurrent} runs per account</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Rate</span>
            <span className="compiler-info-value">
              {limits.rate_limit} runs per {limits.rate_window_seconds === 60 ? 'minute' : `${limits.rate_window_seconds} s`}
            </span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Output</span>
            <span className="compiler-info-value">{kb(limits.max_output_bytes)}, past that the start and end are kept</span>
          </div>
          <div className="compiler-info-row">
            <span className="compiler-info-label">Source</span>
            <span className="compiler-info-value">{kb(limits.max_code_bytes)} per program</span>
          </div>

          <h4 className="compiler-info-subtitle">Helpers</h4>
          <p className="compiler-info-line">
            <code>show_counts(counts, title=None)</code> draws a histogram of measurement counts.
            A bare expression on the last line, such as <code>qc.draw()</code>, is printed.
          </p>

          {packages.length > 0 && (
            <>
              <h4 className="compiler-info-subtitle">Packages you can import</h4>
              <div className="compiler-info-pkgs">
                {packages.map((p) => <span key={p} className="compiler-info-pkg">{p}</span>)}
              </div>
            </>
          )}
          {stdlib.length > 0 && (
            <>
              <h4 className="compiler-info-subtitle">Standard library</h4>
              <div className="compiler-info-pkgs">
                {stdlib.map((p) => <span key={p} className="compiler-info-pkg">{p}</span>)}
              </div>
            </>
          )}

          <h4 className="compiler-info-subtitle">What is not available</h4>
          <ul className="compiler-info-list">
            <li>Any import not listed above, including os, sys, subprocess and socket</li>
            <li>Files and the network: there is no open() and no way to reach another host</li>
            {blocked.length > 0 && (
              <li>These built-ins: {blocked.map((n, i) => (
                <span key={n}>{i > 0 && ', '}<code>{n}</code></span>
              ))}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
