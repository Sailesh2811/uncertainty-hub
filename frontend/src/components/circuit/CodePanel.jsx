import { useState } from 'react'
import { Copy, Check, Send } from 'lucide-react'
import { CODEGEN } from '../../lib/quantum/codegen.js'

const TABS = [
  { key: 'qiskit', label: 'Qiskit' },
  { key: 'cirq', label: 'Cirq' },
  { key: 'pennylane', label: 'PennyLane' },
  { key: 'qasm', label: 'OpenQASM' },
]

const TOKEN_RE =
  /(#[^\n]*)|("[^"]*"|'[^']*')|\b(from|import|def|return|as|for|in|range)\b|\b(qc|circuit|qml|cirq|dev|state|QuantumCircuit|Statevector|Simulator|LineQubit)\b|\b(\d+\.?\d*)\b/g

function highlight(code) {
  const s = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return s.replace(TOKEN_RE, (m, comment, str, kw, name, num) => {
    // The app's syntax palette, so the export reads in both themes (these
    // were fixed light-on-dark hex, unreadable on the light code surface).
    if (comment)
      return `<span style="color:var(--syn-comment);font-style:italic">${comment}</span>`

    if (str)
      return `<span style="color:var(--syn-string)">${str}</span>`

    if (kw)
      return `<span style="color:var(--syn-keyword);font-weight:600">${kw}</span>`

    if (name)
      return `<span style="color:var(--syn-function);font-weight:600">${name}</span>`

    if (num)
      return `<span style="color:var(--syn-number)">${num}</span>`

    return m
  })
}

export default function CodePanel({ circuit, onExport }) {
  const [tab, setTab] = useState('qiskit')
  const [copied, setCopied] = useState(false)

  const code = CODEGEN[tab](circuit)

  function copy() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      <div className="cs-toolbar">
        <div className="cs-tabs">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`cs-tab${t.key === tab ? ' is-active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <span className="cs-toolbar-spacer" />

        {/* Stays visible but disabled on OpenQASM rather than disappearing —
            a control that vanishes when you switch tabs reads as a bug. */}
        {onExport && (
          <button
            className="cs-btn"
            onClick={() => onExport(code, tab)}
            disabled={tab === 'qasm'}
            title={tab === 'qasm'
              ? 'The in-app compiler runs Python, copy the QASM instead'
              : `Send this ${TABS.find(t => t.key === tab).label} program to the compiler`}
          >
            <Send size={12} /> Open in IDE
          </button>
        )}

        <button className="cs-btn" onClick={copy}>
          {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* Code stays on the deep-space floor for syntax legibility. */}
      <div className="cs-code">
        <pre dangerouslySetInnerHTML={{ __html: highlight(code) }} />
      </div>
    </>
  )
}
