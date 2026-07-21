// Extension is explicit so plain node can import this file: scripts/check-cryostat.mjs
// asserts the clearances declared below, and it runs outside Vite's resolver.
import { STAGES } from '../../lib/cryostatStages.js'

/**
 * Geometric truth for the cryostat.
 *
 * Every position in the scene is derived from this file. That is a deliberate
 * response to how the model kept breaking: when a bolt ring or a vessel or a
 * cable landing point carried its own hand-tuned literal, changing a plate's
 * thickness or radius left that part floating a few thousandths off the
 * surface it was supposed to be bolted to. Nothing downstream should contain a
 * bare coordinate — ask here instead.
 */

export const TOP = 0
export const MXC = STAGES.length - 1

// ── Plates ──
// The top plate doubles as the vacuum chamber's top flange, so it is much
// thicker than the cooling plates and carries the OVC bolt circle.
export const plateT = (i) => (i === TOP ? 0.14 : 0.055)
export const plateHalf = (i) => plateT(i) / 2
export const plateTopY = (i) => STAGES[i].y + plateHalf(i)
export const plateBottomY = (i) => STAGES[i].y - plateHalf(i)

export const polar = (r, a, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r]

/**
 * Yaw that aligns a part with the radial frame at azimuth `a`.
 *
 * Worth spelling out, because getting it wrong is invisible on anything
 * rotationally symmetric and glaring on a box. A yaw of θ sends local +X to
 * (cos θ, 0, −sin θ) and local +Z to (sin θ, 0, cos θ). We want +X radially
 * outward — (cos a, 0, sin a) — which needs θ = −a, and that conveniently puts
 * +Z along the tangent (−sin a, 0, cos a). So a box authored as
 * [radial, vertical, tangential] just works.
 *
 * Passing the raw azimuth instead, as this model used to, is only correct
 * where a ≡ −a (mod 2π) — i.e. at 0 and 180° — and silently wrong everywhere
 * else.
 */
export const radialYaw = (a) => -a

// ── Structural columns ──
// Six per gap, at the SAME six azimuths all the way down. Staggering them per
// gap looked busier but is not how a machine is built: aligned columns carry
// load straight through and let brackets repeat.
export const STRUTS = 6
export const strutAngle = (k) => (k / STRUTS) * Math.PI * 2
export const strutR = (i) => Math.min(STAGES[i].r, STAGES[i + 1].r) * 0.84

// ── Cable looms ──
// Six bundles of nine lines. Real machines run hundreds of coax, and that
// dense thicket is most of what makes a photographed fridge look like one;
// the harness merges to three draw calls either way, so density is cheap.
//
// Bundles sit 15° off the strut columns at every azimuth — the tightest
// angular clearance in the model, which is why both live here.
export const BUNDLES = 6
export const COAX_PER_BUNDLE = 6
export const DC_PER_BUNDLE = 3
export const LANES_PER_BUNDLE = COAX_PER_BUNDLE + DC_PER_BUNDLE
export const bundleAngle = (b) => (b / BUNDLES) * Math.PI * 2 + Math.PI / 4
export const cableR = (i) => STAGES[i].r * 0.8

// Lines within one bundle sit on a chord, not a point. Coax take lanes
// 0..COAX_PER_BUNDLE-1, DC pairs take the rest — one shared numbering, so no
// two lines can be assigned the same slot.
export const BUNDLE_SPREAD = 0.032
export const laneOffset = (n) => (n - (LANES_PER_BUNDLE - 1) / 2) * BUNDLE_SPREAD
export const BUNDLE_HALF_WIDTH = Math.abs(laneOffset(0))

// ── Outer vacuum chamber ──
// Wall radius is under the top plate's 2.0 so the flange overhangs it and the
// bolt circle has something to land on — which is how the real seal works.
export const OVC_R = 1.92
export const OVC_BOTTOM = -3.05
export const FLANGE_T = 0.035

