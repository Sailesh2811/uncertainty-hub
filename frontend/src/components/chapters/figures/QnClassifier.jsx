import { useState } from 'react'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { acc, grid } from './qnShared.js'
import { classifierRun, CIRCLE_R } from '../../../lib/ml/qnn.js'

/**
 * Fig. - a two-qubit QNN (3 uploads, 18 angles) and a classical network
 * (4 tanh units, 17 weights) trained the same way on the same 40 points.
 * The shaded region is where each model says "inside"; the circle is the
 * true boundary. Filled dots are inside, hollow dots outside.
 */

const S = 150
const G = 25
const PAD = 6
const CELLS = grid(G)
const L = 3
const HIDDEN = 4

function DecisionMap({ f, data, label }) {
  const px = (v) => PAD + ((S - 2 * PAD) * (v + 1)) / 2
  const py = (v) => PAD + ((S - 2 * PAD) * (1 - v)) / 2
  const cell = (S - 2 * PAD) / G
  return (
    <svg viewBox={`0 0 ${S} ${S + 12}`} style={svgStyle(11)} role="img" aria-label={label}>
      <rect x={PAD} y={PAD} width={S - 2 * PAD} height={S - 2 * PAD} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {CELLS.map(([a, b]) => (f([a, b]) > 0 ? (
        <rect key={`${a}|${b}`} x={px(a) - cell / 2} y={py(b) - cell / 2} width={cell + 0.2} height={cell + 0.2} fill="var(--ch-accent)" opacity="0.28" />
      ) : null))}
      <circle cx={px(0)} cy={py(0)} r={(CIRCLE_R * (S - 2 * PAD)) / 2} fill="none" stroke="var(--text-primary)" strokeDasharray="3 2" />
      {data.map((d, i) => (
        <circle key={i} cx={px(d.input[0])} cy={py(d.input[1])} r="2.4"
          fill={d.y > 0 ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke={d.y > 0 ? 'var(--ch-accent)' : 'var(--text-secondary)'} />
      ))}
    </svg>
  )
}

export default function QnClassifier() {
  const [show, setShow] = useState('train')
  const r = classifierRun(L, HIDDEN)
  const data = show === 'train' ? r.trainSet : r.testSet
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Points shown" value={show} onChange={setShow} options={[{ value: 'train', label: '40 training points' }, { value: 'test', label: '200 test points' }]} />
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'center' }}>
          <DecisionMap f={r.qnn.f} data={data} label={`Quantum network decision region. Test accuracy ${acc(r.qnn.test)}.`} />
          <p className="fig-dm-readout"><span>QNN, {r.qnn.params} angles</span></p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <DecisionMap f={r.mlp.f} data={data} label={`Classical network decision region. Test accuracy ${acc(r.mlp.test)}.`} />
          <p className="fig-dm-readout"><span>Classical, {r.mlp.params} weights</span></p>
        </div>
      </div>
      <p className="fig-dm-readout">
        <span>QNN train / test: <b>{acc(r.qnn.train)} / {acc(r.qnn.test)}</b></span>
        <span>Classical train / test: <b>{acc(r.mlp.train)} / {acc(r.mlp.test)}</b></span>
      </p>
      <SettledReadout text={`Quantum network test accuracy ${acc(r.qnn.test)}, classical network ${acc(r.mlp.test)}.`} />
    </div>
  )
}
