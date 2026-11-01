/**
 * Linear Programming: the teaching module behind the first lesson of the
 * Optimization Problems elective.
 *
 * Everything is exact. Numbers are rationals with BigInt numerator and
 * denominator (`Frac`), so a tableau prints 3/2, not 1.4999999. Big M is kept
 * symbolic: a reduced cost is a pair a + bM (`Lin`), compared on the M part
 * first, which is what "M is larger than any number in the problem" means.
 *
 * An LP is { sense: 'max' | 'min', c, A, b, rel, names? } with rel entries
 * '<=', '>=' or '='. The solver works on the tableau the textbooks draw:
 * decision variables, then one slack (<=) or surplus (>=) per row, then one
 * artificial per >= or = row. Internally it always maximises (a min problem
 * maximises −c) and prices every column from the current basis, so each
 * recorded step is a complete, self-consistent tableau.
 *
 * Every number the chapter, its figures, the lab and the quiz quote comes
 * from here; LinearProgrammingChapter.test.jsx and SimplexLab.test.jsx pin
 * them.
 */

// ── exact rationals ─────────────────────────────────────────────────────────

const babs = (n) => (n < 0n ? -n : n)
function bgcd(a, b) {
  a = babs(a)
  b = babs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

export class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n)
    d = BigInt(d)
    if (d === 0n) throw new Error('zero denominator')
    if (d < 0n) {
      n = -n
      d = -d
    }
    const g = bgcd(n, d) || 1n
    this.n = n / g
    this.d = d / g
  }

  add(o) { o = fr(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d) }
  sub(o) { o = fr(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d) }
  mul(o) { o = fr(o); return new Frac(this.n * o.n, this.d * o.d) }
  div(o) { o = fr(o); return new Frac(this.n * o.d, this.d * o.n) }
  neg() { return new Frac(-this.n, this.d) }
  sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0 }
  isZero() { return this.n === 0n }
  cmp(o) { o = fr(o); return this.sub(o).sign() }
  eq(o) { return this.cmp(o) === 0 }
  lt(o) { return this.cmp(o) < 0 }
  gt(o) { return this.cmp(o) > 0 }
  valueOf() { return Number(this.n) / Number(this.d) }
  /** "3/2", "−4", "0". A real minus sign, for the reader. */
  toString() {
    const s = this.n < 0n ? '−' : ''
    const n = babs(this.n)
    return this.d === 1n ? `${s}${n}` : `${s}${n}/${this.d}`
  }
}

/** A Frac from a Frac, an integer, a BigInt or a finite decimal like 0.75. */
export function fr(v, d) {
  if (v instanceof Frac) return v
  if (d !== undefined) return new Frac(v, d)
  if (typeof v === 'bigint') return new Frac(v)
  if (Number.isInteger(v)) return new Frac(BigInt(v))
  const s = String(v)
  if (!/^-?\d+\.\d+$/.test(s)) throw new Error(`cannot make an exact rational from ${v}`)
  const [i, f] = s.replace('-', '').split('.')
  const sign = s.startsWith('-') ? -1n : 1n
  return new Frac(sign * BigInt(i + f), 10n ** BigInt(f.length))
}

export const ZERO = fr(0)
export const ONE = fr(1)

// ── a + bM, for Big M ───────────────────────────────────────────────────────

export class Lin {
  constructor(a = ZERO, m = ZERO) {
    this.a = fr(a)
    this.m = fr(m)
  }

  add(o) { return new Lin(this.a.add(o.a), this.m.add(o.m)) }
  sub(o) { return new Lin(this.a.sub(o.a), this.m.sub(o.m)) }
  scale(k) { k = fr(k); return new Lin(this.a.mul(k), this.m.mul(k)) }
  /** Compare as if M were larger than any number: the M part decides first. */
  sign() { return this.m.sign() || this.a.sign() }
  isZero() { return this.sign() === 0 }
  cmp(o) { return this.sub(o).sign() }
  toString() {
    if (this.m.isZero()) return this.a.toString()
    const mPart = this.m.eq(1) ? 'M' : this.m.eq(-1) ? '−M' : `${this.m}M`
    if (this.a.isZero()) return mPart
    return `${mPart} ${this.a.sign() < 0 ? '−' : '+'} ${this.a.sign() < 0 ? this.a.neg() : this.a}`
  }
}

