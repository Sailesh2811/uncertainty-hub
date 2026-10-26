/**
 * CourseArt — one drawn figure per course, for the cards and the course
 * dialog on /learn.
 *
 * Each figure is the object the course is about, not a mood picture: a state
 * vector on the Bloch sphere, a shared Bell pair, a marked amplitude standing
 * above the mean, the Fourier basis, the variational loop, a surface code
 * patch, a dilution refrigerator. Colour follows the app's rules (CLAUDE.md,
 * Design Philosophy): ink for structure, cobalt for the thing the course
 * acts on, and cyan only where something is measured. A course never gets a
 * hue of its own, because hue already means difficulty.
 *
 * Every stroke and fill is a class resolved against custom properties set in
 * Learn.css (`--ca-*`), so there is no raw colour in here, and the cobalt
 * "continue here" card can redraw the same figure in white ink.
 *
 * Layout: the viewBox is 240 by 132 and every figure keeps a 12-unit margin
 * and is centred on x = 120, so the cards line up as a set.
 */

const W = 240
const H = 132

function Frame({ children, title }) {
  return (
    <svg
      className="course-art"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMid meet"
    >
      {children}
    </svg>
  )
}

/** Course 1: a state vector on the Bloch sphere, and the odds of each outcome. */
function Foundations() {
  return (
    <Frame title="A qubit state on the Bloch sphere and its measurement probabilities">
      <text className="ca-label ca-end" x="66" y="60">α|0⟩</text>
      <text className="ca-label ca-end" x="66" y="76">+ β|1⟩</text>

      <circle className="ca-accent-soft ca-line" cx="120" cy="66" r="44" />
      <ellipse className="ca-faint ca-dash" cx="120" cy="66" rx="44" ry="13" />
      <line className="ca-faint ca-dash" x1="120" y1="22" x2="120" y2="110" />
      <path className="ca-faint" d="M120 48 A18 18 0 0 1 133 53" />
      <text className="ca-label" x="124" y="44">θ</text>
      <line className="ca-accent ca-thick" x1="120" y1="66" x2="148" y2="36" />
      <circle className="ca-accent-fill" cx="148" cy="36" r="4.5" />
      <circle className="ca-ink-fill" cx="120" cy="22" r="2.5" />
      <circle className="ca-ink-fill" cx="120" cy="110" r="2.5" />
      <text className="ca-label" x="126" y="19">|0⟩</text>
      <text className="ca-label" x="126" y="122">|1⟩</text>

      <line className="ca-faint" x1="180" y1="98" x2="224" y2="98" />
      <rect className="ca-signal-fill" x="186" y="50" width="12" height="48" rx="1.5" />
      <rect className="ca-signal-fill ca-dim" x="206" y="84" width="12" height="14" rx="1.5" />
      <text className="ca-label ca-mid ca-muted" x="192" y="110">0</text>
      <text className="ca-label ca-mid ca-muted" x="212" y="110">1</text>
      <text className="ca-label ca-mid ca-muted" x="202" y="42">P</text>
    </Frame>
  )
}

/** Course 2: Alice and Bob joined by a Bell pair, a classical channel beneath. */
function Protocols() {
  return (
    <Frame title="Two parties sharing an entangled pair and a classical channel">
      <text className="ca-label ca-mid ca-muted" x="120" y="22">|Φ⁺⟩</text>
      <path className="ca-accent ca-thick" d="M72 54 C 98 30, 142 78, 168 54" />
      <path className="ca-accent ca-thin" d="M72 54 C 98 78, 142 30, 168 54" />
      <circle className="ca-accent-fill" cx="120" cy="54" r="3" />

      <circle className="ca-accent-soft ca-line" cx="56" cy="54" r="16" />
      <circle className="ca-accent-soft ca-line" cx="184" cy="54" r="16" />
      <text className="ca-label ca-mid ca-strong" x="56" y="58">A</text>
      <text className="ca-label ca-mid ca-strong" x="184" y="58">B</text>

      <line className="ca-faint" x1="56" y1="70" x2="56" y2="104" />
      <line className="ca-faint" x1="184" y1="70" x2="184" y2="104" />
      <line className="ca-ink ca-dash" x1="56" y1="104" x2="180" y2="104" />
      <polygon className="ca-ink-fill" points="184,104 177,100.5 177,107.5" />
      <rect className="ca-card ca-line" x="94" y="94" width="52" height="20" rx="4" />
      <text className="ca-label ca-mid" x="120" y="108">2 bits</text>
    </Frame>
  )
}

