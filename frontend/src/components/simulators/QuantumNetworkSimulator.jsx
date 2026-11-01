import { useState } from 'react'
import { Gauge, KeyRound, Network, SlidersHorizontal } from 'lucide-react'
import MathText from '../MathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { CHANNEL_OPTIONS, SWAP_OPTIONS, teleportFidelity } from '../chapters/figures/quantumNetworking.js'
import {
  CLASSICAL_TELEPORT_BOUND,
  MEMORY_STEPS_MS,
  PURIFY_THRESHOLD,
  QBER_LIMIT,
  repeaterChain,
} from '../../lib/quantum/repeaterChain.js'

// The quantum networking lab: one repeater chain, priced in rate and in
// fidelity with the chapter's own formulas (lib/quantum/repeaterChain.js).
//
// The previous version added a "repeater gain" to the fidelity, so every
// repeater made the pair better. The chapter's part 05 says the opposite and
// derives it: a swap of two Werner pairs gives F1 F2 + (1 - F1)(1 - F2) / 3,
// below both inputs, and only purification (which this toy model leaves out,
// and says so) climbs back. Rate is the part repeaters do improve, because
// shorter segments are heralded exponentially more often.

const DEFAULT = {
  channel: 'telecom',
  km: 200,
  repeaters: 3,
  memoryIndex: MEMORY_STEPS_MS.indexOf(1000),
  swap: 'linear',
  f0: 0.99,
}

function sci(x) {
  if (x === 0) return '0'
  if (x >= 0.1 && x < 1e4) return x.toPrecision(3)
  const exp = Math.floor(Math.log10(x))
  return `${(x / 10 ** exp).toFixed(2)}e${exp}`
}

