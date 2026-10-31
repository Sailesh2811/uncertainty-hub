import { useState } from 'react'
import { toyLeaves, merkleLevels, authPath, verifyPath, short } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - a Merkle tree over 8 one-time public keys.
 *
 * Each leaf is the hash of one one-time public key; each parent hashes its
 * two children; the root is the long-term public key. Pick a leaf: its
 * authentication path (the siblings, outlined) is all a verifier needs to
 * climb to the root.
 */

const W = 300
const H = 150
const HEIGHT = 3

export default function ChMerkle() {
  const [leaf, setLeaf] = useState(5)
  const leaves = toyLeaves(HEIGHT)
  const levels = merkleLevels(leaves)
  const path = authPath(leaves, leaf)
  const ok = verifyPath(leaves[leaf], leaf, path, levels.at(-1)[0])

  // Nodes on the leaf's way up, and their siblings.
  const onPath = new Set()
  const sibs = new Set()
  let idx = leaf
  levels.forEach((_, l) => {
    onPath.add(`${l}-${idx}`)
    if (l < levels.length - 1) sibs.add(`${l}-${idx ^ 1}`)
    idx >>= 1
  })
  const pos = (l, i) => {
    const count = levels[l].length
    return { x: ((i + 0.5) * W) / count, y: H - 20 - l * 38 }
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Leaf signed" value={leaf} min={0} max={7} step={1} onChange={setLeaf} aria="Leaf used to sign" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Leaf ${leaf}. Its authentication path is ${path.map(short).join(', ')}. Climbing with it reaches the root ${short(levels.at(-1)[0])}: ${ok ? 'verified' : 'not verified'}.`}>
        {levels.slice(0, -1).map((lvl, l) => lvl.map((_, i) => {
          const a = pos(l, i)
          const b = pos(l + 1, i >> 1)
          return <line key={`e${l}-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={onPath.has(`${l}-${i}`) ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={onPath.has(`${l}-${i}`) ? 1.6 : 0.6} />
        }))}
        {levels.map((lvl, l) => lvl.map((hash, i) => {
          const { x, y } = pos(l, i)
          const key = `${l}-${i}`
          return (
            <g key={key}>
              <rect x={x - 17} y={y - 8} width="34" height="15" rx="2"
                fill={onPath.has(key) ? 'var(--ch-accent)' : 'var(--surface-soft)'} fillOpacity={onPath.has(key) ? 0.2 : 1}
                stroke={sibs.has(key) ? 'var(--signal)' : 'var(--border-strong)'} strokeWidth={sibs.has(key) ? 1.8 : 0.6} />
              <text x={x} y={y + 3} fontSize="6.5" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">{short(hash).slice(0, 6)}</text>
            </g>
          )
        }))}
        <text x="4" y={H - 4} fontSize="7" fill="var(--text-muted)">leaves: hashes of one-time public keys 0 to 7</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Path: <b>{path.map(short).join(' ')}</b></span>
        <span>Root: <b>{short(levels.at(-1)[0])}</b></span>
        <span>Verifies: <b>{ok ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`Leaf ${leaf}: path ${path.map(short).join(', ')}, verified ${ok ? 'yes' : 'no'}.`} />
    </div>
  )
}
