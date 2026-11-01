import { useState } from 'react'
import {
  GRAPH_431_J, GRAPH_431_ADJ, graphDistances, shortestPath, walkSpread, jText,
} from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the supersingular 2-isogeny graph for p = 431: 37 curves (by j),
 * each joined to three others. Vertices sit on rings by their distance from
 * j = 1728 at the centre. Path mode draws a shortest path to a chosen
 * vertex. Walk mode shades each vertex by the chance a random walk of k
 * steps from 1728 ends there, and prints how far that is from uniform.
 */

const W = 300
const C = W / 2
const RING = 17

function layout() {
  const dist = graphDistances(0)
  const rings = {}
  dist.forEach((d, v) => { (rings[d] = rings[d] || []).push(v) })
  const pos = []
  Object.entries(rings).forEach(([d, vs]) => {
    vs.forEach((v, i) => {
      const r = Number(d) * RING
      const a = (2 * Math.PI * (i + 0.5 * (Number(d) % 2))) / vs.length - Math.PI / 2
      pos[v] = [C + r * Math.cos(a), C + r * Math.sin(a)]
    })
  })
  const edges = new Set()
  GRAPH_431_ADJ.forEach((ns, v) => ns.forEach((n) => { if (n !== v) edges.add(v < n ? `${v}-${n}` : `${n}-${v}`) }))
  return { pos, edges: [...edges].map((e) => e.split('-').map(Number)) }
}

const LAYOUT = layout()

export default function IsGraph() {
  const { pos, edges } = LAYOUT
  const [mode, setMode] = useState('path')
  const [target, setTarget] = useState(32)
  const [steps, setSteps] = useState(5)
  const path = mode === 'path' ? shortestPath(0, target) : []
  const onPath = new Set(path.slice(1).map((v, i) => `${Math.min(v, path[i])}-${Math.max(v, path[i])}`))
  const walk = mode === 'walk' ? walkSpread(0, steps) : null
  const maxP = walk ? Math.max(...walk.probs) : 1

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="What to show" value={mode} onChange={setMode}
          options={[{ value: 'path', label: 'Shortest path' }, { value: 'walk', label: 'Random walk' }]} />
        {mode === 'path'
          ? <OsSlider label="To vertex" value={target} min={0} max={36} step={1} onChange={setTarget} aria="Target vertex"
            show={(v) => `j = ${jText(GRAPH_431_J[v])}`} />
          : <OsSlider label="Steps k" value={steps} min={0} max={20} step={1} onChange={setSteps} aria="Walk steps" />}
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(19)} role="img"
        aria-label={mode === 'path'
          ? `The 37 vertex graph. A shortest path from j 1728 to j ${jText(GRAPH_431_J[target])} takes ${path.length - 1} steps.`
          : `The 37 vertex graph shaded by a ${steps} step random walk from j 1728; distance from uniform ${walk.tv.toFixed(3)}.`}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <circle key={d} cx={C} cy={C} r={d * RING} fill="none" stroke="var(--border)" strokeDasharray="1 3" />
        ))}
        {edges.map(([a, b]) => {
          const hot = onPath.has(`${a}-${b}`)
          return <line key={`${a}-${b}`} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]}
            stroke={hot ? 'var(--signal)' : 'var(--border-strong)'} strokeWidth={hot ? 2.2 : 0.8} />
        })}
        {pos.map(([x, y], v) => {
          const fill = walk
            ? 'var(--ch-accent)'
            : v === 0 || v === target ? 'var(--signal)' : 'var(--surface-soft)'
          const op = walk ? Math.max(0.06, walk.probs[v] / maxP) : 1
          return (
            <circle key={v} cx={x} cy={y} r={v === 0 ? 5 : 4} fill={fill} fillOpacity={op}
              stroke={walk ? 'var(--ch-accent)' : 'var(--text-secondary)'} strokeWidth="0.8" />
          )
        })}
        <text x={C} y={C - 8} fontSize="8" textAnchor="middle" fill="var(--text-primary)">1728</text>
      </svg>
      <p className="fig-dm-readout">
        {mode === 'path'
          ? <><span>Steps <b>{path.length - 1}</b></span><span>Path <b>{path.map((v) => jText(GRAPH_431_J[v])).join(' → ')}</b></span></>
          : <><span>Steps <b>{steps}</b></span><span>Distance from uniform <b>{walk.tv.toFixed(3)}</b></span></>}
      </p>
      <SettledReadout text={mode === 'path'
        ? `${path.length - 1} steps from 1728 to ${jText(GRAPH_431_J[target])}.`
        : `After ${steps} steps the walk is ${walk.tv.toFixed(3)} from uniform.`} />
    </div>
  )
}