function memoryText(ms) {
  return ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`
}

function LabCard({ icon, eyebrow, title, children }) {
  const Icon = icon
  return (
    <section className="vqa-lab-card">
      <div className="vqa-lab-card-header">
        <div className="vqa-lab-card-heading">
          <div className="vqa-lab-card-icon"><Icon size={18} aria-hidden="true" /></div>
          <div>
            {eyebrow && <p className="vqa-lab-card-eyebrow">{eyebrow}</p>}
            <h4 className="vqa-lab-card-title">{title}</h4>
          </div>
        </div>
      </div>
      <div className="vqa-lab-card-body">{children}</div>
    </section>
  )
}

function Tile({ label, value }) {
  return (
    <div className="vqa-lab-status-tile">
      <span className="vqa-lab-status-label">{label}</span>
      <strong className="vqa-lab-status-value">{value}</strong>
    </div>
  )
}

// A Werner pair of fidelity F teleports at (2F + 1)/3, which passes the
// classical 2/3 exactly when F passes 1/2, so one line decides both whether
// the pair can be purified and whether teleporting through it is worth it.
// (This used to compare F itself to 2/3 and called pairs between 1/2 and 2/3
// useless for teleportation, which they are not.)
function fidelityVerdict(f) {
  const teleported = teleportFidelity(f)
  if (f <= PURIFY_THRESHOLD) return `Below F = 1/2: purification would make this pair worse, and teleporting through it gives ${teleported.toFixed(3)}, no better than the classical ${CLASSICAL_TELEPORT_BOUND.toFixed(3)}.`
  return `Above F = 1/2: teleporting through this pair gives ${teleported.toFixed(3)}, past the classical ${CLASSICAL_TELEPORT_BOUND.toFixed(3)}, and purification could raise it further.`
}

export default function QuantumNetworkSimulator({ lesson }) {
  const [channel, setChannel] = useState(DEFAULT.channel)
  const [km, setKm] = useState(DEFAULT.km)
  const [repeaters, setRepeaters] = useState(DEFAULT.repeaters)
  const [memoryIndex, setMemoryIndex] = useState(DEFAULT.memoryIndex)
  const [swap, setSwap] = useState(DEFAULT.swap)
  const [f0, setF0] = useState(DEFAULT.f0)

  const profile = CHANNEL_OPTIONS.find((c) => c.id === channel)
  const swapOption = SWAP_OPTIONS.find((s) => s.id === swap)
  const memoryMs = MEMORY_STEPS_MS[memoryIndex]

  const chain = repeaterChain({
    km,
    repeaters,
    dbPerKm: profile.db,
    swapP: swapOption.p,
    f0,
    memoryMs,
  })
  const nodes = repeaters + 2

  const reset = () => {
    setChannel(DEFAULT.channel)
    setKm(DEFAULT.km)
    setRepeaters(DEFAULT.repeaters)
    setMemoryIndex(DEFAULT.memoryIndex)
    setSwap(DEFAULT.swap)
    setF0(DEFAULT.f0)
  }

  return (
    <div className="vqa-lab-shell qnetlab">
      <div className="section-heading">
        <p className="section-eyebrow">Quantum networking lab</p>
        <h3 className="section-title">A repeater chain, priced in rate and in fidelity</h3>
        <p className="section-subtitle text-sm md:text-base">
          Cut a fibre link into segments. Shorter segments deliver pairs far more often, and every swap that
          joins them lowers the fidelity of what arrives. Read both, then read the key the pair would give.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={SlidersHorizontal} eyebrow="Controls" title="Link and hardware">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-channel">Fibre</label>
              <select id="qnetlab-channel" className="vqa-lab-select" value={channel} onChange={(e) => setChannel(e.target.value)}>
                {CHANNEL_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.label}, {c.db} dB/km</option>)}
              </select>
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-km">Total distance: {km} km</label>
              <input id="qnetlab-km" type="range" min="20" max="1000" step="20" value={km}
                onChange={(e) => setKm(Number(e.target.value))} aria-valuetext={`${km} kilometres`} className="vqa-lab-range" />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-rep">Repeater nodes: {repeaters} ({chain.segments} segment{chain.segments === 1 ? '' : 's'})</label>
              <input id="qnetlab-rep" type="range" min="0" max="15" step="1" value={repeaters}
                onChange={(e) => setRepeaters(Number(e.target.value))} aria-valuetext={`${repeaters} repeaters`} className="vqa-lab-range" />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-f0">Fidelity of one fresh pair: F0 = {f0.toFixed(3)}</label>
              <input id="qnetlab-f0" type="range" min="0.9" max="0.999" step="0.001" value={f0}
                onChange={(e) => setF0(Number(e.target.value))} aria-valuetext={`F0 ${f0.toFixed(3)}`} className="vqa-lab-range" />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-mem">Memory coherence time: {memoryText(memoryMs)}</label>
              <input id="qnetlab-mem" type="range" min="0" max={MEMORY_STEPS_MS.length - 1} step="1" value={memoryIndex}
                onChange={(e) => setMemoryIndex(Number(e.target.value))} aria-valuetext={memoryText(memoryMs)} className="vqa-lab-range" />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="qnetlab-swap">Bell measurement at each node</label>
              <select id="qnetlab-swap" className="vqa-lab-select" value={swap} onChange={(e) => setSwap(e.target.value)}>
                {SWAP_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <button type="button" className="btn-secondary btn-sm" onClick={reset}>Reset</button>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard icon={Network} eyebrow="1. Rate" title="Pairs delivered end to end">
            <div className="qnet-route" style={{ '--qnet-nodes': nodes }} aria-hidden="true">
              {Array.from({ length: nodes }, (_, i) => {
                const end = i === 0 || i === nodes - 1
                const label = i === 0 ? 'Alice' : i === nodes - 1 ? 'Bob' : `R${i}`
                return (
                  <div key={label} className="qnet-node-wrap">
                    <div className="qnet-node" data-endpoint={end} data-active="true">{label}</div>
                    {i < nodes - 1 && <span className="qnet-link" data-active="true" />}
                  </div>
                )
              })}
            </div>
            <div className="vqa-lab-status-grid">
              <Tile label="Segment length" value={`${chain.segmentKm.toFixed(1)} km`} />
              <Tile label="Segment loss" value={`${chain.segmentLossDb.toFixed(1)} dB`} />
              <Tile label="Pairs per second" value={sci(chain.pairRate)} />
            </div>
            <p className="vqa-lab-card-copy">
              Each segment is heralded on its own and the chain waits for the slowest, then {chain.segments - 1} swap
              {chain.segments - 1 === 1 ? '' : 's'} must each succeed with probability {swapOption.p}. More segments
              shorten the exponent in the loss; with a swap below 1, each extra node also multiplies in another
              factor of {swapOption.p}, so the rate has a best number of segments.
            </p>
          </LabCard>

          <LabCard icon={Gauge} eyebrow="2. Fidelity" title="Every swap lowers it">
            <MathText value="F' = F_1F_2 + \frac{(1-F_1)(1-F_2)}{3}" display />
            <p className="vqa-lab-card-copy">
              A pair waits about {sci(chain.waitSeconds * 1000)} ms in memory for the slowest segment, which relaxes
              it from F0 = {f0.toFixed(3)} to {chain.linkFidelity.toFixed(3)} before any swap. Two effects pull against
              each other: more repeaters mean shorter segments and a shorter wait, which raises each link&apos;s
              fidelity, and more swaps, each of which lowers it. With a long memory the swaps win.
            </p>
            <div className="qnetlab-trace" role="img" aria-label={`Fidelity after each swap: ${chain.trace.map((f) => f.toFixed(3)).join(', ')}`}>
              {chain.trace.map((f, i) => (
                <div key={i} className="qnetlab-trace-col">
                  <span className="qnetlab-trace-bar" style={{ height: `${Math.max(2, ((f - 0.25) / 0.75) * 100)}%` }} data-low={f <= PURIFY_THRESHOLD} />
                  <small>{i === 0 ? 'link' : `${i}`}</small>
                </div>
              ))}
            </div>
            <p className="qnetlab-axis">Swaps performed, left to right. The bar runs from F = 1/4 (empty) to F = 1 (full).</p>
            <div className="vqa-lab-status-grid">
              <Tile label="End to end fidelity" value={chain.fidelity.toFixed(3)} />
              <Tile label="QBER, 2(1 - F)/3" value={`${(chain.qber * 100).toFixed(2)}%`} />
            </div>
            <p className={`qnetlab-verdict${chain.usable ? '' : ' is-warn'}`}>{fidelityVerdict(chain.fidelity)}</p>
          </LabCard>

          <LabCard icon={KeyRound} eyebrow="3. Key" title="Secret key from these pairs">
            <MathText value="r = 1 - 2h(Q)" display />
            <div className="vqa-lab-status-grid">
              <Tile label="Secret fraction r" value={chain.fraction.toFixed(3)} />
              <Tile label="Key rate" value={`${sci(chain.keyRate)} bits/s`} />
              <Tile label="Repeaterless bound" value={`${sci(chain.repeaterless)} bits/s`} />
            </div>
            <p className={`qnetlab-verdict${chain.secure ? '' : ' is-warn'}`}>
              {chain.secure
                ? chain.beatsBound
                  ? 'Positive key, and above what any link with no repeater could deliver at this distance with a 10 GHz source.'
                  : 'Positive key, but below the repeaterless bound: at this distance a direct link with a fast source would do better.'
                : `QBER is above ${Math.round(QBER_LIMIT * 100)}%, so 1 - 2h(Q) is clamped at 0 and no secret key is left.`}
            </p>
          </LabCard>
        </div>
      </div>

      <p className="qnetlab-note">
        A toy model. Pairs are Werner states, memories depolarise exponentially, the rate is the chapter&apos;s
        wait-for-the-slowest model and half the pairs survive basis sifting. It ignores purification (which
        trades pairs for fidelity, and only works above F = 1/2), multiplexing over many memories per node, the
        classical delay of the swap outcome, and detector dark counts.
      </p>

      <SettledReadout
        text={`${km} km, ${repeaters} repeaters: ${sci(chain.pairRate)} pairs per second, fidelity ${chain.fidelity.toFixed(3)}, QBER ${(chain.qber * 100).toFixed(1)} percent, key rate ${sci(chain.keyRate)} bits per second.`}
      />
    </div>
  )
}
