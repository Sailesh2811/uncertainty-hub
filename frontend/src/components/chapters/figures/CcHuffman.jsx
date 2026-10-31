import { useState } from 'react'
import { SOURCES, averageLength, entropy, huffman } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - Huffman's code for four sources.
 *
 * Left: the merges in order, each the two smallest probabilities added.
 * Right: each symbol's probability as a bar and its codeword, one bit per
 * cell. The readouts are the entropy H, the average length L and the gap
 * L − H, which Huffman keeps below 1 bit.
 */

const W = 280
const H = 140
const fmt = (v) => (Math.abs(v - Math.round(v * 100) / 100) < 1e-9 ? String(Math.round(v * 100) / 100) : v.toFixed(3))

export default function CcHuffman() {
  const [key, setKey] = useState('skewed')
  const src = SOURCES[key]
  const code = huffman(src.p)
  const Hs = entropy(src.p)
  const L = averageLength(src.p, code.lengths)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Source" value={key} onChange={setKey}
          options={Object.entries(SOURCES).map(([k, v]) => ({ value: k, label: v.label }))} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Huffman code for ${src.label}: ${src.symbols.map((sym, i) => `${sym} probability ${src.p[i]}, codeword ${code.words[i]}`).join('; ')}.`}>
        <text x="10" y="14" fontSize="8" fill="var(--text-secondary)">Merges</text>
        {code.merges.map((m, i) => (
          <text key={i} x="10" y={32 + i * 16} fontSize="8" fontFamily="var(--font-mono)" fill="var(--text-primary)">
            {`${fmt(m.a)} + ${fmt(m.b)} = ${fmt(m.p)}`}
          </text>
        ))}
        <text x="120" y="14" fontSize="8" fill="var(--text-secondary)">Symbol, p, codeword</text>
        {src.symbols.map((sym, i) => (
          <g key={sym}>
            <text x="120" y={34 + i * 26} fontSize="9" fill="var(--text-primary)">{sym}</text>
            <rect x="132" y={26 + i * 26} width={60 * src.p[i]} height="10" fill="var(--ch-accent)" opacity="0.8" />
            <text x="132" y={46 + i * 26} fontSize="7" fill="var(--text-muted)">{fmt(src.p[i])}</text>
            {[...code.words[i]].map((b, j) => (
              <g key={j}>
                <rect x={200 + j * 16} y={24 + i * 26} width="14" height="14" fill="none" stroke="var(--signal)" />
                <text x={207 + j * 16} y={34 + i * 26} fontSize="9" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--signal)">{b}</text>
              </g>
            ))}
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>H: <b>{Hs.toFixed(3)} bits</b></span>
        <span>L: <b>{L.toFixed(3)} bits</b></span>
        <span>L − H: <b>{(L - Hs).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${src.label}: entropy ${Hs.toFixed(3)} bits, Huffman average length ${L.toFixed(3)} bits.`} />
    </div>
  )
}