/** Course 3: Grover's amplitudes, one marked bar risen above the mean. */
function Search() {
  const base = 112
  const bars = [16, 16, 16, 16, 16, 70, 16, 16]
  const x0 = 36
  const mean = base - 26
  return (
    <Frame title="Amplitudes after a Grover iteration, with the marked item amplified">
      {bars.map((h, i) => (
        <rect
          key={i}
          className={i === 5 ? 'ca-accent-fill' : 'ca-faint-fill'}
          x={x0 + i * 22}
          y={base - h}
          width="14"
          height={h}
          rx="2"
        />
      ))}
      <line className="ca-line" x1="28" y1={base} x2="212" y2={base} />
      <line className="ca-signal ca-dash" x1="28" y1={mean} x2="212" y2={mean} />
      <text className="ca-label ca-signal-text" x="28" y={mean - 5}>mean</text>
      <text className="ca-label ca-mid ca-strong" x={x0 + 5 * 22 + 7} y={base - 76}>marked</text>
      <text className="ca-label ca-mid ca-muted" x="120" y="126">8 items, one answer</text>
    </Frame>
  )
}

/** Course 4: three Fourier basis waves and the phase dial they are read on. */
function Fourier() {
  const wave = (k, y, amp) => {
    const pts = []
    for (let x = 0; x <= 120; x += 2) {
      pts.push(`${20 + x},${(y - amp * Math.sin((x / 120) * Math.PI * 2 * k)).toFixed(1)}`)
    }
    return pts.join(' ')
  }
  const dial = { x: 186, y: 60, r: 28 }
  const tip = {
    x: dial.x + dial.r * Math.cos(Math.PI / 4),
    y: dial.y - dial.r * Math.sin(Math.PI / 4),
  }
  return (
    <Frame title="Fourier basis waves of increasing frequency and a phase dial">
      <polyline className="ca-faint ca-thick" points={wave(1, 32, 11)} />
      <polyline className="ca-line" points={wave(2, 66, 11)} />
      <polyline className="ca-accent ca-thick" points={wave(4, 100, 11)} />

      <circle className="ca-accent-soft ca-line" cx={dial.x} cy={dial.y} r={dial.r} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <circle
            key={i}
            className="ca-faint-fill"
            cx={(dial.x + dial.r * Math.cos(a)).toFixed(1)}
            cy={(dial.y - dial.r * Math.sin(a)).toFixed(1)}
            r="2"
          />
        )
      })}
      <line className="ca-accent ca-thick" x1={dial.x} y1={dial.y} x2={tip.x} y2={tip.y} />
      <circle className="ca-signal-fill" cx={tip.x} cy={tip.y} r="4" />
      <text className="ca-label ca-mid ca-muted" x={dial.x} y="110">phase φ</text>
    </Frame>
  )
}

/** Course 5: a parametrised circuit and an optimiser, closing a loop on θ. */
function Applied() {
  return (
    <Frame title="The variational loop: a parametrised circuit tuned by a classical optimiser">
      <rect className="ca-card ca-line" x="16" y="30" width="80" height="60" rx="5" />
      {[44, 60, 76].map((y) => (
        <line key={y} className="ca-faint" x1="22" y1={y} x2="90" y2={y} />
      ))}
      <rect className="ca-accent-soft ca-accent" x="38" y="36" width="36" height="48" rx="3" />
      <text className="ca-label ca-mid ca-strong" x="56" y="64">U(θ)</text>
      <text className="ca-label ca-mid ca-muted" x="56" y="106">circuit</text>

      <path className="ca-accent ca-thick" d="M100 46 C 110 30, 130 30, 140 46" />
      <polygon className="ca-accent-fill" points="142,49 133.5,45 140,40" />
      <text className="ca-label ca-mid ca-muted" x="120" y="26">⟨H⟩</text>
      <path className="ca-line" d="M140 76 C 130 92, 110 92, 100 76" />
      <polygon className="ca-ink-fill" points="98,73 106.5,77 100,82" />
      <text className="ca-label ca-mid ca-muted" x="120" y="104">new θ</text>

      <path className="ca-line" d="M150 34 C 166 108, 210 108, 226 34" />
      <circle className="ca-signal-fill" cx="188" cy="89.5" r="4" />
      <text className="ca-label ca-mid ca-muted" x="188" y="116">lowest E</text>
    </Frame>
  )
}

