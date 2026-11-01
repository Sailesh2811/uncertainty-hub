import { useState } from 'react'
import { splitSets, trainSVM, linearMargin, accuracy, decisionGrid, BOUNDS } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import MlScatter from './MlScatter.jsx'
import { Chips } from './snShared.jsx'

/**
 * Fig. - a linear support vector machine on the blobs. The solid line is
 * the boundary w·x + b = 0, the dashed lines are w·x + b = ±1, and the
 * ringed points are the support vectors: the only points the boundary
 * depends on. C sets how much a point inside the margin costs. C = 0.1:
 * 22 support vectors and a margin 2.005 wide; C = 1: 12 and 1.300;
 * C = 10: 10 and 0.701.
 */

const SETS = splitSets('blobs')
const CS = [0.1, 1, 10]
const MODELS = new Map(CS.map((C) => [C, trainSVM(SETS.train.X, SETS.train.y, { C, seed: 1 })]))
const [X0, X1] = BOUNDS.blobs

export default function MlSvm() {
  const [C, setC] = useState(1)
  const m = MODELS.get(C)
  const { w, width } = linearMargin(m, SETS.train.X, SETS.train.y)
  const train = accuracy(m.predict(SETS.train.X), SETS.train.y)
  const line = (level) => (s) => (
    <line x1={s.sx(X0)} y1={s.sy((level - m.b - w[0] * X0) / w[1])} x2={s.sx(X1)} y2={s.sy((level - m.b - w[0] * X1) / w[1])}
      stroke="var(--text-primary)" strokeWidth={level ? 1 : 1.6} strokeDasharray={level ? '4 3' : undefined} />
  )

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Penalty C" options={CS.map((c) => ({ value: c, label: `C = ${c}` }))} value={C} onChange={setC} />
      </div>
      <MlScatter X={SETS.train.X} y={SETS.train.y} bounds={BOUNDS.blobs} ring={m.support}
        grid={decisionGrid(m.predict, BOUNDS.blobs, 22)}
        label={`Linear SVM with C = ${C}: ${m.support.length} support vectors, margin width ${width.toFixed(3)}.`}
        overlay={(s) => <g>{line(-1)(s)}{line(0)(s)}{line(1)(s)}</g>} />
      <p className="fig-dm-readout">
        <span>Support vectors: <b>{m.support.length}</b></span>
        <span>Margin width 2/|w|: <b>{width.toFixed(3)}</b></span>
        <span>Training accuracy: <b>{(100 * train).toFixed(1)}%</b></span>
      </p>
      <SettledReadout text={`C ${C}: ${m.support.length} support vectors, margin ${width.toFixed(3)}.`} />
    </div>
  )
}