// ── Radiation shields ──
// A real machine nests three cans in here, and this figure used to draw them at
// 8–16% opacity. Even that little was too much: they are BackSide shells with
// depthWrite off, so every plate, coax run and gold vessel was being read
// through three tinted films at once. The figure exists to show the stack, so
// the stack wins and the cans are gone. Kept as an empty array rather than
// deleted — the geometry check script maps over it, and leaving the seam here
// documents what was removed.
export const SHIELDS = []

// ── Service penetrations ──
// Strut columns sit every 60° and cable bundles every 60° offset by 45°, so
// the widest clear lane repeats every 60° at 22.5°. Everything that has to
// pass through the stack is placed on that lane.
const SERVICE_LANE = (22.5 * Math.PI) / 180
export const PULSE_TUBE = { r: 1.246, a: SERVICE_LANE }
export const STILL_LINE = { r: 0.94, a: SERVICE_LANE + Math.PI }
// Top-flange furniture, on the same clear lane family, above the looms.
export const PUMP_ELBOW = { r: 1.34, a: SERVICE_LANE + (172.5 * Math.PI) / 180 }
export const VAC_PORTS = [-7.5, 112.5, 232.5].map((d) => ({ r: 1.55, a: (d * Math.PI) / 180 }))

// ── Dilution unit ──
const DOME_ANGLE = Math.PI / 2.6
export const domeDrop = (r) => r * 0.94 * (1 - Math.cos(DOME_ANGLE))

export const STILL_CAN = { from: 3, r: 0.32, h: 0.3 }

/** A hanging vessel solves for its own y so its flange meets the plate above. */
export const vesselY = ({ from, h }) => plateBottomY(from) - FLANGE_T / 2 - h / 2
export const vesselBottomY = (v) => vesselY(v) - v.h / 2
export const vesselTopY = (v) => vesselY(v) + v.h / 2

// The mixing chamber's height is solved, not chosen: its dome has to land on
// the mixing-chamber plate, because that plate *is* the bottom of the can and
// the reason the processor bolts to its underside. Picking a height by hand
// left it hanging 0.065 short.
const MXC_CAN_R = 0.4
export const MXC_CAN = {
  from: 4,
  r: MXC_CAN_R,
  h: plateBottomY(4) - FLANGE_T / 2 - domeDrop(MXC_CAN_R) - plateTopY(MXC),
}

// The dilution column runs from under the still down into the mixing chamber,
// passing through the cold plate on the way.
export const COLUMN_TOP = vesselBottomY(STILL_CAN) + 0.005
export const COLUMN_BOTTOM = vesselTopY(MXC_CAN)
export const COLUMN_R = 0.075

// ── Hardware hung under the plates, on the cable lanes ──
// One manifest, consumed by Wiring.jsx and asserted by the check script.
// `depth` is plate-underside to part centre; the script uses it to prove no
// two parts on the same lane occupy the same volume, which is exactly how the
// filters ended up swallowing the attenuators.
export const UNDER_PLATE = {
  attenuator: { stages: [1, 2, 3, 4], depth: 0.085, h: 0.11, r: 0.032 },
  amplifier: { stages: [2], depth: 0.33, h: 0.3, r: 0.085 },
  filter: { stages: [4], depth: 0.255, h: 0.19, r: 0.056 },
  // The mixing-chamber attenuator is the largest in the chain: it is the last
  // thing between the qubits and everything warmer.
  mxcAttenuator: { stages: [MXC], depth: 0.115, h: 0.17, r: 0.042 },
}

export const underPlateSpan = (part) => [-part.depth - part.h / 2, -part.depth + part.h / 2]
export const underPlateBottom = (part) => part.depth + part.h / 2

// ── Processor package stack-up ──
// Each layer's height derives from the top of the one beneath it.
export const QPU_DROP = 0.34
export const QPU_Y = STAGES[MXC].y - QPU_DROP
export const BOARD_T = 0.03
export const BOARD_TOP = BOARD_T / 2
export const GOLD_TOP = BOARD_TOP + 0.004
export const DIE_T = 0.012
export const DIE_Y = GOLD_TOP + DIE_T / 2
export const DIE_TOP = GOLD_TOP + DIE_T
export const SMA_R = 0.38
export const SMA_COUNT = 8
export const SMA_TOP = BOARD_TOP + 0.075