/** Course 6: a distance 3 surface code patch with one flagged syndrome. */
function FaultTolerance() {
  const step = 26
  const x0 = 81
  const y0 = 22
  const flagged = { r: 1, c: 2 }
  const cells = []
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) cells.push({ r, c, z: (r + c) % 2 === 0 })
  }
  const dots = []
  for (let r = 0; r <= 3; r += 1) {
    for (let c = 0; c <= 3; c += 1) dots.push({ r, c })
  }
  return (
    <Frame title="A surface code patch: data qubits on a lattice and one flagged stabilizer">
      {cells.map(({ r, c, z }) => {
        const hit = r === flagged.r && c === flagged.c
        return (
          <rect
            key={`${r}-${c}`}
            className={hit ? 'ca-signal-soft ca-signal ca-thick' : z ? 'ca-accent-mid' : 'ca-accent-soft'}
            x={x0 + c * step}
            y={y0 + r * step}
            width={step}
            height={step}
          />
        )
      })}
      <rect className="ca-line" x={x0} y={y0} width={step * 3} height={step * 3} />
      {dots.map(({ r, c }) => (
        <circle
          key={`${r}:${c}`}
          className={r === 1 && c === 3 ? 'ca-signal-fill' : 'ca-ink-fill'}
          cx={x0 + c * step}
          cy={y0 + r * step}
          r="3.2"
        />
      ))}
      <text className="ca-label ca-mid ca-strong" x="46" y="64">d = 3</text>
      <text className="ca-label ca-mid ca-signal-text" x="194" y="64">syndrome</text>
      <text className="ca-label ca-mid ca-muted" x="120" y="122">many noisy qubits, one logical</text>
    </Frame>
  )
}

/** Course 7: a dilution refrigerator, stage by stage down to the chip. */
function Hardware() {
  const cx = 112
  const stages = [
    { y: 14, w: 116, t: '300 K' },
    { y: 36, w: 94, t: '4 K' },
    { y: 58, w: 72, t: '100 mK' },
    { y: 80, w: 50, t: '10 mK' },
  ]
  return (
    <Frame title="A dilution refrigerator, stage by stage down to the qubit chip">
      {[cx - 14, cx, cx + 14].map((x) => (
        <line key={x} className="ca-faint" x1={x} y1="20" x2={x} y2="98" />
      ))}
      {stages.map((s, i) => (
        <g key={s.t}>
          <rect
            className="ca-plate"
            style={{ fillOpacity: 0.12 + i * 0.2 }}
            x={cx - s.w / 2}
            y={s.y}
            width={s.w}
            height="7"
            rx="2"
          />
          <text className="ca-label ca-muted" x={cx + s.w / 2 + 8} y={s.y + 7}>{s.t}</text>
        </g>
      ))}
      <rect className="ca-card ca-accent ca-thick" x={cx - 18} y="98" width="36" height="18" rx="3" />
      {[cx - 9, cx, cx + 9].map((x) => (
        <circle key={x} className="ca-accent-fill" cx={x} cy="107" r="2.6" />
      ))}
      <line className="ca-faint ca-dash" x1="72" y1="107" x2={cx - 22} y2="107" />
      <text className="ca-label ca-end ca-strong" x="68" y="110">qubit chip</text>
    </Frame>
  )
}

/** Course 8: a mixed state inside the Bloch ball, and its density matrix. */
function Information() {
  return (
    <Frame title="A mixed state inside the Bloch ball, beside its density matrix">
      <circle className="ca-accent-soft ca-line" cx="86" cy="66" r="44" />
      <ellipse className="ca-faint ca-dash" cx="86" cy="66" rx="44" ry="13" />
      <line className="ca-faint ca-dash" x1="86" y1="22" x2="86" y2="110" />
      <circle className="ca-ink-fill" cx="86" cy="22" r="2.5" />
      <circle className="ca-ink-fill" cx="86" cy="110" r="2.5" />
      <text className="ca-label" x="92" y="19">|0⟩</text>
      <text className="ca-label" x="92" y="122">|1⟩</text>
      <line className="ca-accent ca-thick" x1="86" y1="66" x2="102" y2="46" />
      <circle className="ca-accent-fill" cx="102" cy="46" r="4.5" />
      <text className="ca-label" x="108" y="44">r</text>

      <text className="ca-label ca-end" x="150" y="70">ρ =</text>
      <line className="ca-line" x1="156" y1="40" x2="156" y2="92" />
      <line className="ca-line" x1="226" y1="40" x2="226" y2="92" />
      <rect className="ca-card ca-accent" x="162" y="44" width="26" height="20" rx="2" />
      <rect className="ca-card ca-line" x="194" y="44" width="26" height="20" rx="2" />
      <rect className="ca-card ca-line" x="162" y="68" width="26" height="20" rx="2" />
      <rect className="ca-card ca-accent" x="194" y="68" width="26" height="20" rx="2" />
      <text className="ca-label ca-mid" x="175" y="58">.74</text>
      <text className="ca-label ca-mid ca-muted" x="207" y="58">.18</text>
      <text className="ca-label ca-mid ca-muted" x="175" y="82">.18</text>
      <text className="ca-label ca-mid" x="207" y="82">.26</text>
    </Frame>
  )
}

