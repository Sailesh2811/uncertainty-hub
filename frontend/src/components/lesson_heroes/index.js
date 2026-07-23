import { lazy, Suspense, createElement } from 'react'

/**
 * Animated, anime.js-driven lesson heroes, keyed by lesson id.
 *
 * A lesson listed here renders its interactive hero inline (so anime.js can
 * reach the SVG DOM) instead of the static /public/*-hero.svg <img>. Lessons
 * not listed fall back to the image, so this can grow one lesson at a time.
 *
 * Lazy so anime.js is only fetched on lessons that actually use it.
 */
const HEROES = {
  qubits_states: lazy(() => import('./QubitHero.jsx')),
  single_gates: lazy(() => import('./SingleGatesHero.jsx')),
  measurement: lazy(() => import('./MeasurementHero.jsx')),
  superposition: lazy(() => import('./SuperpositionHero.jsx')),
  entanglement: lazy(() => import('./EntanglementHero.jsx')),
}

export function hasLessonHero(id) {
  return Boolean(HEROES[id])
}

/**
 * Renders the animated hero for `id` if one exists, falling back to the static
 * lesson image otherwise (and while the lazy chunk loads). Declared here as a
 * stable module-level component so callers never create a component in render.
 */
export function LessonHero({ id, image, title }) {
  const Hero = HEROES[id]
  const fallback = image ? createElement('img', { src: image, alt: title }) : null
  if (!Hero) return fallback
  return createElement(Suspense, { fallback }, createElement(Hero))
}
