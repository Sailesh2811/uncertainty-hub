import { it } from 'vitest'
import * as M from './statLearning.js'
it('explore', () => {
  for (const k of ['blobs','moons','circles','xor']) for (const m of ['logistic','linear','rbf','kmeans']) { const r = M.runModel(k, m); console.log('run', k, m, (100*r.trainAcc).toFixed(1), (100*r.testAcc).toFixed(1), r.supportCount ?? '') }
  for (const [d,l] of [[1,0],[3,0],[9,0],[9,0.01],[9,0.001],[9,0.1]]) { const e = M.polyErrors(d,l); console.log('reg', d, l, e.train.toFixed(3), e.valid.toFixed(3)) }
})