function Crypto() {
  // Four photons in the two BB84 bases ride the fibre; the same key appears at
  // each end.
  const photons = [
    { x: 78, a: 90 },
    { x: 104, a: 45 },
    { x: 130, a: 0 },
    { x: 156, a: -45 },
  ]
  const key = ['1', '0', '1', '1', '0']
  return (
    <Frame title="Two parties joined by a fibre, photons in two bases between them, the same key at each end">
      <rect className="ca-card ca-line" x="14" y="44" width="38" height="34" rx="3" />
      <rect className="ca-card ca-line" x="188" y="44" width="38" height="34" rx="3" />
      <text className="ca-label ca-mid" x="33" y="65">A</text>
      <text className="ca-label ca-mid" x="207" y="65">B</text>
      <line className="ca-faint ca-dash" x1="52" y1="61" x2="188" y2="61" />
      {photons.map((p) => (
        <g key={p.x} transform={`translate(${p.x} 61) rotate(${-p.a})`}>
          <circle className="ca-accent-soft ca-line" r="9" />
          <line className="ca-accent ca-thick" x1="-6" y1="0" x2="6" y2="0" />
        </g>
      ))}
      {key.map((b, i) => (
        <g key={i}>
          <text className="ca-label ca-mid ca-muted" x={21 + i * 6} y="100">{b}</text>
          <text className="ca-label ca-mid ca-muted" x={195 + i * 6} y="100">{b}</text>
        </g>
      ))}
      <text className="ca-label ca-mid" x="120" y="32">Z and X</text>
    </Frame>
  )
}

function Compiling() {
  // A two-qubit circuit on the left is mapped onto a patch of heavy hex: qubits
  // on the vertices, bridge qubits on the edges, the used pair in accent.
  const nodes = [
    [150, 40], [190, 40], [210, 66], [190, 92], [150, 92], [130, 66],
  ]
  const bridges = nodes.map(([x, y], i) => {
    const [x2, y2] = nodes[(i + 1) % nodes.length]
    return [(x + x2) / 2, (y + y2) / 2]
  })
  return (
    <Frame title="A small circuit mapped onto a heavy hex chip">
      <line className="ca-line" x1="16" y1="50" x2="86" y2="50" />
      <line className="ca-line" x1="16" y1="82" x2="86" y2="82" />
      <rect className="ca-card ca-line" x="24" y="40" width="20" height="20" rx="2" />
      <text className="ca-label ca-mid" x="34" y="54">H</text>
      <line className="ca-accent ca-thick" x1="62" y1="50" x2="62" y2="82" />
      <circle className="ca-accent-fill" cx="62" cy="50" r="3.5" />
      <circle className="ca-accent-soft ca-line" cx="62" cy="82" r="7" />
      <line className="ca-faint ca-dash" x1="96" y1="66" x2="120" y2="66" />
      <polygon className="ca-faint" points={nodes.map((p) => p.join(',')).join(' ')} fill="none" />
      {bridges.map(([x, y]) => <circle key={`${x}-${y}`} className="ca-ink-fill" cx={x} cy={y} r="2" />)}
      {nodes.map(([x, y], i) => (
        <circle key={i} className={i < 2 ? 'ca-accent-fill' : 'ca-card ca-line'} cx={x} cy={y} r="5" />
      ))}
    </Frame>
  )
}