const L = (a, m = 0) => new Lin(a, m)

// ── the worked problems ─────────────────────────────────────────────────────

/**
 * The factory: two products, three plants (Hillier and Lieberman's Wyndor
 * Glass example). Profit 3 and 5 per batch; plant 1 has 4 hours, plant 2
 * has 12, plant 3 has 18.
 */
export const FACTORY = {
  sense: 'max',
  c: [3, 5],
  A: [[1, 0], [0, 2], [3, 2]],
  b: [4, 12, 18],
  rel: ['<=', '<=', '<='],
  names: ['x1', 'x2'],
}

/**
 * The diet: two foods, two nutrient minimums, least cost. Food 1 costs 2 and
 * food 2 costs 3 per unit; at least 6 units of nutrient A (1 and 3 per unit)
 * and 4 of nutrient B (2 and 1 per unit). The origin is not feasible.
 */
export const DIET = {
  sense: 'min',
  c: [2, 3],
  A: [[1, 3], [2, 1]],
  b: [6, 4],
  rel: ['>=', '>='],
  names: ['x1', 'x2'],
}

/** No point meets both: x1 + x2 cannot be at most 2 and at least 4. */
export const INFEASIBLE = {
  sense: 'max',
  c: [1, 1],
  A: [[1, 1], [1, 1]],
  b: [2, 4],
  rel: ['<=', '>='],
  names: ['x1', 'x2'],
}

/** The region is a strip between two parallel lines, running off to infinity along (1, 1), where Z keeps rising. */
export const UNBOUNDED = {
  sense: 'max',
  c: [1, 1],
  A: [[1, -1], [-1, 1]],
  b: [2, 1],
  rel: ['<=', '<='],
  names: ['x1', 'x2'],
}

/** The factory with profit 3 and 2: the objective is parallel to plant 3's edge. */
export const TIED = { ...FACTORY, c: [3, 2] }

/**
 * Beale's 1955 example, the classic LP on which the largest-coefficient rule
 * cycles: degenerate pivots that return to a basis already seen.
 */
export const BEALE = {
  sense: 'max',
  c: [0.75, -20, 0.5, -6],
  A: [[0.25, -8, -1, 9], [0.5, -12, -0.5, 3], [0, 0, 1, 0]],
  b: [0, 0, 1],
  rel: ['<=', '<=', '<='],
  names: ['x1', 'x2', 'x3', 'x4'],
}

/** The Klee-Minty cube in n dimensions, on which the largest-coefficient rule visits every vertex. */
export function kleeMinty(n) {
  const c = []
  const A = []
  const b = []
  for (let i = 0; i < n; i += 1) {
    c.push(2 ** (n - 1 - i))
    const row = []
    for (let j = 0; j < n; j += 1) row.push(j < i ? 2 ** (i - j + 1) : j === i ? 1 : 0)
    A.push(row)
    b.push(5 ** (i + 1))
  }
  return { sense: 'max', c, A, b, rel: A.map(() => '<='), names: c.map((_, i) => `x${i + 1}`) }
}

// ── the tableau ─────────────────────────────────────────────────────────────

/**
 * Lay out an LP as a tableau. Columns: decision variables, then slack or
 * surplus per row, then artificials. A row with a negative right-hand side is
 * multiplied by −1 first (and its relation flipped), so every b is >= 0.
 */
