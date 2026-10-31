import { useState } from 'react'
import { cachedRun, decisionGrid, BOUNDS } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import MlScatter from './MlScatter.jsx'
import { Chips } from './snShared.jsx'

/**
 * Fig. - what a kernel buys. One class sits on a circle of radius 1, the
 * other inside at radius 0.5. No straight line separates them: the linear
 * SVM scores 51.2% on fresh test points, chance, and 76 of its 80 training
 * points become support vectors. The RBF kernel exp(−2|x − z|²) draws a
 * closed boundary and scores 100.0% with 25 support vectors. Hollow points
 * are the test set.
 */

const OPTIONS = [
  { value: 'linear', label: 'Linear kernel' },
  { value: 'rbf', label: 'RBF kernel' },
]

export default function MlKernel() {
  const [k, setK] = useState('rbf')
  const r = cachedRun('circles', k)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Kernel" options={OPTIONS} value={k} onChange={setK} />
      </div>
      <MlScatter X={r.train.X} y={r.train.y} bounds={BOUNDS.circles} ring={r.support} hollow={r.test}
        grid={decisionGrid(r.predict, BOUNDS.circles, 22)}
        label={`SVM with a ${k === 'rbf' ? 'radial basis function' : 'linear'} kernel on the circles. Test accuracy ${(100 * r.testAcc).toFixed(1)} percent, ${r.supportCount} support vectors.`} />
      <p className="fig-dm-readout">
        <span>Test accuracy: <b>{(100 * r.testAcc).toFixed(1)}%</b></span>
        <span>Support vectors: <b>{r.supportCount}</b> of 80</span>
      </p>
      <SettledReadout text={`${k === 'rbf' ? 'RBF' : 'Linear'} kernel: test accuracy ${(100 * r.testAcc).toFixed(1)} percent, ${r.supportCount} support vectors.`} />
    </div>
  )
}
