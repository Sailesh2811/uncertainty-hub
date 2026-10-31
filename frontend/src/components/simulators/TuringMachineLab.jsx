import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  MACHINES, initial, step, read, tapeString,
  ADDER_PRESETS, TOFFOLI, CNOT, WIRES, adderReport, adderRun,
} from '../../lib/complexity/turing.js'

/*
 * The Turing machine lab: Turing Machines and Reversible Computing on two
 * benches.
 *
 * Machine: pick one of four machines and an input; Step applies one rule,
 * Run applies up to 1,000 more, Reset puts the input back. The readout is
 * the state, the step count, the written tape and the result, which reads
 * "running" while the machine has not halted.
 *
 * Reversible adder: six wires a, b, c, d, s, co with d, s and co starting
 * at 0. Load a preset (compute, compute and copy, Bennett's compute, copy,
 * uncompute) or append Toffoli and CNOT gates by hand. The report runs all
 * eight inputs and says whether s and co hold the sum and carry, and how
 * many of a, b, c, d end away from their start (garbage).
 *
 * Every number comes from lib/complexity/turing.js.
 */

const MODES = [['machine', 'Turing machine'], ['adder', 'Reversible adder']]
const INPUTS = {
  increment: ['1011', '111', '0'],
  palindrome: ['0110', '0100', '10101', '00000000'],
  unary: ['111+11', '1+1'],
  runaway: ['1'],
}
const RUN_BLOCK = 1000
const PALETTE = [
  ['Toffoli a, b → d', TOFFOLI(0, 1, 3)],
  ['CNOT a → b', CNOT(0, 1)],
  ['Toffoli b, c → d', TOFFOLI(1, 2, 3)],
  ['CNOT b → c', CNOT(1, 2)],
  ['CNOT c → s', CNOT(2, 4)],
  ['CNOT d → co', CNOT(3, 5)],
]
const PRESETS = [['empty', 'Empty'], ...Object.entries(ADDER_PRESETS).map(([k, v]) => [k, v.name])]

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Actions({ label, actions }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {actions.map(([l, fn, disabled]) => (
        <button key={l} type="button" onClick={fn} disabled={disabled} style={pill(false)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Tape({ cfg }) {
  const cells = Array.from({ length: 13 }, (_, i) => cfg.head - 6 + i)
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 2 }} aria-hidden="true">
      {cells.map((c) => (
        <span key={c} className="font-mono" style={{
          width: 24, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${c === cfg.head ? 'var(--accent)' : 'var(--border)'}`,
          background: c === cfg.head ? 'var(--surface-muted)' : 'var(--surface)',
        }}>{read(cfg, c) === '_' ? '' : read(cfg, c)}</span>
      ))}
    </div>
  )
}

function MachineBench() {
  const [key, setKey] = useState('increment')
  const [input, setInput] = useState('1011')
  const machine = MACHINES[key]
  const [cfg, setCfg] = useState(() => initial(machine, input))
  const reset = (k, x) => setCfg(initial(MACHINES[k], x))
  const pickMachine = (k) => {
    setKey(k)
    setInput(INPUTS[k][0])
    reset(k, INPUTS[k][0])
  }
  const pickInput = (x) => {
    setInput(x)
    reset(key, x)
  }
  const runBlock = () => {
    let c = cfg
    const stop = c.steps + RUN_BLOCK
    while (!c.halted && c.steps < stop) c = step(machine, c)
    setCfg(c)
  }
  const result = cfg.halted ? machine.halt[cfg.state] ?? 'reject' : 'running'
  const tape = tapeString(cfg)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Machine" options={Object.entries(MACHINES).map(([k, m]) => [k, m.name])} value={key} onChange={pickMachine} />
      <Choice label="Input" options={INPUTS[key].map((x) => [x, x])} value={input} onChange={pickInput} />
      <Actions label="Run" actions={[
        ['Step', () => setCfg(step(machine, cfg)), cfg.halted],
        ['Run', runBlock, cfg.halted],
        ['Reset', () => reset(key, input), false],
      ]} />
      <Tape cfg={cfg} />
      <dl style={facts}>
        <Fact id="state" label="State">{cfg.state}</Fact>
        <Fact id="steps" label="Steps">{cfg.steps.toLocaleString('en-US')}</Fact>
        <Fact id="tape" label="Tape">{tape || 'blank'}</Fact>
        <Fact id="result" label="Result">{result}</Fact>
      </dl>
      <SettledReadout text={`${machine.name} on ${input}: ${result} after ${cfg.steps} steps.`} />
    </div>
  )
}

function AdderBench() {
  const [gates, setGates] = useState(ADDER_PRESETS.compute.gates)
  const [preset, setPreset] = useState('compute')
  const [bits, setBits] = useState([1, 1, 1])
  const load = (k) => {
    setPreset(k)
    setGates(k === 'empty' ? [] : ADDER_PRESETS[k].gates)
  }
  const add = (g) => {
    setPreset(null)
    setGates([...gates, g])
  }
  const rep = adderReport(gates)
  const out = adderRun(gates, ...bits)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Preset" options={PRESETS} value={preset} onChange={load} />
      <Actions label="Add gate" actions={PALETTE.map(([l, g]) => [l, () => add(g), false])} />
      <Actions label="Edit" actions={[['Undo', () => { setPreset(null); setGates(gates.slice(0, -1)) }, !gates.length]]} />
      {['a', 'b', 'c'].map((w, i) => (
        <Choice key={w} label={`Input ${w}`} options={[[0, '0'], [1, '1']]} value={bits[i]}
          onChange={(v) => setBits(bits.map((x, j) => (j === i ? v : x)))} />
      ))}
      <dl style={facts}>
        <Fact id="gates" label="Gates">{rep.gates}</Fact>
        <Fact id="toffolis" label="Toffolis">{rep.toffolis}</Fact>
        <Fact id="correct" label="Sum and carry on s, co">{rep.correct ? 'yes' : 'no'}</Fact>
        <Fact id="garbage" label="Garbage wires">{rep.garbage}</Fact>
        <Fact id="which" label="Which">{rep.garbageWires.join(', ') || 'none'}</Fact>
        <Fact id="wires" label={`Wires ${WIRES.join(' ')}`}>{out.join(' ')}</Fact>
      </dl>
      <SettledReadout text={`${rep.gates} gates, ${rep.garbage} garbage wires, sum and carry ${rep.correct ? 'correct' : 'not yet on s and co'}.`} />
    </div>
  )
}

export default function TuringMachineLab({ lesson }) {
  const [mode, setMode] = useState('machine')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'machine' && <MachineBench />}
      {mode === 'adder' && <AdderBench />}
    </div>
  )
}