export function buildTableau(lp) {
  const m = lp.b.length
  const n = lp.c.length
  const names = lp.names ?? lp.c.map((_, i) => `x${i + 1}`)
  const rows = lp.A.map((r, i) => {
    const flip = lp.b[i] < 0
    const rel = flip ? ({ '<=': '>=', '>=': '<=', '=': '=' })[lp.rel[i]] : lp.rel[i]
    const k = flip ? -1 : 1
    return { a: r.map((v) => fr(v).mul(k)), b: fr(lp.b[i]).mul(k), rel }
  })
  const cols = names.map((name) => ({ name, kind: 'decision' }))
  const slackOf = []
  rows.forEach((r, i) => {
    if (r.rel === '=') { slackOf.push(-1); return }
    slackOf.push(cols.length)
    cols.push({ name: `${r.rel === '<=' ? 's' : 'e'}${i + 1}`, kind: r.rel === '<=' ? 'slack' : 'surplus', row: i })
  })
  const artOf = []
  rows.forEach((r, i) => {
    if (r.rel === '<=') { artOf.push(-1); return }
    artOf.push(cols.length)
    cols.push({ name: `a${i + 1}`, kind: 'artificial', row: i })
  })
  const T = rows.map((r, i) => {
    const line = cols.map(() => ZERO)
    r.a.forEach((v, j) => { line[j] = v })
    if (slackOf[i] >= 0) line[slackOf[i]] = r.rel === '<=' ? ONE : fr(-1)
    if (artOf[i] >= 0) line[artOf[i]] = ONE
    line.push(r.b)
    return line
  })
  const basis = rows.map((r, i) => (r.rel === '<=' ? slackOf[i] : artOf[i]))
  return { cols, T, basis, m, n, slackOf, artOf, rels: rows.map((r) => r.rel) }
}

/** Column costs for maximising, as Lin values. */
function costsFor(lp, tab, method, phase) {
  const sgn = lp.sense === 'min' ? -1 : 1
  return tab.cols.map((col, j) => {
    if (col.kind === 'artificial') {
      if (method === 'bigM') return L(0, -1)
      return phase === 1 ? L(-1) : L(0)
    }
    if (method === 'twoPhase' && phase === 1) return L(0)
    if (col.kind === 'decision') return L(fr(lp.c[j]).mul(sgn))
    return L(0)
  })
}

/** Reduced costs (row 0 of the tableau, Z − c form) and Z, priced from the basis. */
function price(T, basis, cost, active) {
  const width = T[0].length - 1
  const r = []
  for (let j = 0; j < width; j += 1) {
    if (!active[j]) { r.push(null); continue }
    let s = L(0)
    T.forEach((row, i) => { s = s.add(cost[basis[i]].scale(row[j])) })
    r.push(s.sub(cost[j]))
  }
  let z = L(0)
  T.forEach((row, i) => { z = z.add(cost[basis[i]].scale(row[width])) })
  return { r, z }
}

function pivotOn(T, pr, pc) {
  const p = T[pr][pc]
  const out = T.map((row) => row.slice())
  out[pr] = out[pr].map((v) => v.div(p))
  for (let i = 0; i < out.length; i += 1) {
    if (i === pr || out[i][pc].isZero()) continue
    const f = out[i][pc]
    out[i] = out[i].map((v, j) => v.sub(f.mul(out[pr][j])))
  }
  return out
}

const keyOf = (basis) => basis.join(',')

/**
 * Run the simplex method on one cost vector until optimal, unbounded or a
 * repeated basis (cycling). Records every tableau.
 */
function runPhase({ T, basis, cost, active, rule, phase, steps, maxPivots, seen }) {
  for (let guard = 0; guard <= maxPivots; guard += 1) {
    const { r, z } = price(T, basis, cost, active)
    const width = T[0].length - 1
    let enter = -1
    for (let j = 0; j < width; j += 1) {
      if (!active[j] || basis.includes(j) || r[j].sign() >= 0) continue
      if (enter < 0) { enter = j; if (rule === 'bland') break; continue }
      if (r[j].cmp(r[enter]) < 0) enter = j
    }
    const step = { T, basis: basis.slice(), r, z, phase, enter, leave: -1, ratios: null }
    steps.push(step)
    if (enter < 0) return { status: 'optimal', T, basis }

    const ratios = T.map((row) => (row[enter].sign() > 0 ? row[width].div(row[enter]) : null))
    step.ratios = ratios
    let leave = -1
    ratios.forEach((q, i) => {
      if (q === null) return
      if (leave < 0) { leave = i; return }
      const c = q.cmp(ratios[leave])
      if (c < 0) leave = i
      else if (c === 0 && rule === 'bland' && basis[i] < basis[leave]) leave = i
    })
    step.leave = leave
    if (leave < 0) return { status: 'unbounded', T, basis, ray: enter }

    T = pivotOn(T, leave, enter)
    basis = basis.slice()
    basis[leave] = enter
    const k = `${phase}:${keyOf(basis)}`
    if (seen.has(k)) {
      steps.push({ T, basis: basis.slice(), ...price(T, basis, cost, active), phase, enter: -1, leave: -1, ratios: null, repeat: true })
      return { status: 'cycling', T, basis }
    }
    seen.add(k)
  }
  return { status: 'stopped', T, basis }
}

