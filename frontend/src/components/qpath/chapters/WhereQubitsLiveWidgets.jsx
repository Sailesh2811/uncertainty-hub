import { useState } from 'react'
import { COMPARE_ROWS, PLATFORMS } from '../../../lib/platformCompare'
import { MODALITY_BY_KEY } from '../../chapters/figures/modalities'

// The figures of Q-Path chapter 21, one per step that needs one. The steps
// themselves (copy, order, tasks) are in WhereQubitsLive.jsx. Nothing here
// is computed: the words about each platform are the site's platform table
// (components/chapters/figures/modalities.js) and the comparison is the
// one table /labs draws (lib/platformCompare.js), so this chapter and the
// labs cannot disagree. The pictures are schematics, not to scale.

/** Which modality entry describes each platform of the comparison table. */
const MODALITY_OF = { sc: 'transmon', ion: 'ion', atom: 'atom' }

/** The rows the chapter shows, in reading order. */
const ROWS = ['gate-time', 'coherence', 'counts', 'temperature']

const PARTS = {
  sc: ['qubits: tiny metal circuits on the chip', 'wires that carry microwave pulses', 'a plate held at about 10 millikelvin'],
  ion: ['electrodes whose electric fields hold the ions', 'ions in a row, each one a qubit', 'a laser beam that does the gates'],
  atom: ['atoms in a grid, each one a qubit', 'tweezers: focused laser beams, one per atom', 'a glass cell with a vacuum inside'],
}

function ChipPicture() {
  const qubits = [70, 125, 180, 235]
  return (
    <svg viewBox="0 0 320 190" aria-hidden="true">
      {[110, 160, 205, 250].map((x, i) => (
        <path key={x} className="outline" d={`M ${x} 8 L ${x} 70 L ${qubits[i] + 8} 96`} />
      ))}
      <text x="262" y="30">wires</text>
      <rect className="outline fill" x="50" y="90" width="220" height="40" rx="3" />
      {qubits.map((x) => (
        <path key={x} className="outline" d={`M ${x} 110 h 16 M ${x + 8} 102 v 16`} />
      ))}
      <text x="56" y="84">chip with qubits</text>
      <line className="outline cold" x1="20" y1="136" x2="300" y2="136" />
      <text x="20" y="156">plate at about 10 mK, inside a refrigerator</text>
    </svg>
  )
}

function IonPicture() {
  const ions = [100, 130, 160, 190, 220]
  return (
    <svg viewBox="0 0 320 190" aria-hidden="true">
      <rect className="outline fill" x="40" y="50" width="240" height="20" rx="3" />
      <rect className="outline fill" x="40" y="120" width="240" height="20" rx="3" />
      <text x="40" y="40">electrodes</text>
      {ions.map((x) => (
        <circle key={x} className="dot" cx={x} cy="95" r="5" />
      ))}
      <text x="232" y="99">ions</text>
      <line className="beam" x1="100" y1="185" x2="160" y2="95" />
      <text x="40" y="176">laser</text>
    </svg>
  )
}

function AtomPicture() {
  const xs = [110, 140, 170, 200]
  const ys = [90, 115, 140, 165]
  return (
    <svg viewBox="0 0 320 190" aria-hidden="true">
      <rect className="outline" x="70" y="60" width="170" height="125" rx="6" />
      <text x="246" y="180">glass cell</text>
      {xs.map((x) => (
        <line key={x} className="beam" x1={x} y1="6" x2={x} y2={ys[0]} />
      ))}
      <text x="214" y="30">tweezer beams</text>
      {xs.flatMap((x) => ys.map((y) => <circle key={`${x}-${y}`} className="dot" cx={x} cy={y} r="4" />))}
      <text x="246" y="128">atoms</text>
    </svg>
  )
}

const PICTURES = { sc: ChipPicture, ion: IonPicture, atom: AtomPicture }

/* ── 1. Three pictures ───────────────────────────────────── */
export function Platforms({ complete }) {
  const [open, setOpen] = useState(PLATFORMS[0].id)
  const [seen, setSeen] = useState(() => new Set([PLATFORMS[0].id]))
  const [hit, setHit] = useState(false)
  function show(id) {
    setOpen(id)
    const next = new Set(seen).add(id)
    setSeen(next)
    if (next.size === PLATFORMS.length && !hit) {
      setHit(true)
      complete()
    }
  }
  const platform = PLATFORMS.find((p) => p.id === open)
  const m = MODALITY_BY_KEY[MODALITY_OF[open]]
  const Picture = PICTURES[open]
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Pick a platform">
        {PLATFORMS.map((p) => (
          <button key={p.id} type="button" className={`qpc-gate-btn${open === p.id ? ' is-on' : ''}`} aria-pressed={open === p.id} onClick={() => show(p.id)}>
            {p.name}
            <span className="sr-only">{seen.has(p.id) ? ' (seen)' : ''}</span>
          </button>
        ))}
      </div>
      <div className="qpc-center">
        <div className="qpc-picture" role="img" aria-label={`${platform.name}, a schematic: ${PARTS[open].join('; ')}`}>
          <Picture />
        </div>
      </div>
      <ul className="qpc-checklist">
        {PARTS[open].map((part) => (
          <li key={part} className="is-done">{part}</li>
        ))}
      </ul>
      <p className="qpc-caption">
        <b>Controlled by:</b> {m.control} <b>Read out by:</b> {m.readout}
      </p>
      <p className="qpc-fineprint">Seen {seen.size} of {PLATFORMS.length}. Schematic, not to scale.</p>
    </div>
  )
}

/* ── 5. The comparison table ─────────────────────────────── */
export function CompareTable() {
  const rows = ROWS.map((id) => COMPARE_ROWS.find((r) => r.id === id))
  return (
    <table className="qpc-table">
      <caption className="sr-only">The three platforms side by side, typical figures for published devices</caption>
      <thead>
        <tr>
          <th scope="col">Typical</th>
          {PLATFORMS.map((p) => (
            <th key={p.id} scope="col">{p.name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <th scope="row">{r.label}</th>
            {PLATFORMS.map((p) => (
              <td key={p.id}>{r[p.id].value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ── 6. Doors into the 3D labs ───────────────────────────── */
export function LabDoors() {
  return (
    <div className="qpc-doors">
      {PLATFORMS.map((p) => (
        <a key={p.id} className="qpc-door" href={`/labs/${p.lab}/`}>
          <b>{p.name} lab</b>
          <span>{MODALITY_BY_KEY[MODALITY_OF[p.id]].name}, the whole machine in 3D: walk the room, then open the parts.</span>
        </a>
      ))}
    </div>
  )
}
