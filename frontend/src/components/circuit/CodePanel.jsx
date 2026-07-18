import { useState } from 'react'
import { Copy, Check, Send } from 'lucide-react'
import { CODEGEN } from '../../lib/quantum/codegen.js'
import { SECTION } from './sectionStyle.js'
import { Button, Tabs } from '../ui'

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
    if (comment)
      return `<span style="color:#78716c;font-style:italic">${comment}</span>`

    if (str)
      return `<span style="color:#F9A8D4">${str}</span>`

    if (kw)
      return `<span style="color:#f43f5e;font-weight:bold">${kw}</span>`

    if (name)
      return `<span style="color:#22D3EE;font-weight:bold">${name}</span>`

    if (num)
      return `<span style="color:#2DD4BF">${num}</span>`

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
    <div className="flex flex-col gap-3">
      {/* Header: language tabs + actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={TABS} value={tab} onChange={setTab} accent={SECTION.export} />

        <div className="flex items-center gap-2">
          {onExport && tab !== 'qasm' && (
            <Button size="sm" leftIcon={Send} onClick={() => onExport(code, tab)}>
              Open in IDE
            </Button>
          )}

          <Button size="sm" leftIcon={copied ? Check : Copy} onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      </div>

      {/* Code block (stays dark in both themes for syntax legibility) */}
      <div className="rounded-xl border border-border overflow-hidden" style={{ background: 'var(--surface-code)' }}>
        <pre
          className="font-mono text-[13px] overflow-auto whitespace-pre leading-relaxed max-h-[420px] min-h-[220px] px-5 py-4 m-0"
          style={{ color: 'var(--surface-code-text)' }}
          dangerouslySetInnerHTML={{ __html: highlight(code) }}
        />
      </div>
    </div>
  )
}