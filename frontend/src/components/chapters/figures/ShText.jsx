import { useState } from 'react'
import { TEXTS, letterCounts, textEntropy, log2 } from '../../../lib/info/shannon.js'
import { ShChips } from './ShControls.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the entropy of the letters in a text.
 *
 * Letter frequencies of a short sample, most common first, and the entropy
 * of those frequencies. It sits below log₂ of the number of distinct letters
 * because the letters are not equally common, and further below log₂ 26.
 */

const W = 300
const H = 130

export default function ShText() {
  const [key, setKey] = useState('english')
  const text = TEXTS[key].text
  const counts = Object.entries(letterCounts(text)).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))
  const t = textEntropy(text)
  const top = counts[0][1] / t.letters
  const bw = (W - 40) / Math.max(counts.length, 10)
  const sy = (f) => H - 22 - ((H - 40) * f) / top

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShChips label="Sample text" options={Object.entries(TEXTS).map(([k, v]) => [k, v.label])} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Letter frequencies of the ${TEXTS[key].label} sample. Entropy ${bits(t.entropy, 2)} bits per letter.`}>
        <line x1="20" y1={sy(0)} x2={W - 20} y2={sy(0)} stroke="var(--border-strong)" />
        {counts.map(([ch, c], i) => {
          const f = c / t.letters
          const x = 20 + i * bw
          return (
            <g key={ch}>
              <rect x={x + 1} y={sy(f)} width={bw - 2} height={sy(0) - sy(f)} fill="var(--ch-accent)" opacity="0.85" />
              <text x={x + bw / 2} y={H - 10} fontSize="8" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{ch}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Letters: <b>{t.letters}</b></span>
        <span>Distinct: <b>{t.distinct}</b></span>
        <span>Entropy: <b>{bits(t.entropy, 2)}</b> bits per letter</span>
        <span>log₂ {t.distinct}: <b>{bits(t.ceiling, 2)}</b></span>
        <span>log₂ 26: <b>{bits(log2(26), 2)}</b></span>
      </p>
      <SettledReadout text={`${TEXTS[key].label}: ${bits(t.entropy, 2)} bits per letter.`} />
    </div>
  )
}
