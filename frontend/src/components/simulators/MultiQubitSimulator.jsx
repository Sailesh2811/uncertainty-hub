/**
 * MultiQubitSimulator — the 1–3 qubit circuit builder for the multi-qubit lesson.
 *
 * This used to be a 900-line builder of its own: its own gate table, its own
 * pointer-drag, its own drop slots, its own SVG connector overlay. The drop
 * slots grew from 20px to 48px the instant a drag began, so the wire shifted
 * under the pointer and a gate aimed at a slot landed on the gate beside it
 * (or nowhere). Controlled gates were added through a confirm dialog, a placed
 * gate could only be removed — never moved — and CNOT drew as the text
 * "CX ctrl:q0" instead of the ⊕ every textbook uses.
 *
 * The Circuit Sandbox already has all of this working and tested: a circuit
 * model with collision and auto-arrange (`circuitModel.js`), a pointer drag bus
 * that hit-tests a fixed grid, a canvas that draws controls as dots and targets
 * as ⊕, and an inspector for re-wiring. This lab is now that canvas with a
 * restricted palette and live results — the state updates as gates land, so
 * there is no Run button to forget.
 */
import { useCallback, useMemo, useState } from 'react'
import { Trash2, Dices } from 'lucide-react'
import CircuitCanvas from '../circuit/CircuitCanvas.jsx'
import GateInspector from '../circuit/GateInspector.jsx'
import ProbabilityChart from '../ProbabilityChart'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import HardwareWeather from '../HardwareWeather.jsx'
import HardwareRun from '../HardwareRun.jsx'
import { armDrag, consumeClickSuppression } from '../circuit/dragBus.js'
import { GATE_DEFS, INIT_ORDER, gateColor } from '../../lib/quantum/gates.js'
import {
  emptyCircuit, placeNewGate, moveGate, rewireControl, removeGate, setNumQubits,
  setInit, setCondition, updateGate, findFreeColumn, gateSpan, maxColumn,
} from '../../lib/quantum/circuitModel.js'
import { simulate, sampleShots } from '../../lib/quantum/simulator.js'
import { amplitudeLatex } from '../../lib/quantum/stateLatex.js'
import { PRESETS, presetCircuit } from './multiQubitPresets.js'

const SHOTS = 1000
const MAX_GATES = 12
const DEFAULT_ALLOWED = ['H', 'X', 'Z', 'CX', 'CZ', 'SWAP', 'MEASURE']
// Older lesson JSON names the controlled-NOT the way Qiskit's docs do.
const ALIASES = { CNOT: 'CX' }

// Palette tiles wear their symbol, the way the sandbox does: a glyph that is
// unique to a gate (H, X, Z) is the tile; the controlled family all draw as
// dot-and-⊕ on the wire, so in the palette they carry their name.
const TILE_LABEL = { CX: 'CX', CZ: 'CZ', SWAP: 'SWAP', CCX: 'CCX', MEASURE: 'M' }

// The variables the sandbox canvas styles read. `.sandbox-page` sets them for
// the studio; the lab sits inside a lesson, so it brings its own.
const STUDIO_VARS = {
  '--cs-hair': 'color-mix(in srgb, var(--border-strong) 70%, transparent)',
  '--cs-hair-strong': 'var(--border-strong)',
  '--cs-radius': '4px',
  '--cs-gutter': '2.4rem',
  '--cs-accent': 'var(--accent-strong)',
}

function bellState(numQubits) {
  let c = emptyCircuit(numQubits)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 0, 1)
  return c
}

