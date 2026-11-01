import { useState } from 'react'
import { channelsIn, gridChannel, spacingNm, bandOf } from '../../../lib/comm/links.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { num } from './olShared.js'

/**
 * Fig. - the ITU DWDM grid in the C band.
 *
 * Channels sit at 193.1 THz + n × spacing (ITU-T G.694.1). The ruler runs
 * across the C band, 1530 to 1565 nm, with one tick per channel; the chosen
 * channel n is marked. At 100 GHz the band holds 44 channels, about 0.8 nm
 * apart; at 50 GHz, 87; at 12.5 GHz, 351.
 */

const W = 300
const H = 90
const L = 16
const R = 284
const LO = 1530
const HI = 1565
// Long wavelength on the left, so frequency (and n) rises to the right.
const sx = (nm) => L + ((R - L) * (HI - nm)) / (HI - LO)

export default function OlGrid() {
  const [spacing, setSpacing] = useState(100)
  const [n, setN] = useState(0)
  const chans = channelsIn(LO, HI, spacing)
  const nMin = chans[0].n
  const nMax = chans[chans.length - 1].n
  const nn = Math.min(nMax, Math.max(nMin, n))
  const ch = gridChannel(nn, spacing)
  const band = bandOf(ch.nm)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Spacing" value={spacing} onChange={setSpacing}
          options={[100, 50, 12.5].map((v) => ({ value: v, label: `${v} GHz` }))} />
        <OsSlider label="n" value={nn} min={nMin} max={nMax} step={1} onChange={setN} aria="Channel number" show={(v) => String(v)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Channel ${nn} at ${num(ch.THz, 4)} terahertz, ${num(ch.nm, 2)} nanometres. The C band holds ${chans.length} channels at ${spacing} gigahertz spacing.`}>
        <line x1={L} y1={50} x2={R} y2={50} stroke="var(--border-strong)" />
        {chans.map((c) => (
          <line key={c.n} x1={sx(c.nm)} y1={c.n === 0 ? 34 : 42} x2={sx(c.nm)} y2={50}
            stroke={c.n === 0 ? 'var(--text-primary)' : 'var(--ch-accent)'} strokeWidth={spacing === 12.5 ? 0.4 : 1} />
        ))}
        <text x={sx(gridChannel(0).nm)} y={30} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">193.1 THz</text>
        <line x1={sx(ch.nm)} y1={22} x2={sx(ch.nm)} y2={56} stroke="var(--signal)" strokeWidth="1.5" />
        {[1565, 1555, 1545, 1535].map((t) => (
          <text key={t} x={sx(t)} y={66} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={R} y={80} fontSize="8" textAnchor="end" fill="var(--text-secondary)">wavelength (nm), C band</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Frequency: <b>{num(ch.THz, 4)} THz</b></span>
        <span>Wavelength: <b>{num(ch.nm, 2)} nm</b></span>
        <span>Band: <b>{band ? band.key : 'none'}</b></span>
        <span>Channels in C: <b>{chans.length}</b></span>
        <span>Spacing: <b>{num(spacingNm(spacing, 1550), 3)} nm</b></span>
      </p>
    </div>
  )
}
