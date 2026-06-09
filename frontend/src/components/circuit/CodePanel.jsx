import { useState } from 'react'
import { Copy, Check, Send } from 'lucide-react'
import { CODEGEN } from '../../lib/quantum/codegen.js'

const TABS = [
  { id: 'qiskit', label: 'Qiskit' },
  { id: 'cirq', label: 'Cirq' },
  { id: 'pennylane', label: 'PennyLane' },
  { id: 'qasm', label: 'OpenQASM' },
]

const TOKEN_RE =
  /(#[^\n]*)|("[^"]*"|'[^']*')|\b(from|import|def|return|as|for|in|range)\b|\b(qc|circuit|qml|cirq|dev|state|QuantumCircuit|Statevector|Simulator|LineQubit)\b|\b(\d+\.?\d*)\b/g

function highlight(code) {
  const s = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return s.replace(TOKEN_RE, (m, comment, str, kw, name, num) => {
    if (comment)
      return `<span style="color:#78716c;font-style:italic">${comment}</span>`

    if (str)
      return `<span style="color:#fdba74">${str}</span>`

    if (kw)
      return `<span style="color:#f43f5e;font-weight:bold">${kw}</span>`

    if (name)
      return `<span style="color:#38bdf8;font-weight:bold">${name}</span>`

    if (num)
      return `<span style="color:#34d399">${num}</span>`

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
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 bg-surface-soft p-2 rounded-xl border border-border w-fit">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`text-sm font-bold px-4 py-2 rounded-lg transition-all ${tab === t.id
                ? 'bg-accent text-text-inverse shadow-sm'
                : 'text-text-secondary hover:bg-surface-muted'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onExport && tab !== 'qasm' && (
            <button
              onClick={() => onExport(code, tab)}
              className="flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl bg-surface-muted text-text-primary border border-border hover:bg-surface-soft transition-all"
            >
              <Send size={13} />
              Open in IDE
            </button>
          )}

          <button
            onClick={copy}
            className="flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl bg-surface-muted text-text-primary border border-border hover:bg-surface-soft transition-all"
          >
            {copied ? (
              <>
                <Check size={13} className="text-success" />
                Copied
              </>
            ) : (
              <>
                <Copy size={13} />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Editor */}
      <div className="rounded-md border border-border bg-[#0C0A09] overflow-hidden shadow-inner">
        <pre
          className="
            font-mono
            text-sm
            text-[#FFF8E7]
            overflow-auto
            whitespace-pre
            leading-8
            max-h-[420px]
            min-h-[260px]
            px-20
            py-6
            pb-12
            m-0
          "
          dangerouslySetInnerHTML={{ __html: highlight(code) }}
        />
      </div>
    </div>
  )
}