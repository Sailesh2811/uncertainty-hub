import { useState } from 'react'
import { splitSets, kmeans, BOUNDS } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import MlScatter from './MlScatter.jsx'

/**
 * Fig. - k-means finding two clusters with no labels. The eighty blob points
 * are drawn by the cluster k-means puts them in (not by their true class);
 * the crosses are the two centres. Step through the iterations: each one
 * assigns every point to its nearest centre, then moves each centre to the
 * mean of its points. From seeded starting points it settles after 5
 * assignments, with centres near (−0.95, −0.95) and (1.01, 0.83).
 */

const SETS = splitSets('blobs')
const RUN = kmeans(SETS.train.X, 2, { seed: 1 })

export default function MlKmeans() {
  const [it, setIt] = useState(1)
  const h = RUN.history[it - 1]
  const settled = it === RUN.history.length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Iteration" value={it} min={1} max={RUN.history.length} step={1} onChange={setIt} aria="k-means iteration" />
      </div>
      <MlScatter X={SETS.train.X} y={h.assign} bounds={BOUNDS.blobs}
        label={`k-means iteration ${it}. Centres at ${h.centres.map((c) => `(${c[0].toFixed(2)}, ${c[1].toFixed(2)})`).join(' and ')}.`}
        overlay={(s) => h.centres.map((c, i) => (
          <g key={i} stroke="var(--text-primary)" strokeWidth="2">
            <line x1={s.sx(c[0]) - 6} y1={s.sy(c[1]) - 6} x2={s.sx(c[0]) + 6} y2={s.sy(c[1]) + 6} />
            <line x1={s.sx(c[0]) - 6} y1={s.sy(c[1]) + 6} x2={s.sx(c[0]) + 6} y2={s.sy(c[1]) - 6} />
          </g>
        ))} />
      <p className="fig-dm-readout">
        {h.centres.map((c, i) => <span key={i}>Centre {i + 1}: <b>({c[0].toFixed(2)}, {c[1].toFixed(2)})</b></span>)}
        <span>{settled ? 'No point changed cluster: settled' : 'Still moving'}</span>
      </p>
      <SettledReadout text={`Iteration ${it}: centres ${h.centres.map((c) => `${c[0].toFixed(2)}, ${c[1].toFixed(2)}`).join(' and ')}.`} />
    </div>
  )
}
