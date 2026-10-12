// One course certificate, drawn as a single SVG on an A4 landscape page.
//
// One SVG rather than HTML over a background, so the sheet scales as a unit
// on screen and prints at exactly the proportions it was designed at: no
// line of text reflows onto two when the window narrows. The colours are
// fixed hex on purpose. This is a document that leaves the app on paper,
// the documented exception to the token layer (see Certificate.css).
//
// The look follows the brand sample (assets/samplecertificate.png): ivory
// paper, aubergine and gold corner bands, serif titling, gold diamond rules.
// The physics is a hint, not an illustration: the border's guilloche is a
// set of phase-shifted waves (an interference pattern you only notice up
// close), the paper carries faint fringes from two coherent sources, and one
// orbit crosses the corner. The source spacing of the fringes is seeded from
// the serial, so no two sheets carry quite the same pattern.
//
// The logo and signature are inked copies in assets/certificate/: the site's
// logo is white on transparent and the signature scan was taken sideways.
import { useMemo } from 'react'
import signature from '../../assets/certificate/signature.png'
import logo from '../../assets/certificate/logo.png'
import { PRODUCT_NAME } from '../../lib/branding.js'

const W = 1414
const H = 1000

const C = {
  night: '#140626',
  aubergine: '#2A0B4F',
  violet: '#4C1D95',
  royal: '#6D28D9',
  orchid: '#9B6BD3',
  lilac: '#D9C8F0',
  paper: '#FFFDF9',
  ink: '#1E0B3A',
  muted: '#6B5A86',
  gold: '#B8913F',
  goldDeep: '#8A6A2F',
  goldLight: '#F1E2B3',
}

const SERIF = "'Cormorant Garamond', Georgia, serif"
const MONO = "'JetBrains Mono', Consolas, monospace"

// FNV-1a over the serial: a stable 32-bit seed.
function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

// A point on a rounded rectangle's perimeter at arc length s, with the
// outward normal. Rounded so the normal never jumps at a corner, which keeps
// the border waves continuous all the way round.
function roundedRect(x, y, w, h, r) {
  const straight = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r]
  const arc = (Math.PI / 2) * r
  const total = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 4 * arc
  const corners = [[x + w - r, y + r], [x + w - r, y + h - r], [x + r, y + h - r], [x + r, y + r]]
  const starts = [[x + r, y], [x + w, y + r], [x + w - r, y + h], [x, y + h - r]]
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]]
  return {
    total,
    at(s) {
      let rest = s
      for (let i = 0; i < 4; i++) {
        if (rest <= straight[i]) {
          const [sx, sy] = starts[i]
          return { px: sx + dirs[i][0] * rest, py: sy + dirs[i][1] * rest, nx: normals[i][0], ny: normals[i][1] }
        }
        rest -= straight[i]
        if (rest <= arc) {
          const a = -Math.PI / 2 + (i * Math.PI) / 2 + rest / r
          const [cx, cy] = corners[i]
          return { px: cx + r * Math.cos(a), py: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) }
        }
        rest -= arc
      }
      return { px: x + r, py: y, nx: 0, ny: -1 }
    },
  }
}

// The guilloche: several copies of one wave travelling round the border at
// evenly spaced phases. Where they cross they braid, which is the whole
// ornament; the wave count is a whole number so each closes on itself.
function guilloche({ inset, amp, waves, curves, samples = 2400 }) {
  const rect = roundedRect(inset, inset, W - 2 * inset, H - 2 * inset, 14)
  return Array.from({ length: curves }, (_, k) => {
    const phase = (k / curves) * Math.PI * 2
    let d = ''
    for (let i = 0; i <= samples; i++) {
      const s = (i / samples) * rect.total
      const { px, py, nx, ny } = rect.at(s)
      const t = (s / rect.total) * Math.PI * 2
      const off = amp * Math.sin(waves * t + phase)
      d += `${i ? 'L' : 'M'}${(px + nx * off).toFixed(1)} ${(py + ny * off).toFixed(1)}`
    }
    return d + 'Z'
  })
}

// Fine threads across the middle of the sheet, the same carrier at shifted
// phases, kept faint enough to read as texture.
function threads({ count, y0, amp, k, spread }) {
  return Array.from({ length: count }, (_, i) => {
    const f = i / (count - 1)
    const a = amp * (0.55 + 0.45 * Math.sin(f * Math.PI))
    let d = ''
    for (let x = 60; x <= W - 60; x += 14) {
      const env = Math.sin(((x - 60) / (W - 120)) * Math.PI)
      const y = y0 + (f - 0.5) * spread * env + a * env * Math.sin(k * x + f * 1.6)
      d += `${x === 60 ? 'M' : 'L'}${x} ${y.toFixed(1)}`
    }
    return d
  })
}

function Diamond({ x, y, s = 6 }) {
  return (
    <path d={`M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z`}
      fill="url(#cc-gold)" stroke={C.goldDeep} strokeWidth="0.6" />
  )
}

