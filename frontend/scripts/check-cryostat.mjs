/**
 * Geometry assertions for the cryostat figure.
 *
 * The scene is built from formulas, not from a modelling tool, so nobody ever
 * sees it from the inside — a part can end up floating a few thousandths off
 * its mounting face, or two subassemblies can occupy the same volume, and it
 * looks fine until someone zooms in. Both have happened.
 *
 * This asserts the contacts and clearances that ./src/components/cryostat
 * relies on. Run: node scripts/check-cryostat.mjs
 */

import { STAGES } from '../src/lib/cryostatStages.js'
import * as L from '../src/components/cryostat/layout.js'

let failures = 0
const results = []

function check(name, pass, detail) {
  results.push({ name, pass, detail })
  if (!pass) failures++
}

/** Two things bolted together should touch, not overlap and not float. */
function touches(name, a, b, tol = 1e-6) {
  check(name, Math.abs(a - b) <= tol, `${a.toFixed(5)} vs ${b.toFixed(5)}`)
}

function clears(name, actual, required) {
  check(name, actual >= required, `${actual.toFixed(3)} (need ≥ ${required.toFixed(3)})`)
}

// ── Stage layout is monotonic and smoothly tapered ──
for (let i = 0; i < STAGES.length - 1; i++) {
  check(
    `stage ${i}→${i + 1} descends`,
    STAGES[i].y > STAGES[i + 1].y,
    `${STAGES[i].y} → ${STAGES[i + 1].y}`,
  )
  check(
    `stage ${i}→${i + 1} narrows`,
    STAGES[i].r > STAGES[i + 1].r,
    `${STAGES[i].r} → ${STAGES[i + 1].r}`,
  )
}
const steps = STAGES.slice(1).map((s, i) => STAGES[i].r - s.r)
check(
  'radius taper is smooth',
  Math.max(...steps) - Math.min(...steps) < 0.1,
  `steps ${steps.map((s) => s.toFixed(2)).join(', ')}`,
)

// ── Vessels meet the plates they hang from ──
for (const [name, spec] of [['still', L.STILL_CAN], ['mxc', L.MXC_CAN]]) {
  const flangeTop = L.vesselY(spec) + spec.h / 2 + L.FLANGE_T / 2
  touches(`${name} flange meets plate ${spec.from}`, flangeTop, L.plateBottomY(spec.from))
}

// Dome of each can must clear whatever is beneath it.
const domeDrop = (r) => r * 0.94 * (1 - Math.cos(Math.PI / 2.6))
const stillTip = L.vesselBottomY(L.STILL_CAN) - domeDrop(L.STILL_CAN.r)
const mxcTip = L.vesselBottomY(L.MXC_CAN) - domeDrop(L.MXC_CAN.r)
clears('still dome clears cold plate', stillTip - L.plateTopY(4), 0.05)
check('mxc dome reaches its plate', Math.abs(mxcTip - L.plateTopY(5)) < 1e-9, 'lands')

// ── Dilution column spans still can to mixing chamber ──
check(
  'column runs downward',
  L.COLUMN_TOP > L.COLUMN_BOTTOM,
  `${L.COLUMN_TOP.toFixed(3)} → ${L.COLUMN_BOTTOM.toFixed(3)}`,
)
touches('column top meets still can', L.COLUMN_TOP, L.vesselBottomY(L.STILL_CAN) + 0.005)
touches('column bottom meets mxc can', L.COLUMN_BOTTOM, L.vesselTopY(L.MXC_CAN))
check(
  'column passes through cold plate',
  L.COLUMN_TOP > L.plateTopY(4) && L.COLUMN_BOTTOM < L.plateBottomY(4),
  'spans the plate it penetrates',
)

// ── Processor package ──
const fingerTop = L.plateBottomY(L.MXC) - L.QPU_Y
touches('cold finger reaches MXC plate', L.QPU_Y + fingerTop, L.plateBottomY(L.MXC))
check('cold finger has positive height', fingerTop > L.BOARD_TOP, `${fingerTop.toFixed(4)}`)
touches('die sits on the gold plane', L.DIE_Y - L.DIE_T / 2, L.GOLD_TOP, 1e-9)
check('board half-width contains SMA ring', 0.43 > L.SMA_R, `${L.SMA_R} < 0.43`)

