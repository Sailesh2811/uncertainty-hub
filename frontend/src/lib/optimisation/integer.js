/**
 * Integer Programming: the teaching module behind the integer_programming
 * lesson of the Optimization Problems elective.
 *
 * Small on purpose and exact: every LP here is solved by a two-phase tableau
 * simplex over rational numbers, so a Gomory cut can be read off a final
 * tableau without rounding noise and every number the chapter quotes is a
 * fraction it can print. The problems are tiny (two to six variables), so
 * plain JS numbers are safe as numerators and denominators.
 *
 * A problem is { c, rows }: maximise c · x subject to rows of the form
 * { a, op: '<=' | '>=' | '=', b } and x ≥ 0. Integer data throughout, which
 * is what makes every slack an integer and every Gomory cut valid.
 *
 * Contents: rationals; the LP solver; rounding and the relaxation bound;
 * branch and bound with depth-first or best-first order; Gomory fractional
 * cuts; branch and cut; the 0-1 knapsack by branch and bound and by dynamic
 * programming; a fixed-cost model with big-M; an assignment problem whose LP
 * is already integral; and 2D geometry for the figures.
 */

// ── rationals ───────────────────────────────────────────────────────────────

const gcdInt = (a, b) => {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

/** A reduced fraction n/d with d > 0. */
export function fr(n, d = 1) {
  if (d === 0) throw new Error('zero denominator')
  if (n === 0) return { n: 0, d: 1 }
  if (d < 0) { n = -n; d = -d }
  const g = gcdInt(n, d) || 1
  return { n: n / g, d: d / g }
}

const ZERO = fr(0)
const ONE = fr(1)
export const add = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d)
export const sub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d)
export const mul = (a, b) => fr(a.n * b.n, a.d * b.d)
export const div = (a, b) => fr(a.n * b.d, a.d * b.n)
export const neg = (a) => fr(-a.n, a.d)
export const cmp = (a, b) => a.n * b.d - b.n * a.d
export const isInt = (a) => a.d === 1
export const floorF = (a) => fr(Math.floor(a.n / a.d))
export const ceilF = (a) => fr(Math.ceil(a.n / a.d))
/** The fractional part a − ⌊a⌋, in [0, 1). */
export const fracPart = (a) => sub(a, floorF(a))
export const toNum = (a) => a.n / a.d
/** A fraction as text: "9/4" or "3". */
export const show = (a) => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`)

// ── the LP solver ───────────────────────────────────────────────────────────

/**
 * Maximise c · x subject to rows and x ≥ 0, by the two-phase tableau simplex
 * with Bland's rule (smallest index enters and leaves, so it cannot cycle).
 *
 * Returns { status: 'optimal' | 'infeasible' | 'unbounded', x, z, tableau }
 * where x and z are fractions and `tableau` carries what a Gomory cut needs:
 * the rows, the basis, which columns are original variables, and for every
 * slack or surplus column the row it belongs to.
 */
export function solveLP({ c, rows }) {
  const n = c.length
  // Normalise to a non-negative right-hand side.
  const norm = rows.map((r) => {
    if (r.b < 0) return { a: r.a.map((v) => -v), b: -r.b, op: r.op === '<=' ? '>=' : r.op === '>=' ? '<=' : '=' }
    return { a: [...r.a], b: r.b, op: r.op }
  })
  const slackOf = []   // column index → { row, sign } for slack (+1) and surplus (−1) columns
  let col = n
  const slackCol = norm.map((r, i) => {
    if (r.op === '=') return -1
    slackOf[col] = { row: i, sign: r.op === '<=' ? 1 : -1 }
    return col++
  })
  const artCol = norm.map((r) => (r.op === '<=' ? -1 : col++))
  const N = col
  const T = norm.map((r, i) => {
    const t = new Array(N + 1).fill(ZERO)
    r.a.forEach((v, j) => { t[j] = fr(v) })
    if (slackCol[i] >= 0) t[slackCol[i]] = fr(r.op === '<=' ? 1 : -1)
    if (artCol[i] >= 0) t[artCol[i]] = ONE
    t[N] = fr(r.b)
    return t
  })
  const basis = norm.map((r, i) => (r.op === '<=' ? slackCol[i] : artCol[i]))
  const isArt = new Array(N).fill(false)
  artCol.forEach((a) => { if (a >= 0) isArt[a] = true })

  const pivot = (pr, pc) => {
    const p = T[pr][pc]
    T[pr] = T[pr].map((v) => div(v, p))
    for (let i = 0; i < T.length; i += 1) {
      if (i === pr || T[i][pc].n === 0) continue
      const f = T[i][pc]
      T[i] = T[i].map((v, j) => sub(v, mul(f, T[pr][j])))
    }
    basis[pr] = pc
  }

  // Run the simplex for objective `obj` (array of fractions over columns),
  // allowing only the columns `allowed(j)` to enter.
  const run = (obj, allowed) => {
    for (let iter = 0; iter < 500; iter += 1) {
      let enter = -1
      for (let j = 0; j < N; j += 1) {
        if (!allowed(j) || basis.includes(j)) continue
        let rc = obj[j]
        for (let i = 0; i < T.length; i += 1) rc = sub(rc, mul(obj[basis[i]], T[i][j]))
        if (rc.n > 0) { enter = j; break }
      }
      if (enter < 0) return 'optimal'
      let leave = -1
      let best = null
      for (let i = 0; i < T.length; i += 1) {
        if (T[i][enter].n <= 0) continue
        const ratio = div(T[i][N], T[i][enter])
        const c0 = best === null ? -1 : cmp(ratio, best)
        if (best === null || c0 < 0 || (c0 === 0 && basis[i] < basis[leave])) { best = ratio; leave = i }
      }
      if (leave < 0) return 'unbounded'
      pivot(leave, enter)
    }
    throw new Error('simplex did not converge')
  }

  // Phase 1: maximise −(sum of artificials).
  if (artCol.some((a) => a >= 0)) {
    const obj1 = new Array(N).fill(ZERO).map((_, j) => (isArt[j] ? fr(-1) : ZERO))
    run(obj1, () => true)
    let infeas = ZERO
    T.forEach((t, i) => { if (isArt[basis[i]]) infeas = add(infeas, t[N]) })
    if (infeas.n !== 0) return { status: 'infeasible' }
    // Drive any zero-valued artificial out of the basis, or drop its row.
    for (let i = T.length - 1; i >= 0; i -= 1) {
      if (!isArt[basis[i]]) continue
      const j = T[i].findIndex((v, k) => k < N && !isArt[k] && v.n !== 0)
      if (j >= 0) pivot(i, j)
      else { T.splice(i, 1); basis.splice(i, 1) }
    }
  }
  // Phase 2.
  const obj2 = new Array(N).fill(ZERO).map((_, j) => (j < n ? fr(c[j]) : ZERO))
  const status = run(obj2, (j) => !isArt[j])
  if (status === 'unbounded') return { status }
  const x = new Array(n).fill(ZERO)
  T.forEach((t, i) => { if (basis[i] < n) x[basis[i]] = t[N] })
  let z = ZERO
  x.forEach((v, j) => { z = add(z, mul(fr(c[j]), v)) })
  return { status: 'optimal', x, z, tableau: { T, basis, n, N, isArt, slackOf, rows: norm } }
}

// ── the lesson's problems ───────────────────────────────────────────────────

/**
 * The running example: maximise 5x + 8y subject to x + y ≤ 6 and
 * 5x + 9y ≤ 45. Its LP optimum is (9/4, 15/4) with z = 165/4 = 41.25; the
 * nearest rounding (2, 4) breaks the second constraint, and the integer
 * optimum is (0, 5) with z = 40, far from the LP point.
 */
export const EXAMPLE = {
  c: [5, 8],
  rows: [
    { a: [1, 1], op: '<=', b: 6 },
    { a: [5, 9], op: '<=', b: 45 },
  ],
}

/**
 * The 0-1 knapsack the chapter and the lab use: six items, capacity 14.
 * Chosen because node order matters on it: depth-first (down branch first)
 * solves 23 nodes, best-first 5.
 */
export const KNAPSACK = {
  values: [9, 6, 4, 10, 12, 10],
  weights: [4, 3, 2, 6, 7, 6],
  capacity: 14,
}

/** The knapsack written as an integer program: one row for the capacity, x ≤ 1 per item. */
export function knapsackProblem({ values, weights, capacity } = KNAPSACK) {
  return {
    c: [...values],
    rows: [
      { a: [...weights], op: '<=', b: capacity },
      ...values.map((_, i) => ({ a: values.map((__, j) => (j === i ? 1 : 0)), op: '<=', b: 1 })),
    ],
  }
}

/**
 * A fixed-cost model with big-M. Product 1 earns 4 a unit and costs 20 to
 * set up; product 2 earns 5 a unit and costs 40 to set up. At most 10 of each
 * can be made, and 12 units in all. Variables (x1, x2, y1, y2): y = 1 means
 * the line is set up, and x ≤ M y switches production off when y = 0. Any
 * M ≥ 10 is valid; a larger M gives a weaker LP relaxation.
 */
export function fixedCostProblem(M = 10) {
  return {
    c: [4, 5, -20, -40],
    rows: [
      { a: [1, 1, 0, 0], op: '<=', b: 12 },
      { a: [1, 0, 0, 0], op: '<=', b: 10 },
      { a: [0, 1, 0, 0], op: '<=', b: 10 },
      { a: [1, 0, -M, 0], op: '<=', b: 0 },
      { a: [0, 1, 0, -M], op: '<=', b: 0 },
      { a: [0, 0, 1, 0], op: '<=', b: 1 },
      { a: [0, 0, 0, 1], op: '<=', b: 1 },
    ],
  }
}

/** The fixed-cost model with the tightest valid big-M, M = 10. */
export const FIXED_COST = fixedCostProblem(10)

/** The big-M values the figure offers: all valid, since no line makes more than 10. */
export const BIG_M = [10, 20, 40]

/**
 * Three workers, three jobs, one job each, cheapest total time. Written as a
 * maximisation of minus the cost. Its LP relaxation is already integral.
 */
export const ASSIGNMENT_COST = [
  [9, 2, 7],
  [6, 4, 3],
  [5, 8, 1],
]

export function assignmentProblem(C = ASSIGNMENT_COST) {
  const k = C.length
  const idx = (i, j) => i * k + j
  const c = []
  for (let i = 0; i < k; i += 1) for (let j = 0; j < k; j += 1) c[idx(i, j)] = -C[i][j]
  const rows = []
  for (let i = 0; i < k; i += 1) rows.push({ a: c.map((_, v) => (Math.floor(v / k) === i ? 1 : 0)), op: '=', b: 1 })
  for (let j = 0; j < k; j += 1) rows.push({ a: c.map((_, v) => (v % k === j ? 1 : 0)), op: '=', b: 1 })
  return { c, rows }
}

// ── rounding and the relaxation bound ───────────────────────────────────────

export function feasible({ rows }, x) {
  if (x.some((v) => v < 0)) return false
  return rows.every((r) => {
    const lhs = r.a.reduce((s, a, j) => s + a * x[j], 0)
    return r.op === '<=' ? lhs <= r.b + 1e-9 : r.op === '>=' ? lhs >= r.b - 1e-9 : Math.abs(lhs - r.b) < 1e-9
  })
}

export const objective = ({ c }, x) => c.reduce((s, v, j) => s + v * x[j], 0)

/** The four ways to round a 2D LP optimum, each with its feasibility and value. */
export function roundings(problem = EXAMPLE) {
  const lp = solveLP(problem)
  const [x, y] = lp.x.map(toNum)
  const out = []
  for (const rx of [Math.floor(x), Math.ceil(x)]) {
    for (const ry of [Math.floor(y), Math.ceil(y)]) {
      const p = [rx, ry]
      const ok = feasible(problem, p)
      out.push({ p, feasible: ok, z: objective(problem, p) })
    }
  }
  const nearest = [Math.round(x), Math.round(y)]
  return { lp: [x, y], z: toNum(lp.z), out, nearest, nearestFeasible: feasible(problem, nearest) }
}

/** Every integer point of a 2D problem inside a box, with the best one. */
export function integerPoints(problem = EXAMPLE, box = 10) {
  const pts = []
  let best = null
  for (let x = 0; x <= box; x += 1) {
    for (let y = 0; y <= box; y += 1) {
      if (!feasible(problem, [x, y])) continue
      const z = objective(problem, [x, y])
      pts.push({ p: [x, y], z })
      if (!best || z > best.z) best = { p: [x, y], z }
    }
  }
  return { pts, best }
}

// ── branch and bound ────────────────────────────────────────────────────────

const withBound = (problem, j, op, k) => ({
  c: problem.c,
  rows: [...problem.rows, { a: problem.c.map((_, v) => (v === j ? 1 : 0)), op, b: k }],
})

/**
 * Branch and bound for a pure integer program (maximisation).
 *
 * `order` is 'depth' (a stack: the last child made is solved next, and the
 * down branch x ≤ ⌊v⌋ is solved before the up branch x ≥ ⌈v⌉) or 'best'
 * (always solve the open node with the highest parent bound; ties go to the
 * node made first). Branching is on the fractional variable with the lowest
 * index. `names` labels the variables in the branch text (default x1, x2,
 * ...). A node is pruned when its LP value cannot beat the incumbent;
 * with integer objective coefficients that means ⌊z⌋ ≤ incumbent.
 *
 * Every solved node is recorded: { id, parent, depth, branch: 'x1 ≤ 2',
 * bounds: [{ j, op, k }], z, x, status, branchVar } where status is
 * 'branched', 'integer' (a new incumbent), 'integer-worse', 'pruned' or
 * 'infeasible'.
 */
export function branchAndBound(problem = EXAMPLE, { order = 'depth', integerObjective = true, maxNodes = 500, names = null } = {}) {
  const name = (j) => (names ? names[j] : `x${j + 1}`)
  const nodes = []
  let incumbent = null
  const open = [{ id: 0, parent: null, depth: 0, bounds: [], branch: 'root', parentZ: Infinity, made: 0 }]
  let made = 1
  const beats = (z) => {
    if (!incumbent) return true
    const v = integerObjective ? Math.floor(z + 1e-9) : z
    return v > incumbent.z + 1e-9
  }
  while (open.length && nodes.length < maxNodes) {
    let node
    if (order === 'best') {
      let k = 0
      for (let i = 1; i < open.length; i += 1) {
        if (open[i].parentZ > open[k].parentZ + 1e-12 || (Math.abs(open[i].parentZ - open[k].parentZ) < 1e-12 && open[i].made < open[k].made)) k = i
      }
      node = open.splice(k, 1)[0]
    } else {
      node = open.pop()
    }
    let prob = problem
    for (const b of node.bounds) prob = withBound(prob, b.j, b.op, b.k)
    const lp = solveLP(prob)
    const rec = { id: node.id, parent: node.parent, depth: node.depth, branch: node.branch, bounds: node.bounds }
    if (lp.status !== 'optimal') {
      nodes.push({ ...rec, status: 'infeasible', z: null, x: null })
      continue
    }
    const z = toNum(lp.z)
    const x = lp.x.map(toNum)
    if (!beats(z)) {
      nodes.push({ ...rec, status: 'pruned', z, x })
      continue
    }
    const j = lp.x.findIndex((v) => !isInt(v))
    if (j < 0) {
      incumbent = { x, z }
      nodes.push({ ...rec, status: 'integer', z, x })
      continue
    }
    const v = lp.x[j]
    const lo = Math.floor(toNum(v))
    nodes.push({ ...rec, status: 'branched', z, x, branchVar: j, value: toNum(v) })
    const down = { parent: node.id, depth: node.depth + 1, bounds: [...node.bounds, { j, op: '<=', k: lo }], branch: `${name(j)} ≤ ${lo}`, parentZ: z }
    const up = { parent: node.id, depth: node.depth + 1, bounds: [...node.bounds, { j, op: '>=', k: lo + 1 }], branch: `${name(j)} ≥ ${lo + 1}`, parentZ: z }
    // Depth-first pops the last pushed, so push up first to solve down first.
    for (const child of order === 'best' ? [down, up] : [up, down]) open.push({ ...child, id: made, made: made++ })
  }
  return { nodes, best: incumbent, count: nodes.length }
}

/** Nodes renumbered in the order they were made, for drawing a tree. */
export function treeLayout(nodes) {
  const byId = new Map(nodes.map((nd) => [nd.id, { ...nd, kids: [] }]))
  for (const nd of byId.values()) if (nd.parent !== null && byId.has(nd.parent)) byId.get(nd.parent).kids.push(nd)
  // The down branch (≤) is drawn on the left, the up branch (≥) on the right.
  for (const nd of byId.values()) nd.kids.sort((a, b) => (a.branch.includes('≤') ? 0 : 1) - (b.branch.includes('≤') ? 0 : 1))
  let leaf = 0
  const place = (nd) => {
    if (!nd.kids.length) { nd.col = leaf++; return nd.col }
    const cols = nd.kids.map(place)
    nd.col = (cols[0] + cols[cols.length - 1]) / 2
    return nd.col
  }
  const root = byId.get(0)
  if (root) place(root)
  return { nodes: [...byId.values()], leaves: leaf, depth: Math.max(0, ...nodes.map((nd) => nd.depth)) }
}

// ── Gomory cuts ─────────────────────────────────────────────────────────────

const lcm = (a, b) => (a / gcdInt(a, b)) * b

/**
 * The Gomory fractional cut from an optimal tableau, written back in the
 * original variables with whole-number coefficients.
 *
 * Take the first row whose basic original variable has a fractional value
 * f0. For every non-basic column j with fractional part fⱼ of its entry,
 * Σ fⱼ vⱼ ≥ f0 holds at every integer point and fails at the LP optimum,
 * where every vⱼ is 0. Slack columns are replaced by their definitions
 * (s = b − a · x for ≤ rows, s = a · x − b for ≥ rows), the result is scaled
 * to whole numbers, and the right side is rounded up: a Chvátal-Gomory cut,
 * at least as strong. Returns { a, b } meaning a · x ≥ b, or null when the
 * optimum is already integral.
 */
export function gomoryCut(lp) {
  const { T, basis, n, N, isArt, slackOf, rows } = lp.tableau
  const i = T.findIndex((t, r) => basis[r] < n && !isInt(t[N]))
  if (i < 0) return null
  const t = T[i]
  const f0 = fracPart(t[N])
  let coef = new Array(n).fill(ZERO)
  let rhs = f0
  for (let j = 0; j < N; j += 1) {
    if (basis.includes(j) || isArt[j]) continue
    const f = fracPart(t[j])
    if (f.n === 0) continue
    if (j < n) coef[j] = add(coef[j], f)
    else {
      const { row, sign } = slackOf[j]
      const r = rows[row]
      // s = sign · (b − a · x) for ≤ (sign 1); s = a · x − b for ≥ (sign −1).
      r.a.forEach((a, k) => { coef[k] = sub(coef[k], mul(f, mul(fr(sign), fr(a)))) })
      rhs = sub(rhs, mul(f, mul(fr(sign), fr(r.b))))
    }
  }
  const D = [...coef, rhs].reduce((acc, v) => lcm(acc, v.d), 1)
  let a = coef.map((v) => (v.n * D) / v.d)
  let b = (rhs.n * D) / rhs.d
  const g = a.reduce((acc, v) => gcdInt(acc, v), 0) || 1
  a = a.map((v) => v / g)
  b = Math.ceil(b / g - 1e-12)
  return { a, b }
}

/**
 * Add Gomory cuts one at a time until the LP optimum is integral (or maxCuts
 * is reached). Returns every round: the LP point, its value and the cut added.
 */
export function cuttingPlanes(problem = EXAMPLE, maxCuts = 20) {
  let prob = { c: problem.c, rows: [...problem.rows] }
  const rounds = []
  for (let k = 0; k <= maxCuts; k += 1) {
    const lp = solveLP(prob)
    const x = lp.x.map(toNum)
    const cut = gomoryCut(lp)
    rounds.push({ x, z: toNum(lp.z), cut, integral: !cut })
    if (!cut) break
    prob = { c: prob.c, rows: [...prob.rows, { a: cut.a, op: '>=', b: cut.b }] }
  }
  return { rounds, cuts: rounds.length - 1, problem: prob }
}

/** Branch and cut in its simplest form: k rounds of Gomory cuts at the root, then branch and bound. */
export function branchAndCut(problem = EXAMPLE, rootCuts = 1, options = {}) {
  const cp = cuttingPlanes(problem, rootCuts)
  const withCuts = { c: problem.c, rows: [...problem.rows, ...cp.rounds.slice(0, rootCuts).filter((r) => r.cut).map((r) => ({ a: r.cut.a, op: '>=', b: r.cut.b }))] }
  const bb = branchAndBound(withCuts, options)
  return { cuts: Math.min(rootCuts, cp.cuts), rootZ: cp.rounds[Math.min(rootCuts, cp.cuts)].z, ...bb }
}

// ── the knapsack by dynamic programming ─────────────────────────────────────

/**
 * The 0-1 knapsack by dynamic programming over capacity: best[w] after each
 * item is the best value with weight at most w. Returns the value, the
 * chosen items and how many table cells were filled, n × (W + 1).
 */
export function knapsackDP({ values, weights, capacity } = KNAPSACK) {
  const n = values.length
  const table = [new Array(capacity + 1).fill(0)]
  for (let i = 0; i < n; i += 1) {
    const prev = table[i]
    table.push(prev.map((v, w) => (weights[i] <= w ? Math.max(v, prev[w - weights[i]] + values[i]) : v)))
  }
  const chosen = []
  let w = capacity
  for (let i = n; i >= 1; i -= 1) {
    if (table[i][w] !== table[i - 1][w]) { chosen.unshift(i - 1); w -= weights[i - 1] }
  }
  return { value: table[n][capacity], chosen, cells: n * (capacity + 1), table }
}

/** The LP relaxation of the knapsack is the greedy fractional fill by value per weight. */
export function knapsackGreedy({ values, weights, capacity } = KNAPSACK) {
  const order = values.map((_, i) => i).sort((a, b) => values[b] / weights[b] - values[a] / weights[a] || a - b)
  let room = capacity
  let z = 0
  const x = new Array(values.length).fill(0)
  for (const i of order) {
    const take = Math.min(1, room / weights[i])
    if (take <= 0) break
    x[i] = take
    z += take * values[i]
    room -= take * weights[i]
  }
  return { x, z, order }
}

// ── 2D geometry for the figures ─────────────────────────────────────────────

/**
 * The feasible polygon of a 2D problem with extra bound rows, as vertices in
 * counter-clockwise order. Built by intersecting every pair of boundary lines
 * (the rows and the axes) and keeping the feasible points.
 */
export function polygon2D(problem, extra = []) {
  const rows = [...problem.rows, ...extra, { a: [1, 0], op: '>=', b: 0 }, { a: [0, 1], op: '>=', b: 0 }]
  const pts = []
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const [a1, b1] = rows[i].a
      const [a2, b2] = rows[j].a
      const det = a1 * b2 - a2 * b1
      if (Math.abs(det) < 1e-12) continue
      // + 0 turns a negative zero into 0.
      const x = (rows[i].b * b2 - rows[j].b * b1) / det + 0
      const y = (a1 * rows[j].b - a2 * rows[i].b) / det + 0
      if (feasible({ rows }, [x, y]) && !pts.some((p) => Math.abs(p[0] - x) < 1e-9 && Math.abs(p[1] - y) < 1e-9)) pts.push([x, y])
    }
  }
  if (pts.length < 3) return pts
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length
  return pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx))
}

/** The names the 2D figures and the lab give the running example's variables. */
export const XY = ['x', 'y']

/** The bound rows a branch-and-bound node adds, as problem rows for polygon2D. */
export const boundRows = (bounds) => bounds.map((b) => ({ a: [b.j === 0 ? 1 : 0, b.j === 1 ? 1 : 0], op: b.op, b: b.k }))

/** A number with a real minus sign and up to d decimals, trailing zeros dropped. */
export const num = (v, d = 2) => {
  const r = Number(v.toFixed(d))
  return `${r < 0 ? '−' : ''}${Math.abs(r)}`
}