/**
 * Solve an LP by the tableau simplex method.
 *
 * method: 'bigM' (artificials cost −M) or 'twoPhase' (phase 1 minimises the
 * sum of artificials); only matters when some row is >= or =.
 * rule: 'dantzig' (most negative reduced cost enters, lowest row breaks a
 * ratio tie) or 'bland' (lowest-index improving column enters, lowest-index
 * basic variable breaks a ratio tie; never cycles).
 *
 * Returns { status, steps, pivots, x, z, basis, cols, tab, cost }.
 * status: 'optimal' | 'infeasible' | 'unbounded' | 'cycling' | 'stopped'.
 */
export function simplex(lp, { method = 'bigM', rule = 'dantzig', maxPivots = 50 } = {}) {
  const tab = buildTableau(lp)
  const hasArt = tab.artOf.some((a) => a >= 0)
  const steps = []
  const seen = new Set([`1:${keyOf(tab.basis)}`, `2:${keyOf(tab.basis)}`])
  let T = tab.T
  let basis = tab.basis
  let active = tab.cols.map(() => true)
  let cost
  let res

  if (hasArt && method === 'twoPhase') {
    cost = costsFor(lp, tab, method, 1)
    res = runPhase({ T, basis, cost, active, rule, phase: 1, steps, maxPivots, seen })
    if (res.status !== 'optimal') return finish(lp, tab, res, steps, cost, active)
    const { z } = price(res.T, res.basis, cost, active)
    if (z.sign() < 0) return finish(lp, tab, { ...res, status: 'infeasible' }, steps, cost, active)
    T = res.T
    basis = res.basis
    // An artificial still basic at level zero: pivot it out on any usable
    // column, or leave the redundant row with its artificial fixed at 0.
    basis.forEach((bj, i) => {
      if (tab.cols[bj].kind !== 'artificial') return
      const j = tab.cols.findIndex((c, jj) => c.kind !== 'artificial' && !basis.includes(jj) && !T[i][jj].isZero())
      if (j >= 0) {
        T = pivotOn(T, i, j)
        basis = basis.slice()
        basis[i] = j
      }
    })
    active = tab.cols.map((c, j) => c.kind !== 'artificial' || basis.includes(j))
    cost = costsFor(lp, tab, method, 2)
    res = runPhase({ T, basis, cost, active, rule, phase: 2, steps, maxPivots, seen })
  } else {
    cost = costsFor(lp, tab, method, 2)
    res = runPhase({ T, basis, cost, active, rule, phase: 2, steps, maxPivots, seen })
  }
  return finish(lp, tab, res, steps, cost, active)
}

function finish(lp, tab, res, steps, cost, active) {
  const width = tab.cols.length
  const value = tab.cols.map(() => ZERO)
  res.basis.forEach((bj, i) => { value[bj] = res.T[i][width] })
  let status = res.status
  if (status === 'optimal' && res.basis.some((bj, i) => tab.cols[bj].kind === 'artificial' && !res.T[i][width].isZero())) {
    status = 'infeasible'
  }
  const x = value.slice(0, tab.n)
  let z = ZERO
  x.forEach((v, j) => { z = z.add(v.mul(lp.c[j])) })
  const pivots = steps.filter((s) => s.enter >= 0 && s.leave >= 0).length
  const last = steps[steps.length - 1]
  // Multiple optima: a nonbasic, non-artificial column priced at exactly 0.
  const tied = status === 'optimal' && last.r.some((rj, j) => rj && active[j] && !res.basis.includes(j)
    && tab.cols[j].kind !== 'artificial' && rj.isZero())
  return { status, steps, pivots, x, z, value, basis: res.basis, cols: tab.cols, tab, cost, active, tied }
}

/**
 * Shadow prices of an optimal max-with-<= or min-with->= problem: the value
 * of one more unit of each right-hand side, read off the optimal row 0 under
 * each row's slack (or surplus) column.
 */