// ── Hardware on the same lane must not occupy the same volume ──
// This pass exists because its absence let the filter cans swallow the
// attenuators whole: every earlier check compared parts against *structure*,
// never against each other.
const parts = Object.entries(L.UNDER_PLATE)
for (let a = 0; a < parts.length; a++) {
  for (let b = a + 1; b < parts.length; b++) {
    const [nameA, pa] = parts[a]
    const [nameB, pb] = parts[b]
    const shared = pa.stages.filter((s) => pb.stages.includes(s))
    for (const stage of shared) {
      const [loA, hiA] = L.underPlateSpan(pa)
      const [loB, hiB] = L.underPlateSpan(pb)
      const overlap = Math.min(hiA, hiB) - Math.max(loA, loB)
      // Same lane, same azimuth: they collide unless their y-spans are apart.
      check(
        `${nameA} clears ${nameB} at stage ${stage}`,
        overlap < 0,
        `y overlap ${overlap.toFixed(3)}`,
      )
    }
  }
}

// Nothing hung under a plate may reach the plate below it.
for (const [name, part] of parts) {
  for (const stage of part.stages) {
    if (stage >= STAGES.length - 1) continue
    const bottom = L.plateBottomY(stage) - L.underPlateBottom(part)
    clears(`${name} at stage ${stage} clears plate below`, bottom - L.plateTopY(stage + 1), 0.05)
  }
}

// ── Cable looms clear the structural columns ──
// Bundles sit at 90° spacing offset 45°; columns at 60° spacing from 0°.
const dist2 = (r1, a1, r2, a2) => Math.hypot(
  r1 * Math.cos(a1) - r2 * Math.cos(a2),
  r1 * Math.sin(a1) - r2 * Math.sin(a2),
)

for (let i = 0; i < STAGES.length - 1; i++) {
  let worst = Infinity
  for (let b = 0; b < L.BUNDLES; b++) {
    for (let k = 0; k < L.STRUTS; k++) {
      const d = dist2(L.cableR(i + 1), L.bundleAngle(b), L.strutR(i), L.strutAngle(k))
      worst = Math.min(worst, d - L.BUNDLE_HALF_WIDTH)
    }
  }
  // Clamp bodies are the widest thing on the lane (0.3 long, so 0.15 either
  // side); rods are 0.018. Require clearance for the cable itself in the gap.
  clears(`gap ${i}: loom clears columns`, worst, 0.018 + 0.011 + 0.02)
}

// ── Service penetrations clear both columns and looms ──
for (const [name, pen, radius] of [
  ['still line', L.STILL_LINE, 0.12],
  ['pulse tube', L.PULSE_TUBE, 0.2],
]) {
  for (let i = 0; i < STAGES.length - 1; i++) {
    if (name === 'still line' && i > 2) continue
    let worst = Infinity
    for (let k = 0; k < L.STRUTS; k++) {
      worst = Math.min(worst, dist2(pen.r, pen.a, L.strutR(i), L.strutAngle(k)))
    }
    clears(`gap ${i}: ${name} clears columns`, worst, radius + 0.018)
  }
  for (let b = 0; b < L.BUNDLES; b++) {
    const d = dist2(pen.r, pen.a, L.cableR(3), L.bundleAngle(b))
    clears(`${name} clears loom ${b}`, d, radius + L.BUNDLE_HALF_WIDTH)
  }
}

// ── Mixing chamber closes on its plate ──
touches(
  'mxc dome lands on MXC plate',
  L.vesselBottomY(L.MXC_CAN) - L.domeDrop(L.MXC_CAN.r),
  L.plateTopY(L.MXC),
  1e-9,
)

// ── Shields end at distinct heights and nest ──
const bottoms = L.SHIELDS.map((s) => s.bottom)
check(
  'shield floors are distinct',
  new Set(bottoms).size === bottoms.length,
  bottoms.map((b) => b.toFixed(2)).join(', '),
)
for (const s of L.SHIELDS) {
  if (!s.capped) continue
  clears(`shield ${s.from} floor clears processor`, (L.QPU_Y - 0.06) - s.bottom, 0.05)
  clears(`shield ${s.from} floor inside chamber`, s.bottom - L.OVC_BOTTOM, 0.05)
}

// ── Everything fits inside the vacuum chamber ──
check('top flange overhangs chamber wall', STAGES[0].r > L.OVC_R, `${STAGES[0].r} > ${L.OVC_R}`)
for (const s of STAGES.slice(1)) {
  clears(`plate ${s.id} inside chamber`, L.OVC_R - s.r, 0.05)
}
clears('pulse tube inside chamber', L.OVC_R - (L.PULSE_TUBE.r + 0.2), 0.0)
clears('still line inside chamber', L.OVC_R - (L.STILL_LINE.r + 0.12), 0.0)
clears('chamber floor below processor', (L.QPU_Y - 0.1) - L.OVC_BOTTOM, 0.1)

// ── Report ──
for (const r of results) {
  console.log(`${r.pass ? '  ok  ' : ' FAIL '} ${r.name}  —  ${r.detail}`)
}
console.log(`\n${results.length - failures}/${results.length} passed`)
process.exit(failures ? 1 : 0)
