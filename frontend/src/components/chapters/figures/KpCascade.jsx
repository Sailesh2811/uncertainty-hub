import { useMemo, useState } from 'react'
import { noisyPair, runCascade } from '../../../lib/quantum/qkdPipeline.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Cascade, one announced parity at a time.
 *
 * 48 bits with 3 errors (Q = 6.25%), so the first blocks hold 0.73/Q ≈ 12
 * bits. The reader steps through the trace runCascade records: block
 * parities, the halves BINARY asks about, and each fix, including fixes that
 * reopen a block of an earlier pass. Bits are drawn in their own order; a
 * later pass's block is a shuffled set of bits, so its outline is scattered.
 *
 * Three patterns: one error per block (fixed in pass 1), two errors in one
 * block (hidden in pass 1, found in pass 2 by the cascade), and two errors
 * that share a block in every pass (never found, which is why the keys are
 * checked by a hash afterwards).
 */

const PATTERNS = [
  { seed: 4, label: 'One per block' },
  { seed: 1, label: 'Two in a block' },
  { seed: 6, label: 'Two that hide' },
]
const N = 48
const Q = 3 / 48
const COLS = 12
const CELL = 20
const PAD = 6

export default function KpCascade() {
  const [pattern, setPattern] = useState(0)
  const [step, setStep] = useState(0)

  const { alice, bob, run } = useMemo(() => {
    const { seed } = PATTERNS[pattern]
    const pair = noisyPair(N, Q, seed)
    return { ...pair, run: runCascade(pair.alice, pair.bob, Q, { passes: 3, seed: seed + 1000, trace: true }) }
  }, [pattern])

  const events = run.events
  const shown = events.slice(0, step)
  const current = step > 0 ? events[step - 1] : null
  const b = bob.slice()
  const fixed = new Set()
  let leaked = 0
  for (const ev of shown) {
    if (ev.kind === 'block' || ev.kind === 'half') leaked += 1
    if (ev.kind === 'fix') { b[ev.index] ^= 1; fixed.add(ev.index) }
  }
  const errors = b.reduce((t, x, i) => t + (x !== alice[i] ? 1 : 0), 0)
  const done = step >= events.length
  const lit = new Set(current && current.positions ? current.positions : [])

  let say = 'Press Next to announce the first block parity.'
  if (current?.kind === 'block') say = `Pass ${current.pass + 1}, block ${current.block + 1}: parities ${current.odd ? 'differ, so the block holds an odd number of errors' : 'agree'}.`
  if (current?.kind === 'half') say = `BINARY: Alice announces the parity of the first half (${current.positions.length} bits).`
  if (current?.kind === 'fix') say = `Bob flips bit ${current.index + 1}${current.cascade ? ', found by reopening a block of an earlier pass' : ''}.`
  if (done) say = errors === 0 ? 'Done: every error found.' : `Done, with ${errors} errors left: they shared a block in every pass, so every parity agreed.`

  const W = COLS * CELL + 2 * PAD
  const H = (N / COLS) * CELL + 2 * PAD

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Error pattern">
          {PATTERNS.map((p, i) => (
            <button key={p.seed} type="button" aria-pressed={pattern === i} className={`fig-dm-chip${pattern === i ? ' is-on' : ''}`}
              onClick={() => { setPattern(i); setStep(0) }}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</button>
          <button type="button" className="fig-dm-chip" onClick={() => setStep((s) => Math.min(events.length, s + 1))} disabled={done}>Next</button>
          <button type="button" className="fig-dm-chip" onClick={() => setStep(events.length)} disabled={done}>Run to the end</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', margin: '0 auto', display: 'block' }} role="img"
        aria-label={`48 bits of Bob's key in four rows of 12. ${errors} wrong bits remain after ${leaked} announced parities.`}>
        {b.map((bit, i) => {
          const x = PAD + (i % COLS) * CELL
          const y = PAD + Math.floor(i / COLS) * CELL
          const wrong = bit !== alice[i]
          return (
            <g key={i}>
              <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx="2"
                fill={wrong ? 'var(--signal)' : lit.has(i) ? 'var(--surface-muted)' : 'var(--surface-soft)'}
                stroke={lit.has(i) ? 'var(--ch-accent)' : 'var(--border)'} strokeWidth={lit.has(i) ? 2 : 1} />
              <text x={x + CELL / 2} y={y + CELL / 2 + 4} fontSize="10" textAnchor="middle"
                fill={wrong ? 'var(--on-accent)' : fixed.has(i) ? 'var(--ch-accent)' : 'var(--text-secondary)'}
                fontWeight={fixed.has(i) ? 700 : 400}>{bit}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Step <b>{step}</b> of {events.length}</span>
        <span>Parities announced: <b>{leaked}</b></span>
        <span>Errors left: <b>{errors}</b></span>
      </p>
      <p className="fig-dm-note">{say}</p>
      <SettledReadout text={`${say} ${leaked} parities announced, ${errors} errors left.`} />
    </div>
  )
}