export function shadowPrices(res) {
  // For a max problem the slack's row-0 entry is y_i. A min problem is solved
  // as max −c, and its surplus column carries −1, so the two sign changes
  // cancel and the surplus's row-0 entry is again the change in the optimum
  // per unit of b_i.
  const last = res.steps[res.steps.length - 1]
  return res.tab.slackOf.map((j) => (j < 0 ? null : last.r[j].a))
}

// ── the dual ────────────────────────────────────────────────────────────────

/**
 * The dual of a canonical LP: max c·x with A x <= b becomes min b·y with
 * Aᵀ y >= c, and the other way round. Only these two forms are built here,
 * the ones the chapter uses.
 */
export function dualOf(lp) {
  const At = lp.c.map((_, j) => lp.A.map((row) => row[j]))
  const names = lp.b.map((_, i) => `y${i + 1}`)
  if (lp.sense === 'max' && lp.rel.every((r) => r === '<=')) {
    return { sense: 'min', c: lp.b.slice(), A: At, b: lp.c.slice(), rel: lp.c.map(() => '>='), names }
  }
  if (lp.sense === 'min' && lp.rel.every((r) => r === '>=')) {
    return { sense: 'max', c: lp.b.slice(), A: At, b: lp.c.slice(), rel: lp.c.map(() => '<='), names }
  }
  throw new Error('dualOf builds only the canonical forms')
}

/** c·x for a candidate point. */
export function objectiveAt(lp, x) {
  return lp.c.reduce((s, cj, j) => s.add(fr(cj).mul(fr(x[j]))), ZERO)
}

/** True when x meets every constraint and is >= 0. */
export function isFeasible(lp, x) {
  if (x.some((v) => fr(v).sign() < 0)) return false
  return lp.A.every((row, i) => {
    const lhs = row.reduce((s, a, j) => s.add(fr(a).mul(fr(x[j]))), ZERO)
    const c = lhs.cmp(lp.b[i])
    return lp.rel[i] === '<=' ? c <= 0 : lp.rel[i] === '>=' ? c >= 0 : c === 0
  })
}

// ── the dual simplex ────────────────────────────────────────────────────────

/**
 * The dual simplex method for min c·x, A x >= b, x >= 0 with every c >= 0.
 * Rows are written −A x + s = −b, so the slack basis is optimal-looking
 * (dual feasible) but not feasible. Each step: the most negative right-hand
 * side leaves; among its negative entries, the column with the smallest
 * |reduced cost / entry| enters.
 */
export function dualSimplex(lp, { maxPivots = 20 } = {}) {
  if (lp.sense !== 'min' || !lp.rel.every((r) => r === '>=')) throw new Error('dual simplex here needs min with >= rows')
  const n = lp.c.length
  const cols = [...(lp.names ?? lp.c.map((_, i) => `x${i + 1}`)).map((name) => ({ name, kind: 'decision' })),
    ...lp.b.map((_, i) => ({ name: `s${i + 1}`, kind: 'slack' }))]
  let T = lp.A.map((row, i) => {
    const line = cols.map(() => ZERO)
    row.forEach((v, j) => { line[j] = fr(v).neg() })
    line[n + i] = ONE
    line.push(fr(lp.b[i]).neg())
    return line
  })
  let basis = lp.b.map((_, i) => n + i)
  const cost = cols.map((col, j) => L(col.kind === 'decision' ? fr(lp.c[j]).neg() : ZERO))
  const active = cols.map(() => true)
  const steps = []
  for (let g = 0; g <= maxPivots; g += 1) {
    const { r, z } = price(T, basis, cost, active)
    const w = cols.length
    let leave = -1
    T.forEach((row, i) => {
      if (row[w].sign() >= 0) return
      if (leave < 0 || row[w].lt(T[leave][w])) leave = i
    })
    const step = { T, basis: basis.slice(), r, z, leave, enter: -1, ratios: null }
    steps.push(step)
    if (leave < 0) break
    const ratios = T[leave].slice(0, w).map((a, j) => (a.sign() < 0 && !basis.includes(j) ? r[j].a.div(a).neg() : null))
    step.ratios = ratios
    let enter = -1
    ratios.forEach((q, j) => {
      if (q === null) return
      if (enter < 0 || q.lt(ratios[enter])) enter = j
    })
    step.enter = enter
    if (enter < 0) return { status: 'infeasible', steps, cols }
    T = pivotOn(T, leave, enter)
    basis = basis.slice()
    basis[leave] = enter
  }
  const last = steps[steps.length - 1]
  const x = cols.slice(0, n).map((_, j) => {
    const i = last.basis.indexOf(j)
    return i < 0 ? ZERO : last.T[i][cols.length]
  })
  let z = ZERO
  x.forEach((v, j) => { z = z.add(v.mul(lp.c[j])) })
  return { status: 'optimal', steps, cols, x, z, pivots: steps.length - 1 }
}