// Horizontal rules are rects, not lines: a gradient on a line uses its
// bounding box, which for a horizontal line has no height, so it paints nothing.
function Rule({ y, half, gap = 16 }) {
  const x = W / 2
  return (
    <g>
      <rect x={x - half} y={y - 0.6} width={half - gap} height="1.2" fill="url(#cc-rule-l)" />
      <rect x={x + gap} y={y - 0.6} width={half - gap} height="1.2" fill="url(#cc-rule-r)" />
      <Diamond x={x} y={y} />
    </g>
  )
}

// Corner ornament for the two corners the bands leave open: a diamond on
// the inner frame's corner with two short gold returns.
function CornerMark({ x, y, sx, sy }) {
  return (
    <g>
      <path d={`M${x + sx * 46} ${y} H${x} V${y + sy * 46}`} fill="none" stroke={C.gold} strokeWidth="1.2" />
      <path d={`M${x + sx * 30} ${y + sy * 8} H${x + sx * 8} V${y + sy * 30}`} fill="none" stroke={C.gold} strokeWidth="0.7" opacity="0.8" />
      <Diamond x={x} y={y} s={5} />
    </g>
  )
}

// The corner band: a dark wedge with a gold edge and a violet stripe, drawn
// once for the top left and turned half a revolution for the bottom right.
function CornerBand({ flip }) {
  return (
    <g transform={flip ? `rotate(180 ${W / 2} ${H / 2}) scale(0.8)` : 'scale(0.8)'}>
      <path d="M0 0 L250 0 L0 190 Z" fill="url(#cc-band)" />
      <path d="M250 0 L266 0 L0 202 L0 190 Z" fill="url(#cc-gold)" />
      <path d="M282 0 L312 0 L0 237 L0 214 Z" fill={C.violet} opacity="0.85" />
      <path d="M324 0 L328 0 L0 249 L0 246 Z" fill="url(#cc-gold)" opacity="0.9" />
    </g>
  )
}

