import { useEffect, useMemo, useState } from 'react'

/**
 * CoverScene — the backdrop behind the overview's cover copy.
 *
 * The atom is drawn the way the subject actually works: not a particle on a
 * wire, but a probability cloud. Three orbital lobes of turbulence-torn fog
 * carry a stipple of sample points — each dot a place the electron might be
 * found, fading in and out on its own clock, so the eye never settles on
 * "the" position. The bright point on each orbit is only the likeliest
 * place, and it breathes rather than sits still.
 *
 * Around it: a wireframe Bloch sphere, a constellation of linked states, and
 * a dot mesh for amplitude. Everything is stroked in one CSS-supplied ink so
 * the scene inverts with the theme instead of carrying two palettes.
 *
 * The geometry is seeded, not random: the same page renders the same sky on
 * every load, which matters when it sits behind a headline.
 */

// A tiny deterministic generator. Math.random would redraw the sky on every
// mount — including on a re-render — which reads as a flicker behind text.
function mulberry32(seed) {
  return function next() {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VIEW_W = 1600
const VIEW_H = 900

// Sample points per orbit. This is the scene's main cost — each one carries
// two running animations — so it is stated once, here, as the first dial to
// turn if the hero ever needs to get cheaper.
const SAMPLES_PER_ORBIT = 74

// Bohr radius in scene units. The density peaks at 2a, which is where the
// bright patch on each orbit sits.
const BOHR_SCENE = 84

// The atom's three orbits: a rotation, and the ellipse the cloud gathers on.
const ORBITS = [
  { angle: 0, rx: 342, ry: 134 },
  { angle: 60, rx: 342, ry: 134 },
  { angle: 120, rx: 342, ry: 134 },
]

function buildScene() {
  const rnd = mulberry32(0x51ca)

  // ── Probability stipple, one field per orbit ──
  // These are not decorative dots scattered near an ellipse. Each is drawn
  // from the real hydrogen 2p density by rejection sampling: with the lobe
  // axis along x,
  //
  //     |psi_2p|^2  proportional to  r^2 e^(-r/a) cos^2(theta),   cos(theta) = x / r
  //
  // which is why the cloud is two lobes pinched at the nucleus and thins the
  // way it does — the shape is the physics, not a drawing of it. `a` is the
  // Bohr radius in scene units; the density peaks at r = 2a and is spent by
  // about 5a, which is what sets the cloud's extent.
  const BOHR = BOHR_SCENE
  const REACH = 5.4 * BOHR

  const density = (x, y) => {
    const r = Math.hypot(x, y)
    if (r < 1e-6) return 0
    return r * r * Math.exp(-r / BOHR) * ((x * x) / (r * r))
  }
  const peak = density(2 * BOHR, 0)

  const clouds = ORBITS.map(() => {
    const dots = []
    let guard = 0
    while (dots.length < SAMPLES_PER_ORBIT && guard < SAMPLES_PER_ORBIT * 400) {
      guard += 1
      const x = (rnd() * 2 - 1) * REACH
      // The orbit ellipse is flatter than it is wide, and so is the slice of
      // the orbital we are looking at.
      const y = (rnd() * 2 - 1) * REACH * 0.52
      if (density(x, y) / peak <= rnd()) continue
      dots.push({
        x,
        y,
        r: 1.1 + rnd() * 2.2,
        dim: 0.45 + rnd() * 0.55,
        // Each dot keeps two clocks — one for brightness, one for its wander
        // — at unrelated periods, so the field never resolves into a pattern.
        delay: -(rnd() * 9).toFixed(2),
        dur: (5 + rnd() * 7).toFixed(2),
        driftDelay: -(rnd() * 14).toFixed(2),
        driftDur: (9 + rnd() * 11).toFixed(2),
        dx: (rnd() * 2 - 1).toFixed(2) * 9,
        dy: (rnd() * 2 - 1).toFixed(2) * 7,
      })
    }
    return dots
  })

  // ── Constellation: states scattered over the right third, joined to the
  //    neighbours they are close enough to interact with.
  const stars = []
  while (stars.length < 34) {
    const x = 1010 + rnd() * 570
    const y = 60 + rnd() * 700
    // The sphere keeps its own space: stars drawn over the wireframe turn it
    // into a scribble.
    if (Math.hypot(x - 1300, y - 190) < 165) continue
    stars.push({
      x,
      y,
      r: 1.6 + rnd() * 2.6,
      dim: 0.35 + rnd() * 0.65,
      delay: -(rnd() * 8).toFixed(2),
      dur: (6 + rnd() * 8).toFixed(2),
    })
  }

  const links = []
  for (let i = 0; i < stars.length; i += 1) {
    for (let j = i + 1; j < stars.length; j += 1) {
      const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y)
      if (d < 190) links.push({ a: stars[i], b: stars[j], dim: 1 - d / 190 })
    }
  }

  // ── Amplitude mesh along the bottom edge: rows of dots riding two summed
  //    sines, each row a little further "back" and a little fainter.
  const rows = []
  for (let r = 0; r < 7; r += 1) {
    const dots = []
    const depth = r / 6
    const baseY = VIEW_H - 30 - r * 26
    for (let c = 0; c <= 44; c += 1) {
      const t = c / 44
      const y =
        baseY -
        Math.sin(t * Math.PI * 2.1 + r * 0.42) * (34 - r * 3) -
        Math.sin(t * Math.PI * 4.7 + r * 0.9) * (11 - r)
      dots.push({ x: t * VIEW_W, y, r: 1.9 - depth * 0.9, dim: (1 - depth) * 0.9 })
    }
    rows.push(dots)
  }

  return { clouds, stars, links, rows }
}

/**
 * The nucleus boil is a SMIL <animate>, and CSS cannot switch SMIL off — the
 * prefers-reduced-motion block in About.css silences every other animation in
 * this scene but would leave that one running for exactly the people who
 * asked for stillness. So the element is rendered conditionally instead, and
 * the query is subscribed to rather than read once: the setting can change
 * while the page is open.
 */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  return reduced
}

