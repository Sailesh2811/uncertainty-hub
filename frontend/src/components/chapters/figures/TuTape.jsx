import { useState } from 'react'
import { MACHINES, initial, step, read } from '../../../lib/complexity/turing.js'
import { Chips } from './snShared.jsx'
import { MACHINE_INPUTS } from './tuShared.js'

/**
 * Fig. - A Turing machine, one step at a time.
 *
 * Eleven tape cells centred on the head, the current state above the head,
 * and the rule the machine will use next. Step applies one rule; Reset puts
 * the input back. The chips pick binary increment, the palindrome check or
 * unary addition.
 */

const KEYS = ['increment', 'palindrome', 'unary']
const CELL = 22
const W = 11 * CELL + 16

export default function TuTape() {
  const [key, setKey] = useState('increment')
  const machine = MACHINES[key]
  const [cfg, setCfg] = useState(() => initial(machine, MACHINE_INPUTS[key]))
  const pick = (k) => {
    setKey(k)
    setCfg(initial(MACHINES[k], MACHINE_INPUTS[k]))
  }
  const rule = machine.rules[`${cfg.state},${read(cfg)}`]
  const cells = Array.from({ length: 11 }, (_, i) => cfg.head - 5 + i)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Machine" options={KEYS.map((k) => ({ value: k, label: MACHINES[k].name }))} value={key} onChange={pick} />
        <div className="fig-dm-row" role="group" aria-label="Run">
          <button type="button" className="fig-dm-chip" onClick={() => setCfg(step(machine, cfg))} disabled={cfg.halted}>Step</button>
          <button type="button" className="fig-dm-chip" onClick={() => setCfg(initial(machine, MACHINE_INPUTS[key]))}>Reset</button>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} 74`} style={{ maxWidth: '20rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Tape with the head on cell ${cfg.head}, reading ${read(cfg)}, in state ${cfg.state}, after ${cfg.steps} steps.`}>
        <text x={W / 2} y={12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">state: {cfg.state}</text>
        <path d={`M${W / 2 - 5} 18L${W / 2 + 5} 18L${W / 2} 25Z`} fill="var(--ch-accent, var(--accent))" />
        {cells.map((c, i) => {
          const x = 8 + i * CELL
          const here = c === cfg.head
          return (
            <g key={c}>
              <rect x={x} y={28} width={CELL} height={CELL} fill={here ? 'var(--surface-muted)' : 'var(--surface)'}
                stroke={here ? 'var(--ch-accent, var(--accent))' : 'var(--border-strong)'} strokeWidth={here ? 1.6 : 1} />
              <text x={x + CELL / 2} y={43} fontSize="11" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">
                {read(cfg, c) === '_' ? '' : read(cfg, c)}
              </text>
            </g>
          )
        })}
        <text x={W / 2} y={66} fontSize="8" textAnchor="middle" fill="var(--text-muted)">
          {cfg.halted ? `halted in ${cfg.state}` : rule ? `next: write ${rule[0] === '_' ? 'blank' : rule[0]}, move ${rule[1]}, go to ${rule[2]}` : 'no rule: reject'}
        </text>
      </svg>
      <p className="fig-dm-readout">
        <span>Steps: <b>{cfg.steps}</b></span>
        <span>Head on cell: <b>{cfg.head}</b></span>
      </p>
    </div>
  )
}
