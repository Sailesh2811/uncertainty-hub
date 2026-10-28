import { useCallback, useRef } from 'react'

/* Geometry and the pointer drag shared by the Cx figures and ComplexLab. */

export const SIZE = 240
const PAD = 18

export function planeScale(R) {
  const u = (SIZE / 2 - PAD) / R
  return {
    u,
    x: (re) => SIZE / 2 + re * u,
    y: (im) => SIZE / 2 - im * u,
  }
}

/**
 * Pointer drag on an SVG plane. `onPoint({ re, im })` gets the plane point
 * under the pointer on press and while it moves.
 */
export function useCxDrag(R, onPoint) {
  const ref = useRef(null)
  const active = useRef(false)

  const report = useCallback((e) => {
    const svg = ref.current
    if (!svg) return
    const box = svg.getBoundingClientRect()
    if (!box.width || !box.height) return
    const { x, u } = planeScale(R)
    const sx = ((e.clientX - box.left) / box.width) * SIZE
    const sy = ((e.clientY - box.top) / box.height) * SIZE
    const re = (sx - x(0)) / u
    const im = (SIZE / 2 - sy) / u
    onPoint({ re: Math.max(-R, Math.min(R, re)), im: Math.max(-R, Math.min(R, im)) })
  }, [R, onPoint])

  const handlers = {
    onPointerDown: (e) => {
      active.current = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
      report(e)
    },
    onPointerMove: (e) => { if (active.current) report(e) },
    onPointerUp: () => { active.current = false },
    onPointerCancel: () => { active.current = false },
  }
  return { ref, handlers }
}

export const snap = (v, step) => Math.round(v / step) * step

export const svgStyle = (maxWidth = '17rem', drag = false) => ({
  maxWidth,
  display: 'block',
  marginInline: 'auto',
  touchAction: drag ? 'none' : undefined,
  cursor: drag ? 'crosshair' : undefined,
})