// ── the revised simplex, in matrix form ─────────────────────────────────────

/** Exact inverse of a square Frac matrix by Gauss-Jordan. */
export function inverse(M) {
  const n = M.length
  let A = M.map((row, i) => [...row.map((v) => fr(v)), ...M.map((_, j) => (i === j ? ONE : ZERO))])
  for (let c = 0; c < n; c += 1) {
    const p = A.findIndex((row, i) => i >= c && !row[c].isZero())
    if (p < 0) throw new Error('singular')
    if (p !== c) [A[p], A[c]] = [A[c], A[p]]
    A = pivotOn(A, c, c)
  }
  return A.map((row) => row.slice(n, 2 * n).map((v) => v))
}

const matVec = (M, v) => M.map((row) => row.reduce((s, a, j) => s.add(a.mul(v[j])), ZERO))
const vecMat = (v, M) => M[0].map((_, j) => M.reduce((s, row, i) => s.add(v[i].mul(row[j])), ZERO))

/**
 * The revised simplex's view of one basis: B (the basis columns of [A | I]),
 * B⁻¹, x_B = B⁻¹ b and the prices y = c_B B⁻¹. For a max-with-<= LP whose
 * basis is optimal, y are the shadow prices and y·b equals the optimum.
 */
export function revisedAt(lp, basisNames) {
  const tab = buildTableau(lp)
  const idx = basisNames.map((nm) => tab.cols.findIndex((c) => c.name === nm))
  const B = tab.T.map((row) => idx.map((j) => row[j]))
  const Binv = inverse(B)
  const b = tab.T.map((row) => row[row.length - 1])
  const xB = matVec(Binv, b)
  const cB = idx.map((j) => (tab.cols[j].kind === 'decision' ? fr(lp.c[j]) : ZERO))
  const y = vecMat(cB, Binv)
  return { B, Binv, xB, cB, y, idx }
}

// ── sensitivity ─────────────────────────────────────────────────────────────

/**
 * How far the right-hand side of row `row` can move before the optimal basis
 * changes, for a max-with-<= LP: x_B + Δ · (column `row` of B⁻¹) must stay
 * >= 0. Returns { low, high } as values of b itself (high may be Infinity).
 */
export function rhsRange(lp, row) {
  const res = simplex(lp)
  const names = res.basis.map((j) => res.cols[j].name)
  const { Binv, xB } = revisedAt(lp, names)
  let lo = -Infinity
  let hi = Infinity
  Binv.forEach((r, i) => {
    const a = r[row]
    if (a.isZero()) return
    const bound = xB[i].neg().div(a).valueOf()
    if (a.sign() > 0) lo = Math.max(lo, bound)
    else hi = Math.min(hi, bound)
  })
  const b0 = lp.b[row]
  return { low: b0 + lo, high: hi === Infinity ? Infinity : b0 + hi, basis: names }
}

// ── the graphical method (two variables) ───────────────────────────────────

/** Every boundary line of a 2D LP: its constraints, then x1 = 0 and x2 = 0. */
function lines2d(lp) {
  return [
    ...lp.A.map((row, i) => ({ a: fr(row[0]), b: fr(row[1]), c: fr(lp.b[i]), label: `constraint ${i + 1}` })),
    { a: ONE, b: ZERO, c: ZERO, label: 'x1 = 0' },
    { a: ZERO, b: ONE, c: ZERO, label: 'x2 = 0' },
  ]
}

