import { useState } from 'react'
import { SEMICONDUCTORS, taucReadings, fitTauc, withError } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import ExPlot from './ExPlot.jsx'

/**
 * Fig. - a Tauc plot finds the band gap.
 *
 * One seeded run (seed 1) of absorption readings for a direct-gap
 * semiconductor, plotted as (αE)² against photon energy E. Below the gap the
 * readings sit at zero; above it they rise in a straight line. The fitted
 * line (accent) is extended down to the energy axis, and where it meets the
 * axis is the gap (the triangle). The dashed tick is the accepted gap.
 */

const OPTIONS = Object.entries(SEMICONDUCTORS).map(([value, m]) => ({ value, label: m.label }))

export default function ExTauc() {
  const [material, setMaterial] = useState('gaas')
  const readings = taucReadings({ material, seed: 1 })
  const r = fitTauc(readings)
  const eg = SEMICONDUCTORS[material].eg
  const egText = withError(r.eg, r.egSe, { digits: 3, unit: 'eV' })
  const text = `${SEMICONDUCTORS[material].label}: the line meets the axis at ${egText}; the accepted gap is ${eg.toFixed(3)} eV, an edge near ${r.edgeNm.toFixed(0)} nm.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Semiconductor" options={OPTIONS} value={material} onChange={setMaterial} />
      </div>
      <ExPlot label={`Tauc plot. ${text}`} points={readings.map((p) => ({ x: p.ev, y: p.y }))}
        line={r.fit} extend={[r.eg, 1.8]} x0={1.2} x1={1.8} y0={0} y1={11}
        xTicks={[1.2, 1.4, 1.6, 1.8]} yTicks={[0, 5, 10]} xLabel="E, eV" yLabel="(αE)²" fmtX={(v) => v.toFixed(1)}>
        {(s) => (
          <g>
            <path d={`M${s.sx(r.eg).toFixed(1)} ${s.bottom - 1} l-3.5 -6 l7 0 z`} fill="var(--ch-accent)" />
            <line x1={s.sx(eg)} y1={s.bottom} x2={s.sx(eg)} y2={s.bottom + 5} stroke="var(--text-primary)" />
          </g>
        )}
      </ExPlot>
      <p className="fig-dm-readout">
        <span>Gap from the fit: <b>{egText}</b></span>
        <span>Accepted: <b>{eg.toFixed(3)} eV</b></span>
        <span>Edge: <b>{r.edgeNm.toFixed(0)} nm</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
