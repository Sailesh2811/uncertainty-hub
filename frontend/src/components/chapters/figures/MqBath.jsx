import { useState } from 'react'
import { bathFromMHz, combRate, exactDecay, lindbladDecay } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import MqBathPlot from './MqBathPlot.jsx'

/**
 * Fig. - the exactly solvable emitter and bath. One excited two-level system
 * and N modes 50 MHz apart, each coupled at g. The exact P(e) (accent) next
 * to the Lindblad prediction e^(−Γt) (dashed); dotted lines at the revival
 * times 20 and 40 ns; the cyan dot is the read time.
 */

export default function MqBath() {
  const [N, setN] = useState(41)
  const [gMHz, setG] = useState(10)
  const [t, setT] = useState(10)
  const model = bathFromMHz({ N, gMHz, spacingMHz: 50 })
  const gamma = combRate(model.g, model.spacing)
  const exact = exactDecay([t], model)[0]
  const markov = lindbladDecay(t, model)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Modes N" value={N} min={1} max={81} step={2} onChange={setN} aria="Number of bath modes" />
        <OsSlider label="g/2π (MHz)" value={gMHz} min={2} max={15} step={1} onChange={setG} aria="Coupling to each mode in megahertz" />
        <OsSlider label="Read at t (ns)" value={t} min={0} max={60} step={1} onChange={setT} aria="Read time in nanoseconds" />
      </div>
      <MqBathPlot model={model} tRead={t}
        label={`Excited population against time for ${N} modes coupled at ${gMHz} megahertz. At ${t} nanoseconds the exact value is ${exact.toFixed(3)} and the Lindblad value ${markov.toFixed(3)}.`} />
      <p className="fig-dm-readout">
        <span>Γ: <b>{gamma.toFixed(4)} per ns</b></span>
        <span>Exact P(e): <b>{exact.toFixed(3)}</b></span>
        <span>Lindblad: <b>{markov.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${N} modes, ${gMHz} megahertz, ${t} nanoseconds: exact ${exact.toFixed(3)}, Lindblad ${markov.toFixed(3)}.`} />
    </div>
  )
}
