import { useId, useState } from 'react'
import { bitPatterns } from '../../../lib/qpathQubit'
import { uniformN } from '../../../lib/qpathMany'
import { MOLECULES, patternCount } from '../../../lib/qpathMolecules'
import { BitSwitch, PatternGrid } from '../player/Bits'
import GateLabN from '../player/GateLabN'
import Ladder from '../player/Ladder'

// The interactive figures of the Molecules and drugs track, chapter 1. The
// steps themselves are in WhyMoleculesAreHard.jsx. An orbital is drawn as
// a rung on a ladder with its electrons as dots; the list of fillings is
// the PatternGrid from chapter 1 of the spine, because it is the same
// doubling; and the spread and the sign are the gate lab on three qubits
// from lib/qpathMany.js.

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('')

/** A count said in full under a million, else as a power of ten. */
function sayBig(v) {
  if (v < 1e6) return v.toLocaleString('en-GB')
  const exp = Math.floor(Math.log10(v))
  const mant = v / 10 ** exp
  return `${mant.toFixed(1)} × 10${sup(exp)}`
}

/** A count printed the way sayBig says it, for the chapter's prose. */
export function BigCount({ value }) {
  return <>{sayBig(value)}</>
}

/**
 * An orbital ladder: one rung per orbital, low at the bottom, with its
 * electrons as dots. `levels` are { key, label, filled (0, 1 or 2), y? } where
 * `y` is a height from 0 (bottom) to 1 (top); without it the rungs are
 * evenly spaced. Occupied rungs are drawn in ink, empty ones faint.
 */
export function OrbitalLadder({ levels, label = 'Orbitals', width = 220, height = null }) {
  const H = height ?? 40 + levels.length * 44
  const n = levels.length
  const yOf = (lv, i) => 20 + (1 - (lv.y ?? (n === 1 ? 0.5 : i / (n - 1)))) * (H - 40)
  const said = levels.map((lv) => `${lv.label ?? lv.key}: ${lv.filled === 0 ? 'empty' : lv.filled === 1 ? 'one electron' : 'two electrons'}`).join(', ')
  return (
    <div className="qpc-orbitals" role="img" aria-label={`${label}: ${said}`}>
      <svg viewBox={`0 0 ${width} ${H}`}>
        {levels.map((lv, i) => {
          const y = yOf(lv, i)
          const x0 = 60
          const x1 = width - 20
          const mid = (x0 + x1) / 2
          return (
            <g key={lv.key}>
              <line className={`level${lv.filled ? '' : ' is-empty'}`} x1={x0} y1={y} x2={x1} y2={y} />
              <text x={x0 - 8} y={y + 4} textAnchor="end">{lv.label ?? lv.key}</text>
              {lv.filled >= 1 && <circle className="electron" cx={lv.filled === 2 ? mid - 14 : mid} cy={y - 9} r="6" />}
              {lv.filled >= 2 && <circle className="electron" cx={mid + 14} cy={y - 9} r="6" />}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ── 1. Three orbitals, eight fillings ───────────────────── */
const PATTERNS_3 = bitPatterns(3)
const NAMES = ['low', 'middle', 'high']

export function ThreeOrbitals({ complete }) {
  const [bits, setBits] = useState([0, 0, 0])
  const [found, setFound] = useState(() => new Set(['000']))
  const current = bits.join('')
  function flip(i) {
    const nextBits = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(nextBits)
    const nextFound = new Set(found).add(nextBits.join(''))
    setFound(nextFound)
    if (nextFound.size === PATTERNS_3.length) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <OrbitalLadder
          label="Three orbitals"
          levels={[2, 1, 0].map((i) => ({ key: NAMES[i], label: NAMES[i], filled: bits[i] ? 2 : 0 }))}
        />
        <div className="qpc-panel">
          <div className="qpc-switch-row">
            {bits.map((b, i) => (
              <BitSwitch key={i} value={b} size="md" label={`${NAMES[i][0].toUpperCase()}${NAMES[i].slice(1)} orbital`} onToggle={() => flip(i)} />
            ))}
          </div>
          <PatternGrid patterns={PATTERNS_3} found={found} current={current} />
          <p className="qpc-caption">{found.size} of 8 fillings found</p>
        </div>
      </div>
    </div>
  )
}

/* ── 3. Count the fillings ───────────────────────────────── */
export function CountUp({ complete, need = 54, max = 60 }) {
  const id = useId()
  const [n, setN] = useState(1)
  const passed = MOLECULES.filter((m) => n >= m.orbitals).length
  function onChange(e) {
    const v = Number(e.target.value)
    setN(v)
    if (v >= need) complete()
  }
  const items = MOLECULES.map((m) => ({
    key: m.key,
    label: m.label,
    value: patternCount(m.orbitals),
    note: `${m.orbitals} orbitals`,
    revealed: n >= m.orbitals,
  }))
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Orbitals</label>
        <input id={id} type="range" min={1} max={max} step={1} value={n} onChange={onChange} />
        <output htmlFor={id}>{n} orbitals: {sayBig(patternCount(n))} fillings</output>
      </div>
      <Ladder
        key={passed}
        items={items}
        min={1}
        max={patternCount(max)}
        marks={[{ value: patternCount(n), label: `${n} orbitals` }]}
        format={sayBig}
        label="Fillings to list, on a scale where each step is ten times more"
      />
      <p className="qpc-caption">
        {n >= need
          ? `At ${need} orbitals the list is longer than any computer can hold, and the real molecule has it.`
          : 'Each molecule appears on the scale once the slider reaches its orbital count.'}
      </p>
    </div>
  )
}

/* ── 5. Spread three qubits ──────────────────────────────── */
const spread = (p) => p.every((x) => Math.abs(x - 0.125) <= 0.01)

export function SpreadThree({ complete }) {
  return (
    <GateLabN
      complete={complete}
      n={3}
      single={['H']}
      cnot={false}
      maxGates={6}
      goal={spread}
      goalText="all eight fillings at 12.5% each"
      hint="One H on each of the three qubits is enough."
      barsLabel="The three orbital qubits"
    />
  )
}

/* ── 6. A sign on half the list ──────────────────────────── */
const signed = (p, gates, state) => state.slice(0, 4).every((a) => a > 0.01) && state.slice(4).every((a) => a < -0.01)

export function SignFirst({ complete }) {
  return (
    <GateLabN
      complete={complete}
      n={3}
      start={uniformN(3)}
      startLabel="spread"
      single={['Z']}
      cnot={false}
      maxGates={4}
      goal={signed}
      goalText="every filling with the first orbital full goes negative, the rest stay positive"
      hint="Z on the first qubit only. Z on another qubit flips a different half."
      barsLabel="The three orbital qubits"
    />
  )
}
