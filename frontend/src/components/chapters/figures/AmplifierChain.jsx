import { useState } from 'react'
import { addedNoisePhotons, readoutError, readoutSnr } from './cryoMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Reading a few photons through fifty kelvin of noise.
 *
 * The readout tone that leaves the chip is a handful of microwave photons.
 * It must be amplified before anything at room temperature can see it, and
 * the first amplifier decides everything: whatever noise it adds is
 * amplified with the signal by every stage after. A cryogenic transistor
 * amplifier at 4 K adds a few kelvin, several photons' worth. A parametric
 * amplifier at the mixing chamber adds half a photon, the quantum limit.
 * The reader toggles it and watches the readout error at a microsecond.
 */
const CHAIN = [
  { key: 'jpa', label: 'Parametric amp, 15 mK', gain: 20, tNoise: null, note: 'quantum limited: ½ photon' },
  { key: 'hemt', label: 'HEMT, 4 K', gain: 40, tNoise: 2, note: 'about 2 K of noise' },
  { key: 'room', label: 'Room temperature amps', gain: 40, tNoise: 100, note: '~100 K, but after 60 dB it hardly matters' },
]

export default function AmplifierChain() {
  const [paramp, setParamp] = useState(true)
  const [tau, setTau] = useState(1)
  const [nProbe, setNProbe] = useState(5)
  const f = 7, kappa = 1, eta = 0.3
  // Noise referred to the input: the first amplifier's added photons, plus each later stage divided by the gain before it.
  let gainSoFar = 1, nAdd = 0
  for (const s of CHAIN) {
    if (s.key === 'jpa' && !paramp) continue
    const n = s.tNoise == null ? 0.5 : addedNoisePhotons(s.tNoise, f)
    nAdd += n / gainSoFar
    gainSoFar *= 10 ** (s.gain / 10)
  }
  const snr = readoutSnr(nProbe, kappa, tau, eta, nAdd)
  const err = readoutError(snr)
  const errText = err < 1e-4 ? '<0.01%' : `${(err * 100).toFixed(err < 0.01 ? 2 : 1)}%`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', padding: '6px 10px', borderRadius: 8, background: 'rgba(var(--accent-rgb),0.08)', border: '1px solid var(--border)', fontSize: 12 }}><span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Chip: {nProbe} probe photons leave the resonator</span><span className="font-mono" style={{ color: 'var(--text-muted)' }}>{f} GHz</span></div>
        {CHAIN.map((s) => {
          const off = s.key === 'jpa' && !paramp
          return (
            <div key={s.key} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, padding: '6px 10px', borderRadius: 8, background: 'var(--surface-soft)', border: `1px solid ${off ? 'var(--border)' : 'var(--border-strong)'}`, opacity: off ? 0.4 : 1, fontSize: 12 }}>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{s.label} <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>· {off ? 'not fitted' : s.note}</span></span>
              <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>+{s.gain} dB</span>
              <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{s.tNoise == null ? '0.5' : addedNoisePhotons(s.tNoise, f).toFixed(1)} photons added</span>
            </div>
          )
        })}
      </div>
      <div className="lab-grid" data-min="narrow">
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}><input type="checkbox" checked={paramp} onChange={(e) => setParamp(e.target.checked)} /> Parametric amplifier at the mixing chamber</label>
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}><span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Integration time τ</span><span className="font-mono">{tau.toFixed(1)} µs</span></span><input type="range" min={0.2} max={5} step={0.1} value={tau} onChange={(e) => setTau(Number(e.target.value))} aria-label="Integration time tau" aria-valuetext={`tau ${tau.toFixed(1)} microseconds`} style={{ width: '100%', accentColor: 'var(--accent)' }} /></label>
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}><span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Probe photons n̄</span><span className="font-mono">{nProbe}</span></span><input type="range" min={1} max={20} step={1} value={nProbe} onChange={(e) => setNProbe(Number(e.target.value))} aria-label="Probe photon number" aria-valuetext={`${nProbe} probe photons`} style={{ width: '100%', accentColor: 'var(--accent)' }} /></label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <div className="value-card"><span className="value-label">Noise referred to the chip</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>{nAdd.toFixed(2)} photons</p></div>
        <div className="value-card"><span className="value-label">Signal to noise</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>{snr.toFixed(2)}</p></div>
        <div className="value-card"><span className="value-label">Readout error</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 800, color: err < 0.02 ? 'var(--accent-strong)' : 'var(--danger)' }}>{errText}</p></div>
      </div>
      <SettledReadout text={`Noise ${nAdd.toFixed(2)} photons, signal to noise ${snr.toFixed(2)}, readout error ${errText.replace('<', 'below ')}`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Whatever the first amplifier adds is carried by every stage after it; whatever the later stages add is divided by the gain before them. Fitting the half photon parametric amplifier in front of the six photon HEMT is the difference between a readout you can use in a microsecond and one you cannot. More probe photons help too, until they start flipping the qubit they are meant to read.
      </p>
    </div>
  )
}
