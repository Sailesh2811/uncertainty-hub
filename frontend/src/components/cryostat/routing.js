import * as THREE from 'three'
import { STAGES } from '../../lib/cryostatStages'
import { plateTopY, plateBottomY, bundleAngle, cableR, laneOffset } from './layout'

/**
 * Where a given line physically runs.
 *
 * Split out of Wiring.jsx so more than one thing can follow the same path
 * without duplicating the rule — the harness geometry builds from it, and so
 * do the travelling control pulses, which used to fly down an invented spiral
 * straight through the plates.
 *
 * Kept out of layout.js because that file must stay importable by plain node
 * for the check script, and this one needs three.
 */

/** One point on one lane, sitting on top of plate `stageIndex`. */
export function lanePoint(bundle, lane, stageIndex, radius) {
  const a = bundleAngle(bundle)
  const off = laneOffset(lane)
  // Offset along the tangent, so a bundle is a flat ribbon of cables.
  return new THREE.Vector3(
    Math.cos(a) * radius + Math.cos(a + Math.PI / 2) * off,
    plateTopY(stageIndex) + 0.02,
    Math.sin(a) * radius + Math.sin(a + Math.PI / 2) * off,
  )
}

/**
 * The four control points for one lane crossing one inter-stage gap: a radial
 * jog across the plate top under the clamp, then a vertical drop.
 */
export function gapPoints(bundle, lane, i) {
  const jogIn = lanePoint(bundle, lane, i, cableR(i))
  const jogOut = lanePoint(bundle, lane, i, cableR(i + 1))
  const land = lanePoint(bundle, lane, i + 1, cableR(i + 1))
  const drop = jogOut.clone()
  drop.y = plateBottomY(i) - 0.02
  return [jogIn, jogOut, drop, land]
}

/** The whole run, top flange to mixing chamber, as one curve. */
export function loomCurve(bundle, lane) {
  const pts = []
  for (let i = 0; i < STAGES.length - 1; i++) {
    const [jogIn, jogOut, drop, land] = gapPoints(bundle, lane, i)
    if (i === 0) pts.push(jogIn)
    pts.push(jogOut, drop, land)
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
}
