import { useState } from 'react'
import {
  splitSets, trainLogistic, logisticPredict, confusion, scores, decisionGrid, BOUNDS,
} from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import MlScatter from './MlScatter.jsx'

/**
 * Fig. - one classifier, judged on fresh data. Logistic regression trained
 * on the moons is scored on 80 test points it never saw. The threshold is
 * the probability above which a point is called class 1. Moving it trades
 * false positives for false negatives: at 0.5, precision 0.837 and recall
 * 0.900; at 0.9, precision 1.000 and recall 0.625.
 */

const SETS = splitSets('moons')
const W = trainLogistic(SETS.train.X, SETS.train.y).w

export default function MlConfusion() {
  const [t, setT] = useState(0.5)
  const pred = logisticPredict(W, SETS.test.X, t)
  const c = confusion(pred, SETS.test.y)
  const sc = scores(c)
  const wrong = pred.map((p, i) => (p !== SETS.test.y[i] ? i : -1)).filter((i) => i >= 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Threshold" value={t} min={0.1} max={0.9} step={0.1} onChange={setT} aria="Decision threshold" show={(v) => v.toFixed(1)} />
      </div>
      <MlScatter X={SETS.test.X} y={SETS.test.y} bounds={BOUNDS.moons} ring={wrong}
        grid={decisionGrid((P) => logisticPredict(W, P, t), BOUNDS.moons, 22)}
        label={`Test points of the moons with threshold ${t.toFixed(1)}. ${wrong.length} points are misclassified and circled.`} />
      <table className="fig-bell-table" aria-label="Confusion matrix">
        <thead>
          <tr><th scope="col" /><th scope="col">Called 1</th><th scope="col">Called 0</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Truly 1</th><td>TP {c.tp}</td><td>FN {c.fn}</td></tr>
          <tr><th scope="row">Truly 0</th><td>FP {c.fp}</td><td>TN {c.tn}</td></tr>
        </tbody>
      </table>
      <p className="fig-dm-readout">
        <span>Accuracy: <b>{sc.accuracy.toFixed(3)}</b></span>
        <span>Precision: <b>{sc.precision.toFixed(3)}</b></span>
        <span>Recall: <b>{sc.recall.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Threshold ${t.toFixed(1)}: accuracy ${sc.accuracy.toFixed(3)}, precision ${sc.precision.toFixed(3)}, recall ${sc.recall.toFixed(3)}.`} />
    </div>
  )
}