function Sensing() {
  // A Ramsey fringe that shrinks with wait time, the steepest point marked.
  const pts = []
  for (let i = 0; i <= 80; i += 1) {
    const x = 20 + i * 2.5
    const t = i / 80
    const p = 0.5 + 0.5 * Math.exp(-t * 1.6) * Math.cos(t * 6 * Math.PI)
    pts.push(`${x.toFixed(1)},${(104 - p * 72).toFixed(1)}`)
  }
  return (
    <Frame title="A Ramsey fringe that fades with wait time, its steepest point marked">
      <line className="ca-line" x1="20" y1="104" x2="222" y2="104" />
      <line className="ca-line" x1="20" y1="28" x2="20" y2="104" />
      <line className="ca-faint ca-dash" x1="20" y1="68" x2="222" y2="68" />
      <polyline className="ca-accent ca-thick" points={pts.join(' ')} fill="none" />
      <circle className="ca-accent-fill" cx="33.3" cy="68" r="4" />
      <text className="ca-label" x="26" y="22">P</text>
      <text className="ca-label ca-end" x="222" y="120">wait time</text>
    </Frame>
  )
}

function Toolkit() {
  // A complex amplitude as an arrow on the plane, and its squared length as a
  // probability bar beside it.
  const r = 46
  const a = Math.PI / 3.4
  const x = 70 + r * Math.cos(a)
  const y = 70 - r * Math.sin(a)
  return (
    <Frame title="A complex amplitude as an arrow on the plane, its squared length a probability">
      <line className="ca-faint" x1="18" y1="70" x2="126" y2="70" />
      <line className="ca-faint" x1="70" y1="16" x2="70" y2="122" />
      <circle className="ca-faint ca-dash" cx="70" cy="70" r={r} fill="none" />
      <line className="ca-accent ca-thick" x1="70" y1="70" x2={x} y2={y} />
      <circle className="ca-accent-fill" cx={x} cy={y} r="4" />
      <text className="ca-label" x="128" y="74">Re</text>
      <text className="ca-label" x="74" y="18">Im</text>
      <text className="ca-label" x={x + 6} y={y - 4}>α</text>
      <line className="ca-faint ca-dash" x1="146" y1="70" x2="166" y2="70" />
      <rect className="ca-card ca-line" x="178" y="34" width="22" height="70" rx="2" />
      <rect className="ca-accent-fill" x="178" y="62" width="22" height="42" rx="2" />
      <text className="ca-label ca-mid" x="189" y="120">|α|²</text>
    </Frame>
  )
}

function Complexity() {
  // Nested classes: P inside BQP inside PSPACE, with NP overlapping BQP.
  return (
    <Frame title="A map of complexity classes, with BQP between P and PSPACE">
      <ellipse className="ca-faint ca-line" cx="120" cy="68" rx="104" ry="54" fill="none" />
      <ellipse className="ca-accent-soft ca-line" cx="98" cy="72" rx="58" ry="36" />
      <ellipse className="ca-faint ca-dash" cx="146" cy="72" rx="54" ry="34" fill="none" />
      <ellipse className="ca-card ca-line" cx="98" cy="78" rx="22" ry="16" />
      <text className="ca-label ca-mid" x="98" y="82">P</text>
      <text className="ca-label ca-mid" x="70" y="56">BQP</text>
      <text className="ca-label ca-mid" x="172" y="60">NP</text>
      <text className="ca-label ca-mid" x="120" y="28">PSPACE</text>
    </Frame>
  )
}

function Models() {
  // A 3 by 4 cluster state: qubits on a grid, CZ bonds, the first column measured.
  const cols = [40, 90, 140, 190]
  const rows = [36, 68, 100]
  return (
    <Frame title="A small cluster state: qubits on a grid joined by CZ bonds, measured column by column">
      {rows.map((y) => <line key={`h${y}`} className="ca-line" x1={cols[0]} y1={y} x2={cols[3]} y2={y} />)}
      {cols.map((x) => <line key={`v${x}`} className="ca-line" x1={x} y1={rows[0]} x2={x} y2={rows[2]} />)}
      {rows.flatMap((y) => cols.map((x, i) => (
        <circle key={`${x}-${y}`} className={i === 0 ? 'ca-accent-fill' : 'ca-card ca-line'} cx={x} cy={y} r="7" />
      )))}
      <text className="ca-label ca-mid" x="40" y="124">measured</text>
    </Frame>
  )
}

const ART = {
  complexity: Complexity,
  models: Models,
  toolkit: Toolkit,
  sensing: Sensing,
  compiling: Compiling,
  crypto: Crypto,
  foundations: Foundations,
  protocols: Protocols,
  search: Search,
  fourier: Fourier,
  applied: Applied,
  faulttolerance: FaultTolerance,
  hardware: Hardware,
  information: Information,
}

export default function CourseArt({ course }) {
  const Art = ART[course.key]
  return Art ? <Art /> : null
}
