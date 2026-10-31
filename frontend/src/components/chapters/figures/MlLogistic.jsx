import { useState } from 'react'
import { splitSets, trainLogistic, logisticPredict, accuracy, decisionGrid, BOUNDS } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import MlScatter from './MlScatter.jsx'
import { Chips } from './snShared.jsx'

/**
 * Fig. - logistic regression learning a boundary. Eighty training points in
 * two blobs; the shading is the predicted class, the line is where the
 * predicted probability is one half. The numbers are pinned in the
 * chapter test.
 */

const EPOCHS = [1, 5, 20, 300]
const SETS = splitSets('blobs')
const RUNS = new Map(EPOCHS.map((e) => [e, trainLogistic(SETS.train.X, SETS.train.y, { epochs: e })]))

export default function MlLogistic() {
  const [ep, setEp] = useState(300)
  const { w, losses } = RUNS.get(ep)
  const predict = (P) => logisticPredict(w, P)
  const acc = accuracy(predict(SETS.train.X), SETS.train.y)
  const loss = losses[ep]
  const [x0, x1] = BOUNDS.blobs
  const lineY = (x) => -(w[0] + w[1] * x) / w[2]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Epochs" options={EPOCHS.map((e) => ({ value: e, label: `${e} epoch${e === 1 ? '' : 's'}` }))} value={ep} onChange={setEp} />
      </div>
      <MlScatter X={SETS.train.X} y={SETS.train.y} bounds={BOUNDS.blobs} grid={decisionGrid(predict, BOUNDS.blobs, 22)}
        label={`Logistic regression after ${ep} epochs. Loss ${loss.toFixed(3)}, training accuracy ${(100 * acc).toFixed(1)} percent.`}
        overlay={(s) => (Math.abs(w[2]) > 1e-9 ? (
          <line x1={s.sx(x0)} y1={s.sy(lineY(x0))} x2={s.sx(x1)} y2={s.sy(lineY(x1))} stroke="var(--text-primary)" strokeWidth="1.2" />
        ) : null)} />
      <p className="fig-dm-readout">
        <span>Cross-entropy: <b>{loss.toFixed(3)}</b></span>
        <span>Training accuracy: <b>{(100 * acc).toFixed(1)}%</b></span>
        <span>w = ({w[1].toFixed(2)}, {w[2].toFixed(2)}), b = {w[0].toFixed(2)}</span>
      </p>
      <SettledReadout text={`${ep} epochs: loss ${loss.toFixed(3)}, training accuracy ${(100 * acc).toFixed(1)} percent.`} />
    </div>
  )
}
