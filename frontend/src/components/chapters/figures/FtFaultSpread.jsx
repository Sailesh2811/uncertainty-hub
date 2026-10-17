import { useMemo, useState } from 'react'
import {
  EXTRACTION_CIRCUITS,
  propagateFault,
  correctableWeight,
  CODE_DISTANCE,
} from './faultTolerance.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one fault, and how many qubits it ends up on.
 *
 * The reader arrives here believing the code chapters: a distance 3 code
 * corrects any single error. This figure breaks that belief on purpose, by
 * running the correction circuit itself and counting. Put one X fault on the
 * shared ancilla before its first CNOT and four data qubits come out wrong,
 * which is three more than the code can fix.
 *
 * Nothing here is drawn from a diagram. The wires shown carrying an error are
 * whatever `propagateFault` returns after pushing the Pauli frame through the
 * actual gate list, so switching to the cat state circuit changes the picture
 * because it changes the answer.
 */

const ROW_H = 22
const X0 = 46
const GATE_DX = 42
const RIGHT_PAD = 40

function wireLabel(w) {
  if (w.startsWith('a')) return w.length === 1 ? 'anc' : `anc ${w[1]}`
  return `data ${w[1]}`
}

export default function FtFaultSpread() {
  const [circuitId, setCircuitId] = useState('shared')
  const [wire, setWire] = useState('a')
  const [after, setAfter] = useState(-1)

  const circuit = EXTRACTION_CIRCUITS.find((c) => c.id === circuitId)

  // Switching circuit invalidates the wire choice, so fall back to the first
  // ancilla rather than propagating a fault on a wire that is not there.
  const site = circuit.wires.includes(wire) ? wire : circuit.ancillas[0]

  const out = useMemo(
    () => propagateFault(circuit, { wire: site, pauli: 'X', after }),
    [circuit, site, after],
  )

  const byWire = Object.fromEntries(out.result.map((r) => [r.wire, r.pauli]))
  const tolerated = correctableWeight()
  const survives = out.dataWeight <= tolerated

  const W = X0 + circuit.gates.length * GATE_DX + RIGHT_PAD
  const H = circuit.wires.length * ROW_H + 10
  const yOf = (i) => 12 + i * ROW_H
  const xOfGate = (i) => X0 + i * GATE_DX
  const xFault = X0 + after * GATE_DX + GATE_DX / 2

  return (
    <div className="fig12-panel fig-ft-spread">
      <div className="fig12-chips">
        {EXTRACTION_CIRCUITS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig12-chip${c.id === circuitId ? ' is-active' : ''}`}
            onClick={() => {
              setCircuitId(c.id)
              setWire(c.ancillas[0])
              setAfter(-1)
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="fig12-chips">
        <span className="fig12-label is-inline">Fault site</span>
        {circuit.wires.map((w) => (
          <button
            key={w}
            type="button"
            className={`fig12-chip${w === site ? ' is-active' : ''}`}
            onClick={() => setWire(w)}
          >
            {wireLabel(w)}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>
          One X fault, <b>{after < 0 ? 'before any gate runs' : `after gate ${after + 1}`}</b>
        </span>
        <input
          type="range"
          min={-1}
          max={circuit.gates.length - 1}
          step={1}
          value={after}
          onChange={(e) => setAfter(Number(e.target.value))}
          aria-valuetext={after < 0 ? 'Fault before any gate runs' : `Fault after gate ${after + 1} of ${circuit.gates.length}`}
        />
      </label>

      <svg
        className="fig-ft-spread-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Syndrome extraction circuit with one fault, leaving ${out.dataWeight} data qubits in error`}
      >
        {circuit.wires.map((w, i) => (
          <g key={w}>
            <text className="fig-ft-wire-label" x={0} y={yOf(i) + 3}>{wireLabel(w)}</text>
            <line
              className={`fig-ft-wire${byWire[w] !== 'I' ? ' is-hit' : ''}`}
              x1={X0 - 8}
              y1={yOf(i)}
              x2={W - 24}
              y2={yOf(i)}
            />
            {byWire[w] !== 'I' && (
              <text className="fig-ft-out" x={W - 18} y={yOf(i) + 3}>{byWire[w]}</text>
            )}
          </g>
        ))}

        {circuit.gates.map((g, i) => {
          const ci = circuit.wires.indexOf(g.c)
          const ti = circuit.wires.indexOf(g.t)
          const x = xOfGate(i)
          return (
            <g key={`${g.c}-${g.t}`} className="fig-ft-cnot">
              <line x1={x} y1={yOf(ci)} x2={x} y2={yOf(ti)} />
              <circle cx={x} cy={yOf(ci)} r="3.2" className="fig-ft-ctrl" />
              <circle cx={x} cy={yOf(ti)} r="5" className="fig-ft-targ" />
              <line x1={x - 5} y1={yOf(ti)} x2={x + 5} y2={yOf(ti)} className="fig-ft-plus" />
              <line x1={x} y1={yOf(ti) - 5} x2={x} y2={yOf(ti) + 5} className="fig-ft-plus" />
            </g>
          )
        })}

        <g className="fig-ft-fault">
          <line
            x1={xFault}
            y1={yOf(circuit.wires.indexOf(site)) - 7}
            x2={xFault}
            y2={yOf(circuit.wires.indexOf(site)) + 7}
          />
          <text x={xFault} y={yOf(circuit.wires.indexOf(site)) - 10} textAnchor="middle">X</text>
        </g>
      </svg>

      <dl className="fig12-readout">
        <div>
          <dt>Faults injected</dt>
          <dd className="is-key">1</dd>
        </div>
        <div>
          <dt>Data qubits left in error</dt>
          <dd className={survives ? 'is-key' : 'is-bad'}>{out.dataWeight}</dd>
        </div>
        <div>
          <dt>A distance {CODE_DISTANCE} code corrects</dt>
          <dd>{tolerated}</dd>
        </div>
      </dl>
      <SettledReadout
        text={`${out.dataWeight} data ${out.dataWeight === 1 ? 'qubit' : 'qubits'} left in error; the code corrects ${tolerated}. ${survives ? 'Correctable.' : 'Not correctable.'}`}
      />

      <p className={`fig12-verdict${survives ? ' is-on' : ' is-warn'}`}>
        {survives
          ? `One fault, ${out.dataWeight} data qubit in error. The code was built to fix that, so the round of correction does its job and the encoded information survives.`
          : `One fault, ${out.dataWeight} data qubits in error. The code corrects ${tolerated}, so this single failure is past what the code can undo. The correction circuit has just destroyed the thing it was protecting.`}
      </p>

      <p className="fig12-note">
        Try the shared ancilla with the fault on a data wire, or with the fault
        placed after the last gate. Both are harmless. The danger is specific:
        an X error on a wire that is still going to control CNOTs, which is why
        the worst case sits at the very start. Note also that a Z fault on that
        same ancilla spreads to nothing, because Z travels backwards through a
        CNOT and there is nothing behind it. Fault tolerance is always a claim
        about a particular circuit and a particular kind of fault.
      </p>
    </div>
  )
}
