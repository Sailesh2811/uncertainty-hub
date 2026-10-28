import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import RouteMapSvg from '../chapters/figures/RouteMapSvg.jsx'
import { CIRCUITS, LESSON_MAPS, routeLesson, successEstimate, ILLUSTRATIVE, layoutAfter } from '../../lib/quantum/routing.js'

/*
 * The routing lab: compile a circuit onto a coupling map and count the cost.
 *
 * Choose a circuit (GHZ, QFT, or a seeded random circuit of n layers), its
 * size, a 27-qubit coupling map (line, ring, square grid, IBM's Falcon heavy
 * hex, all to all), a starting layout (trivial, or SABRE's reverse pass) and
 * a router (greedy or SABRE). The map shows where each logical qubit sits;
 * step through the SWAPs to watch them move. The facts are the routed
 * circuit's SWAPs, CNOTs, one-qubit gates and depth, and the success
 * estimate (1 − e1)^N1 (1 − e2)^N2 exp(−n · depth · τ / T) at the chosen rates.
 *
 * Every number comes from lib/quantum/routing.js.
 */

const KINDS = [
  { id: 'ghz', label: 'GHZ' },
  { id: 'qft', label: 'QFT' },
  { id: 'random', label: 'Random' },
]
const MAPS = [
  { id: 'line', label: 'Line' },
  { id: 'ring', label: 'Ring' },
  { id: 'grid', label: 'Square grid' },
  { id: 'heavyhex', label: 'Heavy hex' },
  { id: 'all', label: 'All to all' },
]
const LAYOUTS = [
  { id: 'trivial', label: 'Trivial' },
  { id: 'sabre', label: 'SABRE reverse pass' },
]
const ROUTERS = [
  { id: 'greedy', label: 'Greedy' },
  { id: 'sabre', label: 'SABRE' },
]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 80 }}>{label}</span>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} style={pill(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{shown}</span>
    </label>
  )
}

export default function RoutingLab({ lesson }) {
  const [kind, setKind] = useState('ghz')
  const [n, setN] = useState(6)
  const [mapId, setMapId] = useState('heavyhex')
  const [layout, setLayout] = useState('trivial')
  const [router, setRouter] = useState('greedy')
  const [e2, setE2] = useState(0.5)
  const [e1, setE1] = useState(0.03)
  const [T, setT] = useState(200)
  const [step, setStep] = useState({ key: '', k: 0 })

  const map = useMemo(() => LESSON_MAPS[mapId](), [mapId])
  const routed = useMemo(() => routeLesson(CIRCUITS[kind](n), map, { layout, router }), [kind, n, map, layout, router])
  const key = JSON.stringify([kind, n, mapId, layout, router])
  const k = step.key === key ? Math.min(step.k, routed.steps.length) : 0
  const l2p = layoutAfter(routed, k)
  const swap = k > 0 ? routed.steps[k - 1].swap : null
  const est = successEstimate(routed, { ...ILLUSTRATIVE, e1: e1 / 100, e2: e2 / 100, coherenceUs: T })
  const name = `${KINDS.find((c) => c.id === kind).label} ${n}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the SWAP count before you change a setting, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Choice label="Circuit" options={KINDS} value={kind} onChange={setKind} />
        <Dial label="Logical qubits n" value={n} min={3} max={8} step={1} onChange={setN} aria="Logical qubits n" shown={String(n)} />
        <Choice label="Chip" options={MAPS} value={mapId} onChange={setMapId} />
        <Choice label="Layout" options={LAYOUTS} value={layout} onChange={setLayout} />
        <Choice label="Router" options={ROUTERS} value={router} onChange={setRouter} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <RouteMapSvg map={map} l2p={l2p} swap={swap} maxUnit={mapId === 'heavyhex' ? 48 : 44} maxWidth={640}
          label={`${map.name} with ${name}. After ${k} of ${routed.steps.length} SWAPs.`} />
        <Dial label="SWAP shown" value={k} min={0} max={routed.steps.length} step={1}
          onChange={(v) => setStep({ key, k: v })} aria="SWAP shown" shown={`${k} of ${routed.steps.length}`} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          {swap
            ? `SWAP ${k} exchanges physical qubits ${swap[0]} and ${swap[1]}.`
            : `Starting layout: ${routed.initialLayout.map((p, l) => `q${l} on ${p}`).join(', ')}.`}
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Two-qubit error e2" value={e2} min={0.1} max={2} step={0.1} onChange={setE2} aria="Two-qubit error e2 in percent" shown={`${e2.toFixed(1)}%`} />
        <Dial label="One-qubit error e1" value={e1} min={0.01} max={0.2} step={0.01} onChange={setE1} aria="One-qubit error e1 in percent" shown={`${e1.toFixed(2)}%`} />
        <Dial label="Coherence time T" value={T} min={50} max={500} step={50} onChange={setT} aria="Coherence time T in microseconds" shown={`${T} µs`} />
        <dl style={facts}>
          <Fact label="SWAPs">{routed.swaps}</Fact>
          <Fact label="CNOTs">{routed.twoQ}</Fact>
          <Fact label="One-qubit gates">{routed.oneQ}</Fact>
          <Fact label="Depth">{routed.depth}</Fact>
          <Fact label="Qubits used">{routed.qubits}</Fact>
          <Fact label="Gate factor">{est.gate.toFixed(3)}</Fact>
          <Fact label="Decoherence factor">{est.idle.toFixed(3)}</Fact>
          <Fact label="Success estimate">{est.total.toFixed(3)}</Fact>
        </dl>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          One layer is taken as 0.1 µs. The rates are illustrative, not one device&apos;s calibration.
        </p>
        <SettledReadout text={`${name} on ${map.name}, ${layout} layout, ${router} router: ${routed.swaps} SWAPs, ${routed.twoQ} CNOTs, depth ${routed.depth}, success estimate ${est.total.toFixed(3)}.`} />
      </div>
    </div>
  )
}
