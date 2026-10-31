import { useState } from 'react'
import { SOURCES, averageLength, entropy, isPrefixFree, kraftSum } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - three codes for the four symbols A, B, C, D, drawn as a binary tree.
 *
 * Left branch 0, right branch 1, depth 3. Each codeword is the path to its
 * node, and a filled node is a codeword. A code is prefix free when no
 * codeword node sits on the path to another. The readouts are the Kraft sum
 * Σ 2^(−l) and the average length for the dyadic source ½, ¼, ⅛, ⅛.
 */

const CODES = {
  fixed: { label: 'Fixed length', words: ['00', '01', '10', '11'] },
  prefix: { label: 'Prefix', words: ['0', '10', '110', '111'] },
  ambiguous: { label: 'Not prefix', words: ['0', '1', '01', '10'] },
}
const SYMS = ['A', 'B', 'C', 'D']
const W = 280
const H = 160
const DEPTH = 3
const node = (word) => {
  const d = word.length
  const idx = word === '' ? 0 : parseInt(word, 2)
  const span = (W - 40) / 2 ** d
  return { x: 20 + span * (idx + 0.5), y: 18 + d * 40 }
}
const allWords = () => {
  const out = ['']
  for (let d = 1; d <= DEPTH; d += 1) {
    for (let i = 0; i < 2 ** d; i += 1) out.push(i.toString(2).padStart(d, '0'))
  }
  return out
}

export default function CcCodeTree() {
  const [key, setKey] = useState('prefix')
  const words = CODES[key].words
  const lengths = words.map((w) => w.length)
  const p = SOURCES.dyadic.p
  const prefix = isPrefixFree(words)
  const kraft = kraftSum(lengths)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Code" value={key} onChange={setKey}
          options={Object.entries(CODES).map(([k, v]) => ({ value: k, label: v.label }))} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${CODES[key].label} code: ${SYMS.map((s, i) => `${s} ${words[i]}`).join(', ')}. ${prefix ? 'Prefix free' : 'Not prefix free'}, Kraft sum ${kraft}.`}>
        {allWords().filter((w) => w.length < DEPTH).map((w) => ['0', '1'].map((b) => {
          const a = node(w)
          const c = node(w + b)
          return (
            <g key={w + b}>
              <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="var(--border)" />
              <text x={(a.x + c.x) / 2 + (b === '0' ? -5 : 5)} y={(a.y + c.y) / 2} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{b}</text>
            </g>
          )
        }))}
        {allWords().map((w) => {
          const n = node(w)
          const i = words.indexOf(w)
          return (
            <g key={`n${w}`}>
              <circle cx={n.x} cy={n.y} r={i >= 0 ? 7 : 2.5} fill={i >= 0 ? 'var(--ch-accent)' : 'var(--border-strong)'} />
              {i >= 0 && <text x={n.x} y={n.y + 3} fontSize="8" textAnchor="middle" fill="var(--on-accent)">{SYMS[i]}</text>}
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Prefix free: <b>{prefix ? 'yes' : 'no'}</b></span>
        <span>Kraft sum: <b>{kraft.toFixed(3)}</b></span>
        <span>Average length: <b>{averageLength(p, lengths).toFixed(3)} bits</b></span>
        <span>H: <b>{entropy(p).toFixed(3)} bits</b></span>
      </p>
      <SettledReadout text={`${CODES[key].label}: ${prefix ? 'prefix free' : 'not prefix free'}, Kraft sum ${kraft.toFixed(3)}.`} />
    </div>
  )
}