export default function CourseCertificateSheet({ name, course, issuedOn, serial }) {
  const border = useMemo(() => guilloche({ inset: 47, amp: 6, waves: 150, curves: 3 }), [])
  const waves = useMemo(() => threads({ count: 18, y0: 470, amp: 90, k: 0.0046, spread: 110 }), [])
  const gap = 150 + (hash(serial || name) % 90)

  const nameSize = Math.min(92, Math.round(1150 / Math.max(name.length * 0.45, 1)))
  const titleSize = Math.min(54, Math.round(1180 / Math.max(course.length * 0.5, 1)))
  const date = new Date(issuedOn + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })

  return (
    <svg className="cc-sheet" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`Qaulium AI certificate of completion: ${name}, ${course}, issued ${date}, credential ${serial}`}>
      <defs>
        <radialGradient id="cc-paper" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.7" stopColor={C.paper} />
          <stop offset="1" stopColor="#F5F0F8" />
        </radialGradient>
        <linearGradient id="cc-band" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.night} />
          <stop offset="0.6" stopColor={C.aubergine} />
          <stop offset="1" stopColor={C.violet} />
        </linearGradient>
        <linearGradient id="cc-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.goldDeep} />
          <stop offset="0.3" stopColor={C.goldLight} />
          <stop offset="0.55" stopColor={C.gold} />
          <stop offset="0.8" stopColor="#F6EBC8" />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id="cc-rule-l" x1="0" x2="1">
          <stop offset="0" stopColor={C.gold} stopOpacity="0" />
          <stop offset="1" stopColor={C.gold} />
        </linearGradient>
        <linearGradient id="cc-rule-r" x1="0" x2="1">
          <stop offset="0" stopColor={C.gold} />
          <stop offset="1" stopColor={C.gold} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cc-hair" x1="0" x2="1">
          <stop offset="0" stopColor={C.gold} stopOpacity="0" />
          <stop offset="0.2" stopColor={C.gold} />
          <stop offset="0.5" stopColor={C.orchid} />
          <stop offset="0.8" stopColor={C.gold} />
          <stop offset="1" stopColor={C.gold} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="cc-pearl" cx="0.32" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor={C.lilac} />
          <stop offset="1" stopColor={C.orchid} />
        </radialGradient>
        <clipPath id="cc-inside"><rect x="68" y="68" width={W - 136} height={H - 136} rx="4" /></clipPath>
      </defs>

      <rect width={W} height={H} fill="url(#cc-paper)" />

      {/* The hints: fringes from two sources off the lower left corner, one
          orbit across the upper right, and faint threads behind the name. */}
      <g clipPath="url(#cc-inside)" fill="none">
        <g stroke={C.royal} strokeWidth="0.8" opacity="0.08">
          {[[-60, H + 40], [-60 + gap, H + 40 + gap * 0.35]].map(([sx, sy], i) => (
            <g key={i}>
              {Array.from({ length: 26 }, (_, k) => <circle key={k} cx={sx} cy={sy} r={60 + k * 17} />)}
            </g>
          ))}
        </g>
        <g stroke={C.orchid} opacity="0.35">
          <ellipse cx={W - 40} cy={70} rx={330} ry={92} transform={`rotate(-22 ${W - 40} 70)`} strokeWidth="0.8" />
          <ellipse cx={W - 40} cy={70} rx={300} ry={120} transform={`rotate(-6 ${W - 40} 70)`} strokeWidth="0.6" strokeDasharray="1 5" />
        </g>
        <circle cx={W - 326} cy={154} r="6" fill="url(#cc-pearl)" opacity="0.85" />
        <g stroke={C.orchid} strokeWidth="0.5" opacity="0.18">
          {waves.map((d, i) => <path key={i} d={d} />)}
        </g>
      </g>

      {/* Border: gold rule, a guilloche band, gold rule, then a fine violet
          line inside, with ornaments on the two open corners. */}
      <rect x="36" y="36" width={W - 72} height={H - 72} rx="18" fill="none" stroke="url(#cc-gold)" strokeWidth="1.6" />
      <g fill="none" strokeWidth="0.75" opacity="0.9">
        {border.map((d, i) => <path key={i} d={d} stroke={i % 2 ? C.orchid : C.gold} />)}
      </g>
      <rect x="58" y="58" width={W - 116} height={H - 116} rx="10" fill="none" stroke="url(#cc-gold)" strokeWidth="1.2" />
      <rect x="68" y="68" width={W - 136} height={H - 136} rx="4" fill="none" stroke={C.violet} strokeWidth="0.5" opacity="0.4" />
      <CornerMark x={W - 68} y={68} sx={-1} sy={1} />
      <CornerMark x={68} y={H - 68} sx={1} sy={-1} />

      <CornerBand />
      <CornerBand flip />

      {/* Masthead */}
      <image href={logo} x={W / 2 - 170} y="104" width="340" height="47" preserveAspectRatio="xMidYMid meet" />
      <g textAnchor="middle">
        <rect x={W / 2 - 220} y={177.5} width="108" height="1" fill="url(#cc-rule-l)" />
        <rect x={W / 2 + 112} y={177.5} width="108" height="1" fill="url(#cc-rule-r)" />
        <text x={W / 2} y={183} fontFamily={MONO} fontSize="12.5" letterSpacing="5" fill={C.muted}>
          {PRODUCT_NAME.toUpperCase()}
        </text>

        <text x={W / 2} y={262} fontFamily={SERIF} fontWeight="600" fontSize="44" letterSpacing="4" fill={C.aubergine}>
          CERTIFICATE OF COMPLETION
        </text>
        <Rule y={290} half={190} />

        <text x={W / 2} y={344} fontFamily={SERIF} fontStyle="italic" fontSize="27" fill={C.muted}>
          This is to certify that
        </text>
        <text x={W / 2} y={438} fontFamily={SERIF} fontWeight="600" fontSize={nameSize} fill={C.violet}>
          {name}
        </text>
        <Rule y={470} half={300} />

        <text x={W / 2} y={522} fontFamily={SERIF} fontStyle="italic" fontSize="27" fill={C.muted}>
          has successfully completed the course
        </text>
        <text x={W / 2} y={590} fontFamily={SERIF} fontWeight="600" fontSize={titleSize} letterSpacing="2.5" fill={C.ink}>
          {course.toUpperCase()}
        </text>
        <rect x={W / 2 - 280} y={613.5} width="560" height="1" fill="url(#cc-hair)" />
        <text x={W / 2} y={656} fontFamily={SERIF} fontSize="22" fill={C.ink} opacity="0.85">
          {`Every lesson completed on the ${PRODUCT_NAME} platform, through theory, mathematics and simulation.`}
        </text>
      </g>

      {/* Footer: date and signature */}
      <g textAnchor="middle">
        <text x="400" y="812" fontFamily={SERIF} fontWeight="600" fontSize="29" fill={C.ink}>{date}</text>
        <rect x="275" y="829.5" width="250" height="1" fill="url(#cc-hair)" />
        <text x="400" y="854" fontFamily={MONO} fontSize="11" letterSpacing="4" fill={C.muted}>DATE OF ISSUE</text>
      </g>

      <g textAnchor="middle">
        <image href={signature} x={1014 - 105} y="712" width="210" height="119" preserveAspectRatio="xMidYMax meet" />
        <rect x="889" y="829.5" width="250" height="1" fill="url(#cc-hair)" />
        <text x="1014" y="858" fontFamily={SERIF} fontWeight="600" fontSize="25" fill={C.ink}>Janaki Ram</text>
        <text x="1014" y="880" fontFamily={MONO} fontSize="10.5" letterSpacing="2.4" fill={C.muted}>CO-FOUNDER AND CTO, QAULIUM AI</text>
      </g>

      <text x="150" y="922" fontFamily={MONO} fontSize="11" letterSpacing="2.4" fill={C.muted}>
        {`CREDENTIAL ID  ${serial}`}
      </text>
      <text x={W - 290} y="922" textAnchor="end" fontFamily={MONO} fontSize="11" letterSpacing="2.4" fill={C.muted}>
        QAULIUMAI.COM
      </text>
    </svg>
  )
}