// Latitudes and longitudes of the wireframe sphere, as ellipse radii.
const SPHERE_R = 118
const LATITUDES = [0.34, 0.66, 0.9]
const LONGITUDES = [0.26, 0.58, 0.85]

export default function CoverScene() {
  const { clouds, stars, links, rows } = useMemo(() => buildScene(), [])
  const reducedMotion = usePrefersReducedMotion()

  return (
    <div className="cover-scene" aria-hidden="true">
      {/* xMin, not xMid: the atom is the subject and lives at x=210, so
          cropping has to eat into the right of the scene rather than both
          sides. Centre-anchoring moved the atom by a different amount at
          every window size, which is what made its distance from the copy
          look arbitrary. */}
      <svg
        className="cover-scene-svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMinYMid slice"
        focusable="false"
      >
        <defs>
          <radialGradient id="cs-nucleus">
            <stop offset="0%" stopColor="var(--scene-core)" stopOpacity="1" />
            <stop offset="45%" stopColor="var(--scene-core)" stopOpacity="0.8" />
            <stop offset="100%" stopColor="var(--scene-core)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cs-halo">
            <stop offset="0%" stopColor="var(--scene-glow)" stopOpacity="0.5" />
            <stop offset="55%" stopColor="var(--scene-glow)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--scene-glow)" stopOpacity="0" />
          </radialGradient>

          {/* A lobe starts as a plain stroked ring; this tears it into fog —
              fractal noise displaces the edge into wisps and the blur softens
              what is left. The noise is deliberately static: regenerating
              turbulence over an area this size every frame is the most
              expensive thing that could run on the page, and the fog already
              moves because the orbit carrying it turns. The filter region is
              padded past the source box because displacement pushes pixels
              outside it. */}
          <filter id="cs-fog" x="-30%" y="-55%" width="160%" height="210%">
            <feTurbulence type="fractalNoise" baseFrequency="0.0125" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="64"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feGaussianBlur stdDeviation="11" />
          </filter>

          {/* Same idea, gentler, for the nucleus: a core that boils slightly
              instead of sitting as a clean disc. */}
          <filter id="cs-core-fog" x="-70%" y="-70%" width="240%" height="240%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n">
              {!reducedMotion && (
                <animate
                  attributeName="baseFrequency"
                  dur="19s"
                  values="0.035;0.055;0.035"
                  repeatCount="indefinite"
                />
              )}
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="2" />
          </filter>
        </defs>

        {/* ── Atom, left, running off the edge of the frame ── */}
        <g className="cs-atom" transform="translate(370 450)">
          <circle className="cs-halo" r="350" fill="url(#cs-halo)" />

          {ORBITS.map((orbit, i) => (
            <g key={orbit.angle} className={`cs-orbit cs-orbit--${i}`} transform={`rotate(${orbit.angle})`}>
              {/* The fog: where the electron probably is. The swell lives on
                  a wrapper, not on the filtered shape — transforming the
                  filter's *output* lets the browser reuse the raster, while
                  transforming its input would re-run the displacement map
                  every frame. */}
              <g className={`cs-lobe-swell cs-lobe-swell--${i}`} filter="url(#cs-fog)">
                {/* Two lobes pinched at the nucleus, centred on the density's
                    peak at r = 2a — the same function the sample points are
                    drawn from, so the fog and the stipple describe one
                    distribution instead of two different pictures. */}
                <ellipse className="cs-lobe" cx={2 * BOHR_SCENE} rx={1.55 * BOHR_SCENE} ry={1.05 * BOHR_SCENE} />
                <ellipse className="cs-lobe" cx={-2 * BOHR_SCENE} rx={1.55 * BOHR_SCENE} ry={1.05 * BOHR_SCENE} />
              </g>

              {/* The path it would take if it were a planet, kept faint —
                  the classical picture is a guide here, not the claim. */}
              <ellipse className="cs-orbit-path" rx={orbit.rx} ry={orbit.ry} />

              {/* Sample points: each one a place it might be found. */}
              <g className="cs-samples">
                {clouds[i].map((d, j) => (
                  <circle
                    key={`c${i}-${j}`}
                    cx={d.x}
                    cy={d.y}
                    r={d.r}
                    style={{
                      '--dot-dim': d.dim,
                      '--dx': d.dx,
                      '--dy': d.dy,
                      animationDelay: `${d.delay}s, ${d.driftDelay}s`,
                      animationDuration: `${d.dur}s, ${d.driftDur}s`,
                    }}
                  />
                ))}
              </g>

              {/* Where the density peaks — r = 2a along the lobe axis. Drawn
                  as a soft patch rather than a bead: a hard dot here would
                  reinstate the particle-on-a-wire the cloud exists to
                  correct. */}
              <circle className="cs-peak" cx={2 * BOHR_SCENE} cy="0" r="26" />
              <circle className="cs-peak cs-peak--far" cx={-2 * BOHR_SCENE} cy="0" r="26" />
            </g>
          ))}

          <g className="cs-nucleus" filter="url(#cs-core-fog)">
            <circle r="48" fill="url(#cs-nucleus)" />
            <circle r="15" className="cs-core" />
          </g>
        </g>

        {/* ── Bloch sphere, upper right ── */}
        <g className="cs-sphere" transform="translate(1300 190)">
          <circle r={SPHERE_R} className="cs-sphere-edge" />
          {LATITUDES.map((k) => (
            <ellipse key={`lat${k}`} rx={SPHERE_R * Math.sqrt(1 - k * k)} ry={SPHERE_R * 0.13} cy={SPHERE_R * k} className="cs-sphere-line" />
          ))}
          {LATITUDES.map((k) => (
            <ellipse key={`lat-${k}`} rx={SPHERE_R * Math.sqrt(1 - k * k)} ry={SPHERE_R * 0.13} cy={-SPHERE_R * k} className="cs-sphere-line" />
          ))}
          <ellipse rx={SPHERE_R} ry={SPHERE_R * 0.14} className="cs-sphere-line" />
          {LONGITUDES.map((k) => (
            <ellipse key={`lon${k}`} rx={SPHERE_R * k} ry={SPHERE_R} className="cs-sphere-line" />
          ))}
        </g>

        {/* ── Constellation of states, right ── */}
        <g className="cs-links">
          {links.map((l, i) => (
            <line key={`l${i}`} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} strokeOpacity={0.06 + l.dim * 0.22} />
          ))}
        </g>
        <g className="cs-stars">
          {stars.map((s, i) => (
            <circle
              key={`s${i}`}
              cx={s.x}
              cy={s.y}
              r={s.r}
              style={{
                '--dot-dim': 0.25 + s.dim * 0.6,
                animationDelay: `${s.delay}s`,
                animationDuration: `${s.dur}s`,
              }}
            />
          ))}
        </g>

        {/* ── Amplitude mesh along the bottom ── */}
        <g className="cs-mesh">
          {rows.map((dots, r) => (
            <g key={`r${r}`} className={`cs-mesh-row cs-mesh-row--${r % 3}`}>
              {dots.map((d, c) => (
                <circle key={`d${r}-${c}`} cx={d.x} cy={d.y} r={d.r} fillOpacity={d.dim * 0.5} />
              ))}
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}