function Palette({ gates, numQubits, full, onAppend }) {
  return (
    <div className="cs-palette-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {gates.map(type => {
        const def = GATE_DEFS[type]
        if (!def) return null
        const accent = gateColor(type).accent
        const disabled = full || def.controls + def.targets > numQubits
        const label = TILE_LABEL[type] || def.glyph
        return (
          <button
            key={type}
            type="button"
            disabled={disabled}
            className="cs-gate"
            style={{ '--_g': accent }}
            title={disabled
              ? (full ? `Limit is ${MAX_GATES} gates` : `Needs ${def.controls + def.targets} qubits`)
              : `${def.label}, drag onto a wire, or click to append`}
            aria-label={`Add ${def.label}`}
            onPointerDown={e => {
              if (disabled) return
              armDrag({ kind: 'new', size: def.controls + def.targets, type, glyph: def.glyph, accent }, e)
            }}
            onClick={() => {
              if (consumeClickSuppression()) return
              if (!disabled) onAppend(type)
            }}
          >
            <span className={label.length > 2 ? 'cs-gate-sub' : undefined}>{label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default function MultiQubitSimulator({ simulation, lesson }) {
  const allowed = (simulation?.allowed_gates || DEFAULT_ALLOWED)
    .map(g => ALIASES[g] || g)
    .filter(g => GATE_DEFS[g])

  const [circuit, setCircuit] = useState(() => emptyCircuit(2))
  const [selectedId, setSelectedId] = useState(null)
  // Bumping this redraws the shot sample without touching the circuit.
  const [shotTick, setShotTick] = useState(0)
  // Hardware Weather: null = ideal machine; otherwise a noise object built from
  // a real device's calibration for this register size.
  const [deviceNoise, setDeviceNoise] = useState(null)

  const { numQubits } = circuit
  const full = circuit.gates.length >= MAX_GATES
  const hasMeasure = circuit.gates.some(g => g.type === 'MEASURE')

  // Live: every edit re-simulates. A 3-qubit register is 8 amplitudes; there is
  // nothing here worth a Run button.
  const sim = useMemo(() => simulate(circuit, { ignoreMeasurement: true }), [circuit])
  const noisy = Boolean(deviceNoise)
  const sample = useMemo(
    () => (hasMeasure || noisy ? sampleShots(circuit, SHOTS, { noise: deviceNoise }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [circuit, hasMeasure, noisy, deviceNoise, shotTick],
  )

  const commit = useCallback(next => { if (next !== circuit) setCircuit(next) }, [circuit])

  const dropNewGate = useCallback((type, row, col) => {
    if (full) return
    const next = placeNewGate(circuit, type, row, col)
    if (next === circuit) return
    setCircuit(next)
    setSelectedId(next.gates[next.gates.length - 1].id)
  }, [circuit, full])

  // Click-to-append lands a controlled gate with q0 as control and q1 as
  // target — the orientation every lesson circuit here uses.
  const appendGate = useCallback(type => dropNewGate(type, 0, maxColumn(circuit) + 1), [circuit, dropNewGate])

  const handleMove = useCallback((id, row, col, grabRow) => commit(moveGate(circuit, id, row, col, grabRow)), [circuit, commit])
  const handleRewire = useCallback((id, index, row, col) => {
    const next = rewireControl(circuit, id, index, row, col)
    if (next === circuit) return
    setCircuit(next)
    setSelectedId(id)
  }, [circuit])
  const handleDelete = useCallback(id => {
    setCircuit(removeGate(circuit, id))
    setSelectedId(s => (s === id ? null : s))
  }, [circuit])
  const cycleInit = useCallback(row => {
    const cur = circuit.inits[row]
    commit(setInit(circuit, row, INIT_ORDER[(INIT_ORDER.indexOf(cur) + 1) % INIT_ORDER.length]))
  }, [circuit, commit])

  // Inspector re-wiring: change the wire, then slide to the first column where
  // the new span does not collide with anything.
  const applyWireChange = useCallback((id, patch) => {
    let next = updateGate(circuit, id, patch)
    const g = next.gates.find(x => x.id === id)
    next = updateGate(next, id, { column: findFreeColumn(next, gateSpan(g), g.column, id) })
    commit(next)
  }, [circuit, commit])
  const setControl = useCallback((id, idx, value) => {
    const controls = [...circuit.gates.find(x => x.id === id).controls]
    controls[idx] = value
    applyWireChange(id, { controls })
  }, [circuit, applyWireChange])
  const setTarget = useCallback((id, idx, value) => {
    const targets = [...circuit.gates.find(x => x.id === id).targets]
    targets[idx] = value
    applyWireChange(id, { targets })
  }, [circuit, applyWireChange])

  const selectedGate = circuit.gates.find(g => g.id === selectedId) || null
  const amplitudes = Object.entries(sim.amplitudes || {}).sort(([a], [b]) => a.localeCompare(b))
  // Inits are presets like '|0>' and '|+>'; the register label wants just the symbols.
  const initLabel = `|${circuit.inits.map(i => i.replace(/[|>]/g, '')).join('')}⟩`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, ...STUDIO_VARS }}>
      <div className="section-heading">
        <p className="section-eyebrow">Interactive Circuit Builder</p>
        <h3 className="section-title">Multi-Qubit Simulator</h3>
        <p className="section-subtitle">Drag gates onto the wires. The register below updates as they land.</p>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Build the circuit and read the register the gates actually produced."
      />

      {/* ── Palette + canvas in one panel: the gate you pick and the wire it
            lands on are one motion, so they are one surface. ── */}
      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
          <div role="group" aria-labelledby="mq-qubits-label" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="section-eyebrow" id="mq-qubits-label" style={{ margin: '0 6px 0 0' }}>Qubits</span>
            {[1, 2, 3].map(n => (
              <button
                key={n}
                type="button"
                aria-pressed={numQubits === n}
                onClick={() => { commit(setNumQubits(circuit, n)); setSelectedId(null) }}
                style={{
                  padding: '5px 12px', borderRadius: 9, cursor: 'pointer',
                  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                  border: `1px solid ${numQubits === n ? 'var(--accent)' : 'var(--border)'}`,
                  background: numQubits === n ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: numQubits === n ? 'var(--accent-strong)' : 'var(--text-secondary)',
                }}
              >{n}</button>
            ))}
            <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 6 }}>start {initLabel}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="font-mono" style={{
              fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 999, letterSpacing: '0.08em',
              border: '1px solid var(--border)',
              background: full ? 'var(--cta)' : 'var(--surface-muted)',
              color: full ? 'var(--on-accent)' : 'var(--text-muted)',
            }}><span className="sr-only">Gates used: </span>{circuit.gates.length}/{MAX_GATES}</span>
            {circuit.gates.length > 0 && (
              <button
                type="button"
                className="cs-btn"
                onClick={() => { setCircuit(emptyCircuit(numQubits)); setSelectedId(null) }}
                title="Remove every gate"
              ><Trash2 size={13} aria-hidden="true" /> Clear</button>
            )}
          </div>
        </div>

        <div role="group" aria-labelledby="mq-presets-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 12 }}>
          <span className="section-eyebrow" id="mq-presets-label" style={{ margin: '0 6px 0 0' }}>Load</span>
          {PRESETS.map(p => (
            <button
              key={p.key}
              type="button"
              className="cs-btn"
              onClick={() => { setCircuit(presetCircuit(p.key)); setSelectedId(null) }}
              title={`Replace the circuit with the ${p.label} state on ${p.numQubits} qubits`}
            >{p.label}</button>
          ))}
        </div>

        <Palette gates={allowed} numQubits={numQubits} full={full} onAppend={appendGate} />
        <p style={{ margin: '8px 0 12px', fontSize: 11.5, color: 'var(--text-muted)' }}>
          Click a tile to append · drag it onto a wire to place · drag a control dot to re-point it · Del removes
        </p>

        <div style={{ marginBottom: 12 }}>
          <HardwareWeather numQubits={numQubits} value={deviceNoise} onChange={setDeviceNoise} />
          <HardwareRun circuit={circuit} deviceNoise={deviceNoise} />
        </div>

        <CircuitCanvas
          circuit={circuit}
          sim={sim}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onDropNewGate={dropNewGate}
          onMoveGate={handleMove}
          onRewireControl={handleRewire}
          onCycleInit={cycleInit}
          onDeleteGate={handleDelete}
          onQuickStart={numQubits >= 2 ? () => setCircuit(bellState(numQubits)) : null}
        />

        {selectedGate && (
          <GateInspector
            circuit={circuit}
            gate={selectedGate}
            onSetControl={setControl}
            onSetTarget={setTarget}
            onSetParam={(id, params) => commit(updateGate(circuit, id, { params }))}
            onSetCondition={(id, condition) => commit(setCondition(circuit, id, condition))}
            onDuplicate={() => {}}
            onDelete={handleDelete}
          />
        )}
      </div>

      {simulation?.try_this?.length > 0 && circuit.gates.length === 0 && (
        <div className="value-card">
          <span className="value-label">Try</span>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: 13 }}>
            {simulation.try_this.map((tip, i) => <RichMathText as="li" key={i} value={tip} />)}
          </ul>
        </div>
      )}

      <SettledReadout
        text={circuit.gates.length === 0
          ? `Empty circuit on ${numQubits} ${numQubits === 1 ? 'qubit' : 'qubits'}.`
          : `${circuit.gates.length} ${circuit.gates.length === 1 ? 'gate' : 'gates'}. Probabilities: ${Object.entries(sim.probs || {})
            .filter(([, p]) => p > 1e-9)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([state, p]) => `${state} ${(p * 100).toFixed(1)} percent`)
            .join(', ')}.`}
      />

      {/* ── Register, live ── */}
      {circuit.gates.length > 0 && (
        <div className="lab-grid">
          <div className="soft-panel p-4">
            <p className="section-eyebrow" style={{ marginBottom: 12 }}>
              {hasMeasure ? 'State before measurement' : 'State vector'}
            </p>
            <div className="section-grid" data-columns="2">
              {amplitudes.map(([state, amp]) => {
                const p = amp.real * amp.real + amp.imag * amp.imag
                return (
                  <div key={state} className="value-card" style={{ opacity: p < 1e-9 ? 0.45 : 1 }}>
                    <span className="value-label"><MathText raw value={`\\ket{${state}}`} /></span>
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
                      <MathText raw value={amplitudeLatex(amp)} />
                    </p>
                    <p className="text-sm mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>{(p * 100).toFixed(1)}%</p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="soft-panel p-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <p className="section-eyebrow" style={{ margin: 0 }}>
                {noisy ? `On ${deviceNoise.device} · ${SHOTS} shots` : hasMeasure ? `Measured · ${SHOTS} shots` : 'Probabilities'}
              </p>
              {(hasMeasure || noisy) && (
                <button type="button" className="cs-btn" onClick={() => setShotTick(t => t + 1)} title="Draw a fresh sample">
                  <Dices size={13} aria-hidden="true" /> Re-sample
                </button>
              )}
            </div>
            <ProbabilityChart
              probabilities={noisy ? sample.exact : sim.probs}
              counts={sample?.counts || {}}
              shots={hasMeasure || noisy ? SHOTS : 0}
            />
            {noisy && (
              <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                Every gate carries that qubit's error rate from today's calibration, sampled fresh per shot.
                Outcomes the ideal circuit never produces are hardware leaking in.
              </p>
            )}
            {!hasMeasure && !noisy && (
              <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                Exact probabilities. Add an M gate to sample them.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