/**
 * The corner points of a two-variable LP's feasible region, found as every
 * intersection of two boundary lines that meets all the constraints, with
 * the objective at each. Sorted counter-clockwise from the origin side.
 * Optional `box` = [X, Y] adds x1 <= X and x2 <= Y, to draw an unbounded
 * region inside a finite window.
 */
export function vertices(lp, box = null) {
  const ext = box ? {
    ...lp,
    A: [...lp.A, [1, 0], [0, 1]],
    b: [...lp.b, box[0], box[1]],
    rel: [...lp.rel, '<=', '<='],
  } : lp
  const ls = lines2d(ext)
  const pts = []
  for (let i = 0; i < ls.length; i += 1) {
    for (let j = i + 1; j < ls.length; j += 1) {
      const det = ls[i].a.mul(ls[j].b).sub(ls[i].b.mul(ls[j].a))
      if (det.isZero()) continue
      const x = ls[i].c.mul(ls[j].b).sub(ls[i].b.mul(ls[j].c)).div(det)
      const y = ls[i].a.mul(ls[j].c).sub(ls[i].c.mul(ls[j].a)).div(det)
      if (!isFeasible(ext, [x, y])) continue
      if (pts.some((p) => p.x.eq(x) && p.y.eq(y))) continue
      pts.push({ x, y, z: objectiveAt(lp, [x, y]) })
    }
  }
  if (pts.length > 2) {
    const cx = pts.reduce((s, p) => s + p.x.valueOf(), 0) / pts.length
    const cy = pts.reduce((s, p) => s + p.y.valueOf(), 0) / pts.length
    pts.sort((p, q) => Math.atan2(p.y.valueOf() - cy, p.x.valueOf() - cx) - Math.atan2(q.y.valueOf() - cy, q.x.valueOf() - cx))
  }
  return pts
}

/** The best corner point of a bounded 2D LP, or null if there is none. */
export function bestVertex(lp) {
  const vs = vertices(lp)
  if (!vs.length) return null
  const better = (p, q) => (lp.sense === 'max' ? p.z.gt(q.z) : p.z.lt(q.z))
  return vs.reduce((best, p) => (better(p, best) ? p : best))
}

// ── formatting for figures and the lab ──────────────────────────────────────

/** A value for a tableau cell: Frac or Lin to text. */
export const cell = (v) => (v == null ? '·' : v.toString())

/** The basic variables' names at one step. */
export const basisNames = (res, step) => step.basis.map((j) => res.cols[j].name)

/** A short description of each recorded pivot: "x2 enters, s2 leaves". */
export function pivotLog(res) {
  return res.steps.filter((s) => s.enter >= 0 && s.leave >= 0).map((s) => ({
    enter: res.cols[s.enter].name,
    leave: res.cols[s.basis[s.leave]].name,
    phase: s.phase,
  }))
}

/** The decision variables' values at one recorded step: the corner the tableau stands on. */
export function pointAt(res, step) {
  const width = res.cols.length
  return res.cols.slice(0, res.tab.n).map((_, j) => {
    const i = step.basis.indexOf(j)
    return i < 0 ? ZERO : step.T[i][width]
  })
}

/**
 * Every basic solution of a max-with-<= LP: choose m of the columns of
 * [A | I] as the basis, set the rest to 0, solve. Feasible ones (all values
 * >= 0) are exactly the corner points of the region.
 */
export function basicSolutions(lp) {
  const tab = buildTableau(lp)
  const m = tab.m
  const k = tab.cols.length
  const out = []
  const choose = (start, picked) => {
    if (picked.length === m) {
      const B = tab.T.map((row) => picked.map((j) => row[j]))
      let Binv
      try { Binv = inverse(B) } catch { out.push({ basis: picked.map((j) => tab.cols[j].name), singular: true }); return }
      const xB = matVec(Binv, tab.T.map((row) => row[k]))
      const value = tab.cols.map(() => ZERO)
      picked.forEach((j, i) => { value[j] = xB[i] })
      out.push({
        basis: picked.map((j) => tab.cols[j].name),
        x: value.slice(0, tab.n),
        values: value,
        feasible: xB.every((v) => v.sign() >= 0),
      })
      return
    }
    for (let j = start; j < k; j += 1) choose(j + 1, [...picked, j])
  }
  choose(0, [])
  return out
}
