// Brief, guided code track and lab wiring for one project workspace.
// One module per project so /projects/:slug downloads only its own brief;
// see ../projectWorkspaces.js for the loader that maps slugs to these files.
//
// Convention shared with the Lab (components/projects/SurfaceCodeLab.jsx) and
// lib/quantum/surfaceCode.js: data qubit q sits at row q // d, column q % d;
// only X errors are tracked, so the Z-type checks are the ones that fire; the
// Z checks are the interior faces with row + column even plus weight-2 caps on
// the top (odd columns) and bottom (even columns) edges, which leaves column 0
// and column d-1 as the two boundaries an X chain can end at unseen.

// The starter code carries each missing line as a comment, so the checks read
// only the lines that will run.
const live = (code) => code.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
const num = (stdout, re) => { const m = stdout.match(re); return m ? parseFloat(m[1]) : null }

const IMPORTS = `from collections import deque
from functools import lru_cache`

const LATTICE = `def z_stabilizers(d):
    """Z-type checks, the ones that fire on X errors."""
    q = lambda r, c: r * d + c
    out = [[q(r, c), q(r, c + 1), q(r + 1, c), q(r + 1, c + 1)]
           for r in range(d - 1) for c in range(d - 1) if (r + c) % 2 == 0]
    out += [[q(0, c), q(0, c + 1)] for c in range(1, d - 1, 2)]
    out += [[q(d - 1, c), q(d - 1, c + 1)] for c in range(0, d - 1, 2)]
    return out

def x_stabilizers(d):
    """The complementary colouring, with its caps on the left and right edges."""
    q = lambda r, c: r * d + c
    out = [[q(r, c), q(r, c + 1), q(r + 1, c), q(r + 1, c + 1)]
           for r in range(d - 1) for c in range(d - 1) if (r + c) % 2 == 1]
    out += [[q(r, 0), q(r + 1, 0)] for r in range(0, d - 1, 2)]
    out += [[q(r, d - 1), q(r + 1, d - 1)] for r in range(1, d - 1, 2)]
    return out`

const GRAPH = `def syndrome(checks, errors):
    """One bit per check: does it hold an odd number of the flipped qubits."""
    return [len(set(c) & errors) % 2 for c in checks]

@lru_cache(maxsize=None)
def matching_graph(d):
    """Built once per distance, because the decoder asks for it on every
    shot. (neighbours, boundary). neighbours[i] lists (j, qubit) for every qubit
    shared by checks i and j; boundary[i] lists (qubit, side) for every qubit
    check i owns on its own, which is where a chain can end unseen."""
    checks = z_stabilizers(d)
    owners = {}
    for i, c in enumerate(checks):
        for q in c:
            owners.setdefault(q, []).append(i)
    neighbours = [[] for _ in checks]
    boundary = [[] for _ in checks]
    for q in sorted(owners):
        own = owners[q]
        if len(own) == 2:
            neighbours[own[0]].append((own[1], q))
            neighbours[own[1]].append((own[0], q))
        else:
            boundary[own[0]].append((q, "L" if q % d == 0 else "R"))
    return neighbours, boundary

def with_boundary(neighbours, boundary):
    """The same graph plus one extra node "B" for the open edges, joined to
    every check that owns a lone qubit. Matching a defect to "B" is the
    decoder saying the chain ran off the lattice."""
    ext = {i: list(n) for i, n in enumerate(neighbours)}
    ext["B"] = []
    for i, b in enumerate(boundary):
        if b:
            ext[i] = ext[i] + [("B", b[0][0])]
            ext["B"].append((i, b[0][0]))
    return ext

def bfs(graph, sources):
    """Shortest hop count from any source, with the route back. One hop is one
    data qubit, so a hop count is the weight of an error chain."""
    dist = {s: 0 for s in sources}
    came = {}
    queue = deque(sources)
    while queue:
        u = queue.popleft()
        for v, q in graph[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                came[v] = (u, q)
                queue.append(v)
    return dist, came

def route(came, dst):
    """The qubits along the route back to whichever source BFS started from."""
    qs, cur = [], dst
    while cur in came:
        cur, q = came[cur]
        qs.append(q)
    return qs`

const DISTANCE = `def shortest_logical(d):
    """The lightest X chain that flips the logical qubit and lights nothing:
    a shortest route from the left boundary to the right boundary."""
    neighbours, boundary = matching_graph(d)
    best = None
    for i, b in enumerate(boundary):
        if not any(s == "L" for _, s in b):
            continue
        dist, came = bfs(neighbours, [i])
        for j, bj in enumerate(boundary):
            if j in dist and any(s == "R" for _, s in bj):
                chain = [b[0][0]] + route(came, j) + [bj[0][0]]
                if best is None or len(chain) < len(best):
                    best = chain
    return best`

const DECODER = `def decode(d, lit):
    """Minimum-weight matching over the lit checks. Each defect may pair with
    another defect or run off to the boundary, so every defect gets its own
    boundary node and the boundary nodes are joined at no cost. Returns the
    set of qubits to flip back."""
    if not lit:
        return set()
    neighbours, boundary = matching_graph(d)
    graph = with_boundary(neighbours, boundary)
    bdist, bcame = bfs(graph, ["B"])
    routes = {a: bfs(neighbours, [a]) for a in lit}

    m = nx.Graph()
    for a in lit:
        m.add_edge(a, ("b", a), weight=-bdist[a])
    for i, a in enumerate(lit):
        for b in lit[i + 1:]:
            m.add_edge(a, b, weight=-routes[a][0][b])
            m.add_edge(("b", a), ("b", b), weight=0)

    correction = set()
    for u, v in nx.max_weight_matching(m, maxcardinality=True):
        if isinstance(u, tuple) and isinstance(v, tuple):
            continue
        if isinstance(u, tuple) or isinstance(v, tuple):
            a = v if isinstance(u, tuple) else u
            qs = route(bcame, a)
        else:
            a, b = (u, v) if u in routes else (v, u)
            qs = route(routes[a][1], b)
        correction ^= set(qs)
    return correction

def logical_flipped(d, residual):
    """Z_L is column 0. A residual with no syndrome flipped the logical qubit
    exactly when it overlaps that column an odd number of times."""
    return len(residual & {r * d for r in range(d)}) % 2 == 1`

export default {
    slug: 'surface-code-logical-qubit',
    level: 'advanced',
    levelLabel: 'Advanced',
    tag: 'Error Correction',
    title: 'Build a Logical Qubit with a Surface Code',
    estimate: '90 to 120 min',
    summary:
      'A physical qubit fails about once in a thousand operations. A useful algorithm needs a billion. The surface code closes that gap by spreading one logical qubit over a grid of physical ones and repeatedly measuring parity checks that reveal where errors are without revealing what the state is. A decoder turns those parity bits into a guess at the error. You will build the code from its checks, prove its distance by finding the lightest chain it cannot see, write a real minimum-weight matching decoder, and then measure the number the whole field turns on: the threshold, below which every extra layer of qubits makes the logical qubit better, and above which it makes it worse.',
    concepts: ['Stabilizer formalism', 'Syndrome extraction', 'Minimum-weight matching', 'Code distance', 'Threshold theorem'],
    objectives: [
      'Lay out the rotated surface code and check that all d^2 - 1 of its parity checks commute, so they can be measured together and repeatedly.',
      'Explain why measuring a check tells you nothing about the logical state, and why the grid has exactly two boundaries an error chain can end at unseen.',
      'Turn a syndrome into a shortest-path problem and write a minimum-weight matching decoder over the check graph.',
      'Find the code distance by search rather than by assumption, and build the smallest set of errors that defeats the decoder.',
      'Measure the logical error rate against the physical error rate for distance 3, 5 and 7, and read off the crossing and the suppression factor Lambda.',
      'Simulate the real syndrome-extraction circuit with Stim and say how much of the threshold measuring the checks costs you.',
    ],
    steps: [
      {
        title: 'Measure the parity, never the value',
        body:
          'Reading a qubit destroys its superposition, so error correction cannot work by looking. It works by measuring operators that commute with the information. In the surface code each parity check is a product of Pauli operators on a small patch of neighbouring qubits, and its outcome says only whether that patch holds an even or an odd number of errors. Two checks can be measured at the same time, over and over, only if they commute, and the layout is chosen so they do: any two checks share either no qubits or exactly two. The first thing to build, and the first thing to verify, is that property.',
        workbench: 'code',
      },
      {
        title: 'The lattice, and why it has two kinds of edge',
        body:
          'Put d \\times d data qubits on a square grid. Colour the faces like a chessboard: the faces of one colour are Z-type checks, which fire on X errors, and the other colour are X-type checks, which fire on Z errors. Along the top and bottom edges add weight-2 Z checks, and along the left and right edges add weight-2 X checks. Count what that costs: d^2 data qubits and d^2 - 1 checks, each needing its own ancilla qubit, for one logical qubit. At d = 5 that is 49 physical qubits for one good one, and the arithmetic is why fault tolerance is expensive.',
        workbench: 'code',
      },
      {
        title: 'A chain lights only its ends',
        body:
          'Flip one data qubit. Every Z check holding it now counts an odd number of errors and fires. Flip its neighbour too, and every check holding both counts two and goes quiet again. So a connected chain of X errors lights only the checks at its two ends. That is the whole reason the syndrome is small and readable: the decoder never sees the chain, only its endpoints. Open the Lab and click qubits to see it. Notice which qubits light only one check: those sit on column 0 and column d-1, where a chain can stop without any check noticing, and those two columns are the boundaries everything that follows turns on.',
        workbench: 'lab',
      },
      {
        title: 'Decoding is a shortest-path problem',
        body:
          'Build a graph whose nodes are the Z checks and whose edges are the data qubits: a qubit owned by two checks is an edge between them, a qubit owned by one check is an edge from that check to the open boundary. An error chain is then a path, its weight is the number of qubits it flips, and the lit checks are the odd-degree endpoints. Independent errors of probability p make a weight-w chain cost p^w, so the most likely explanation of a syndrome is the lightest set of paths that pairs up every lit check, each pair joined or sent to the boundary. That is a minimum-weight perfect matching, which Edmonds solved in 1965, and it is what every serious surface-code decoder still approximates.',
        workbench: 'code',
      },
      {
        title: 'Distance, and the smallest way to lose',
        body:
          'Error plus correction always has zero syndrome, so it is either a product of checks, which does nothing, or a chain running from one boundary to the other, which is the logical X operator. The code distance is the weight of the lightest such crossing chain, and for this layout it is d. So a code of distance d corrects any \\lfloor (d-1)/2 \\rfloor errors and can be defeated by \\lceil d/2 \\rceil well placed ones: take half a crossing chain, and the decoder completes it the short way, which is the other half. In the Lab press Paint the smallest failure to watch exactly that happen, at d = 3, 5 and 7.',
        workbench: 'lab',
      },
      {
        title: 'The threshold',
        body:
          'One lattice proves nothing, so sample thousands. Below a critical physical error rate the lightest wrong chain needs more errors than the lightest right one, and raising d suppresses the logical error rate by a factor Lambda per step; above it, more qubits only supply more places to fail, and the curves for d = 3, 5 and 7 cross. Under the friendly model used here, where each qubit takes an independent error and the syndrome is read once and read perfectly, the crossing sits near 10%. Run the sweep in the Lab, then reproduce it yourself in code and measure Lambda where it matters, well below the crossing.',
        workbench: 'lab',
      },
      {
        title: 'What measuring the checks really costs',
        body:
          'The friendly model charges nothing for reading the syndrome. In reality each round of syndrome extraction is four two-qubit gates on every data qubit, a reset and a measurement on every ancilla, and each of those can fail, including the measurement itself, which is why the syndrome has to be read d times and matched in three dimensions. Paying for all of it drops the threshold from around 10% to around 1%. In the last code step Stim builds the real circuit and you decode its detection events, which is the number to compare against hardware: Google reported Lambda = 2.14 in 2024, the first surface code that got better with every step in distance.',
        workbench: 'code',
      },
    ],
    codeTrack: [
      {
        title: 'Lay out the code',
        goal: 'Write the two check builders for the rotated surface code, then verify the three things that make it a code: the counts, the commutation of every pair of checks, and the two open columns.',
        hint: 'z_stabilizers(d) returns interior faces [q(r,c), q(r,c+1), q(r+1,c), q(r+1,c+1)] for every r, c below d-1 with (r + c) even, then the weight-2 pairs [q(0,c), q(0,c+1)] for odd c and [q(d-1,c), q(d-1,c+1)] for even c. x_stabilizers(d) is the same with (r + c) odd, and its weight-2 pairs are [q(r,0), q(r+1,0)] for even r and [q(r,d-1), q(r+1,d-1)] for odd r. Two Pauli checks of different type commute when they share an even number of qubits.',
        code: `# Step 1: the rotated surface code, as a list of parity checks
# d*d data qubits on a grid, qubit q at row q // d and column q % d.
# Z-type checks fire on X errors, X-type checks fire on Z errors, and the two
# families have to commute or they cannot be measured together.

def z_stabilizers(d):
    """Z-type checks, the ones that fire on X errors.

    Interior weight-4 faces at every (r, c) below d-1 where r + c is even,
    plus weight-2 caps along the top edge (odd columns) and the bottom edge
    (even columns). Each check is a list of data qubit indices.
    """
    # TODO: build and return the list of Z checks
    return []

def x_stabilizers(d):
    """The complementary colouring: interior faces where r + c is odd, with
    weight-2 caps on the left edge (even rows) and the right edge (odd rows).
    """
    # TODO: build and return the list of X checks
    return []

for d in (3, 5, 7):
    z, x = z_stabilizers(d), x_stabilizers(d)
    clash = sum(1 for a in z for b in x if len(set(a) & set(b)) % 2)
    print(f"d={d}: {d*d} data, {len(z)} Z-checks, {len(x)} X-checks, "
          f"{len(z)+len(x)} ancilla, clashing pairs {clash}")

# Which data qubits does only one Z check own? Those are where an X chain can
# stop without lighting anything.
d = 5
owners = {}
for c in z_stabilizers(d):
    for q in c:
        owners[q] = owners.get(q, 0) + 1
lone = sorted(q for q in range(d * d) if owners.get(q, 0) == 1)
print(f"d=5 lone qubits: {len(lone)}, columns {sorted(set(q % d for q in lone))}")
`,
        solution: `# Step 1: the rotated surface code, as a list of parity checks
# d*d data qubits on a grid, qubit q at row q // d and column q % d.
# Z-type checks fire on X errors, X-type checks fire on Z errors, and the two
# families have to commute or they cannot be measured together.

${LATTICE}

for d in (3, 5, 7):
    z, x = z_stabilizers(d), x_stabilizers(d)
    clash = sum(1 for a in z for b in x if len(set(a) & set(b)) % 2)
    print(f"d={d}: {d*d} data, {len(z)} Z-checks, {len(x)} X-checks, "
          f"{len(z)+len(x)} ancilla, clashing pairs {clash}")

# Which data qubits does only one Z check own? Those are where an X chain can
# stop without lighting anything.
d = 5
owners = {}
for c in z_stabilizers(d):
    for q in c:
        owners[q] = owners.get(q, 0) + 1
lone = sorted(q for q in range(d * d) if owners.get(q, 0) == 1)
print(f"d=5 lone qubits: {len(lone)}, columns {sorted(set(q % d for q in lone))}")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const rows = [...stdout.matchAll(/d=(\d): (\d+) data, (\d+) Z-checks, (\d+) X-checks, (\d+) ancilla, clashing pairs (\d+)/g)]
          if (rows.length < 3) return { pass: false, message: 'Print one line for d = 3, 5 and 7.' }
          const want = { 3: [9, 4, 4, 8], 5: [25, 12, 12, 24], 7: [49, 24, 24, 48] }
          for (const r of rows) {
            const d = r[1]
            const got = [Number(r[2]), Number(r[3]), Number(r[4]), Number(r[5])]
            if (!want[d]) continue
            if (got[1] === 0) return { pass: false, message: `No Z checks at d = ${d}. Build the interior faces where r + c is even, then the weight-2 caps.` }
            if (got[1] !== want[d][1] || got[2] !== want[d][2]) {
              return { pass: false, message: `At d = ${d} there should be ${want[d][1]} Z checks and ${want[d][2]} X checks; you have ${got[1]} and ${got[2]}. Check the ranges on the weight-2 caps.` }
            }
            if (got[3] !== want[d][3]) return { pass: false, message: `At d = ${d} the two families should total ${want[d][3]} checks, one per ancilla, for ${d * d} data qubits.` }
            if (Number(r[6]) !== 0) return { pass: false, message: `At d = ${d}, ${r[6]} pairs of checks share an odd number of qubits, so they do not commute and cannot be measured together. The caps are on the wrong edges or the wrong parity.` }
          }
          const lone = stdout.match(/d=5 lone qubits: (\d+), columns \[([^\]]*)\]/)
          if (!lone) return { pass: false, message: 'Print the count of qubits owned by exactly one Z check at d = 5, and which columns they sit in.' }
          if (Number(lone[1]) !== 10 || lone[2].replace(/\s/g, '') !== '0,4') {
            return { pass: false, message: `Expected 10 lone qubits at d = 5, in columns 0 and 4; got ${lone[1]} in columns ${lone[2]}. Those two columns are the open boundaries.` }
          }
          return { pass: true, message: 'A real code: 49 qubits for one logical qubit at d = 5, every check commuting with every other, and two open columns. Now read a syndrome.' }
        },
      },
      {
        title: 'The matching graph, and the distance',
        goal: 'Turn the checks into a graph whose edges are data qubits, then find the code distance by searching for the lightest chain that crosses the lattice without lighting anything.',
        hint: 'A qubit owned by two checks is an edge between them; a qubit owned by one is an edge to the boundary node "B". shortest_logical(d) runs bfs from each check touching the left boundary and keeps the shortest chain that reaches a check touching the right boundary, counting the two boundary qubits at the ends.',
        code: `# Step 2: from checks to a graph, and from the graph to the distance
import itertools

${IMPORTS}

${LATTICE}

${GRAPH}

def shortest_logical(d):
    """The lightest X chain that flips the logical qubit and lights nothing:
    a shortest route from the left boundary to the right boundary. Returns the
    list of data qubits it flips.
    """
    neighbours, boundary = matching_graph(d)
    # TODO: for each check touching the left boundary, bfs across the lattice
    # and keep the shortest chain reaching a check that touches the right
    # boundary. The chain is that check's left qubit, the route between, and
    # the far check's right qubit.
    return []

for d in (3, 5, 7):
    chain = shortest_logical(d)
    lit = sum(syndrome(z_stabilizers(d), set(chain)))
    print(f"d={d}: distance {len(chain)}, chain {sorted(chain)}, checks lit {lit}")

# How loud is a single error?
d = 5
checks = z_stabilizers(d)
loud = [sum(syndrome(checks, {q})) for q in range(d * d)]
print(f"d=5 single errors lighting one check: {loud.count(1)}, two checks: {loud.count(2)}, none: {loud.count(0)}")
`,
        solution: `# Step 2: from checks to a graph, and from the graph to the distance
import itertools

${IMPORTS}

${LATTICE}

${GRAPH}

${DISTANCE}

for d in (3, 5, 7):
    chain = shortest_logical(d)
    lit = sum(syndrome(z_stabilizers(d), set(chain)))
    print(f"d={d}: distance {len(chain)}, chain {sorted(chain)}, checks lit {lit}")

# How loud is a single error?
d = 5
checks = z_stabilizers(d)
loud = [sum(syndrome(checks, {q})) for q in range(d * d)]
print(f"d=5 single errors lighting one check: {loud.count(1)}, two checks: {loud.count(2)}, none: {loud.count(0)}")
`,
        validate: ({ stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const rows = [...stdout.matchAll(/d=(\d): distance (\d+), chain \[([^\]]*)\], checks lit (\d+)/g)]
          if (rows.length < 3) return { pass: false, message: 'Print a distance for d = 3, 5 and 7.' }
          for (const r of rows) {
            const d = Number(r[1])
            const dist = Number(r[2])
            if (dist === 0) return { pass: false, message: 'shortest_logical returned an empty chain. Start the search at the checks that touch the left boundary.' }
            if (dist < d) return { pass: false, message: `A chain of weight ${dist} at d = ${d} would mean the distance is below ${d}. Every crossing chain needs at least one qubit in each of the ${d} columns, so the search has gone wrong.` }
            if (dist > d) return { pass: false, message: `The lightest crossing chain at d = ${d} has weight ${d}, not ${dist}. Remember to count the two boundary qubits at the ends.` }
            if (Number(r[4]) !== 0) return { pass: false, message: `The crossing chain at d = ${d} lights ${r[4]} checks, so it is not a silent one. A chain lights only its ends, and both ends must be on an open boundary.` }
          }
          const loud = stdout.match(/d=5 single errors lighting one check: (\d+), two checks: (\d+), none: (\d+)/)
          if (!loud) return { pass: false, message: 'Print how many single errors light one check, two checks and none, at d = 5.' }
          if (Number(loud[3]) !== 0) return { pass: false, message: 'Some single error lights no check at all, which cannot happen: every data qubit is owned by at least one Z check.' }
          if (Number(loud[1]) !== 10 || Number(loud[2]) !== 15) {
            return { pass: false, message: `Expected 10 single errors lighting one check and 15 lighting two; got ${loud[1]} and ${loud[2]}.` }
          }
          return { pass: true, message: 'Distance found by search, not assumed: d = 3, 5 and 7 each need exactly d errors to cross unseen. Now write the decoder.' }
        },
      },
      {
        title: 'Write the matching decoder',
        goal: 'Pair up the lit checks along the lightest chains, using Edmonds matching, then prove by exhaustion that the decoder corrects every error set the distance promises, and find the smallest set it cannot.',
        hint: 'Give every defect a private boundary node ("b", a) at the boundary distance, and join the boundary nodes to each other at weight 0 so any subset of defects can run off the lattice. networkx.max_weight_matching maximises, so pass negative weights, and use maxcardinality=True.',
        code: `# Step 3: minimum-weight matching, and what it can and cannot fix
import itertools
import networkx as nx

${IMPORTS}

${LATTICE}

${GRAPH}

${DISTANCE}

def decode(d, lit):
    """Minimum-weight matching over the lit checks. Each defect may pair with
    another defect or run off to the boundary. Returns the set of qubits to
    flip back.
    """
    if not lit:
        return set()
    neighbours, boundary = matching_graph(d)
    graph = with_boundary(neighbours, boundary)
    bdist, bcame = bfs(graph, ["B"])
    routes = {a: bfs(neighbours, [a]) for a in lit}

    # TODO: build the matching graph and read the correction off the matching.
    #   node a to ("b", a) with weight -bdist[a]
    #   node a to node b with weight -routes[a][0][b]
    #   ("b", a) to ("b", b) with weight 0
    # then for each matched pair, exclusive-or in the qubits on its route.
    return set()

def logical_flipped(d, residual):
    """Z_L is column 0. A residual with no syndrome flipped the logical qubit
    exactly when it overlaps that column an odd number of times."""
    return len(residual & {r * d for r in range(d)}) % 2 == 1

for d in (3, 5):
    checks = z_stabilizers(d)
    k = (d - 1) // 2
    tested = bad = stuck = 0
    for combo in itertools.combinations(range(d * d), k):
        e = set(combo)
        correction = decode(d, [i for i, v in enumerate(syndrome(checks, e)) if v])
        residual = e ^ correction
        tested += 1
        stuck += any(syndrome(checks, residual))
        bad += logical_flipped(d, residual)
    print(f"d={d}: {tested} sets of {k} errors, still lit {stuck}, logical errors {bad}")

# The smallest set that beats it: half of a shortest crossing chain.
for d in (3, 5, 7):
    chain = shortest_logical(d)
    half = set(chain[:(d + 1) // 2])
    correction = decode(d, [i for i, v in enumerate(syndrome(z_stabilizers(d), half)) if v])
    residual = half ^ correction
    print(f"d={d}: {len(half)} errors, correction weight {len(correction)}, "
          f"residual weight {len(residual)}, logical error {logical_flipped(d, residual)}")
`,
        solution: `# Step 3: minimum-weight matching, and what it can and cannot fix
import itertools
import networkx as nx

${IMPORTS}

${LATTICE}

${GRAPH}

${DISTANCE}

${DECODER}

for d in (3, 5):
    checks = z_stabilizers(d)
    k = (d - 1) // 2
    tested = bad = stuck = 0
    for combo in itertools.combinations(range(d * d), k):
        e = set(combo)
        correction = decode(d, [i for i, v in enumerate(syndrome(checks, e)) if v])
        residual = e ^ correction
        tested += 1
        stuck += any(syndrome(checks, residual))
        bad += logical_flipped(d, residual)
    print(f"d={d}: {tested} sets of {k} errors, still lit {stuck}, logical errors {bad}")

# The smallest set that beats it: half of a shortest crossing chain.
for d in (3, 5, 7):
    chain = shortest_logical(d)
    half = set(chain[:(d + 1) // 2])
    correction = decode(d, [i for i, v in enumerate(syndrome(z_stabilizers(d), half)) if v])
    residual = half ^ correction
    print(f"d={d}: {len(half)} errors, correction weight {len(correction)}, "
          f"residual weight {len(residual)}, logical error {logical_flipped(d, residual)}")
`,
        validate: ({ code: source, stdout, stderr }) => {
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const code = live(source)
          if (!/max_weight_matching/.test(code)) return { pass: false, message: 'Use networkx.max_weight_matching to pair the defects.' }
          const rows = [...stdout.matchAll(/d=(\d): (\d+) sets of (\d+) errors, still lit (\d+), logical errors (\d+)/g)]
          if (rows.length < 2) return { pass: false, message: 'Print the exhaustive result for d = 3 and d = 5.' }
          const counts = { 3: 9, 5: 300 }
          for (const r of rows) {
            if (Number(r[2]) !== counts[r[1]]) return { pass: false, message: `At d = ${r[1]} there are ${counts[r[1]]} error sets of that size, not ${r[2]}.` }
            if (Number(r[4]) !== 0) return { pass: false, message: `At d = ${r[1]}, ${r[4]} residuals still light a check, so the correction does not match the syndrome. Each matched pair contributes the qubits on its route.` }
            if (Number(r[5]) !== 0) return { pass: false, message: `At d = ${r[1]} the decoder lost ${r[5]} of the ${r[2]} cases, and a distance-${r[1]} code must correct every one of them. A common cause is matching every defect to another defect: some of them belong on the boundary.` }
          }
          const fails = [...stdout.matchAll(/d=(\d): (\d+) errors, correction weight (\d+), residual weight (\d+), logical error (\w+)/g)]
          if (fails.length < 3) return { pass: false, message: 'Print the half-chain result for d = 3, 5 and 7.' }
          for (const f of fails) {
            const d = Number(f[1])
            if (Number(f[4]) !== d) return { pass: false, message: `At d = ${d} the half chain plus its correction should leave a residual of weight ${d}, the logical operator; it left ${f[4]}.` }
            if (f[5] !== 'True') return { pass: false, message: `At d = ${d} half a crossing chain should defeat the decoder. Check logical_flipped: Z_L is column 0.` }
          }
          return { pass: true, message: 'Every set of (d-1)/2 errors corrected, and exactly (d+1)/2 needed to break it. That is the distance, proved rather than quoted. Now measure the threshold.' }
        },
      },
      {
        title: 'Measure the threshold',
        goal: 'Sample thousands of random lattices at each physical error rate for distance 3 and distance 5, plot the logical error rate on a log axis, and read off both the crossing and the suppression factor Lambda well below it. The Lab runs the same sweep with distance 7 as well, which is slower than a pure-Python decoder can afford here.',
        hint: 'Buy trials where the failures are rare: 8000 at p = 1% and 2%, 1200 above 4%. Lambda is the ratio of two distances at the same p, and it only means anything below the crossing; at p = 16% it comes out below 1, which is the point.',
        code: `# Step 4: the threshold, by Monte Carlo
import numpy as np
import networkx as nx
import matplotlib.pyplot as plt

${IMPORTS}

${LATTICE}

${GRAPH}

${DECODER}

RATES = [0.01, 0.02, 0.04, 0.07, 0.11, 0.16]

def trials_for(p):
    return 8000 if p <= 0.02 else 3000 if p <= 0.04 else 1200

def logical_error_rate(d, p, trials, rng):
    """Fraction of random lattices where error plus correction crosses."""
    checks = z_stabilizers(d)
    fails = 0
    for _ in range(trials):
        # TODO: flip each of the d*d data qubits with probability p, read the
        # syndrome, decode it, and count a failure when the residual flips the
        # logical qubit.
        pass
    return fails / trials

rng = np.random.default_rng(0)
curves = {}
for d in (3, 5):
    curves[d] = [logical_error_rate(d, p, trials_for(p), rng) for p in RATES]
    shown = " ".join(f"{r:.2e}" for r in curves[d])
    print(f"d={d}: {shown}")

def ratio(a, b):
    return a / b if b else float("inf")

print(f"Lambda from d=3 to d=5 at p=2%: {ratio(curves[3][1], curves[5][1]):.2f}")
print(f"Lambda from d=3 to d=5 at p=16%: {ratio(curves[3][-1], curves[5][-1]):.2f}")

plt.figure()
for d in (3, 5):
    plt.plot([100 * p for p in RATES], curves[d], marker="o", label=f"d = {d}")
plt.yscale("log")
plt.xlabel("physical error rate p (%)")
plt.ylabel("logical error rate")
plt.title("Code-capacity threshold")
plt.legend()
`,
        solution: `# Step 4: the threshold, by Monte Carlo
import numpy as np
import networkx as nx
import matplotlib.pyplot as plt

${IMPORTS}

${LATTICE}

${GRAPH}

${DECODER}

RATES = [0.01, 0.02, 0.04, 0.07, 0.11, 0.16]

def trials_for(p):
    return 8000 if p <= 0.02 else 3000 if p <= 0.04 else 1200

def logical_error_rate(d, p, trials, rng):
    """Fraction of random lattices where error plus correction crosses."""
    checks = z_stabilizers(d)
    fails = 0
    for _ in range(trials):
        e = {q for q in range(d * d) if rng.random() < p}
        correction = decode(d, [i for i, v in enumerate(syndrome(checks, e)) if v])
        fails += logical_flipped(d, e ^ correction)
    return fails / trials

rng = np.random.default_rng(0)
curves = {}
for d in (3, 5):
    curves[d] = [logical_error_rate(d, p, trials_for(p), rng) for p in RATES]
    shown = " ".join(f"{r:.2e}" for r in curves[d])
    print(f"d={d}: {shown}")

def ratio(a, b):
    return a / b if b else float("inf")

print(f"Lambda from d=3 to d=5 at p=2%: {ratio(curves[3][1], curves[5][1]):.2f}")
print(f"Lambda from d=3 to d=5 at p=16%: {ratio(curves[3][-1], curves[5][-1]):.2f}")

plt.figure()
for d in (3, 5):
    plt.plot([100 * p for p in RATES], curves[d], marker="o", label=f"d = {d}")
plt.yscale("log")
plt.xlabel("physical error rate p (%)")
plt.ylabel("logical error rate")
plt.title("Code-capacity threshold")
plt.legend()
`,
        validate: ({ stdout, stderr, imageCount }) => {
          const curves = {}
          for (const m of stdout.matchAll(/d=(\d): ([\d.e+\- ]+)/g)) {
            curves[m[1]] = m[2].trim().split(/\s+/).map(Number)
          }
          if (!curves['3'] || !curves['5']) return { pass: false, message: 'Print a row of rates for d = 3 and d = 5.' }
          if (curves['3'].every((v) => v === 0)) return { pass: false, message: 'Every rate is zero, so logical_error_rate never counted a failure. It still returns the placeholder.' }
          // The stderr check sits below the zero test on purpose: an all-zero
          // run makes matplotlib warn about the log axis, and that warning
          // must not hide what is actually missing.
          if (stderr && stderr.trim() && !/UserWarning/.test(stderr)) return { pass: false, message: 'Fix the error above first.' }
          if (!(curves['3'][0] > 3e-4 && curves['3'][0] < 6e-3)) {
            return { pass: false, message: `At p = 1% the d = 3 rate should be around one in a thousand; you have ${curves['3'][0]}. Each qubit flips independently with probability p, and a failure is a residual that crosses.` }
          }
          if (!(curves['5'][1] < curves['3'][1])) {
            return { pass: false, message: 'At p = 2%, well below the crossing, d = 5 should beat d = 3. It does not, so the decoder or the failure test is wrong.' }
          }
          if (!(curves['5'].at(-1) > curves['3'].at(-1))) {
            return { pass: false, message: 'At p = 16%, above the crossing, d = 5 should be worse than d = 3. That reversal is the threshold, and without it the sweep has not found one.' }
          }
          const lam = num(stdout, /Lambda from d=3 to d=5 at p=2%:\s*([\d.]+)/)
          const high = num(stdout, /Lambda from d=3 to d=5 at p=16%:\s*([\d.]+)/)
          if (lam === null || high === null) return { pass: false, message: 'Print Lambda at p = 2% and at p = 16%.' }
          if (lam < 2) return { pass: false, message: `Lambda at p = 2% came out ${lam}; it should be around 3.5. Buy more trials at the low rates, where failures are rare.` }
          if (high > 1.1) return { pass: false, message: `Lambda at p = 16% came out ${high}; above the crossing it should be below 1.` }
          if (!imageCount) return { pass: false, message: 'Plot both curves on a log y axis.' }
          return { pass: true, message: `Lambda is about ${lam.toFixed(1)} at p = 2% and about ${high.toFixed(1)} at p = 16%: the same code, the same decoder, and distance goes from an asset to a liability. Last step: pay for reading the syndrome.` }
        },
      },
      {
        title: 'The real circuit, with Stim',
        goal: 'Build the actual rotated surface-code memory experiment with Stim, turn its error model into a matching graph, decode its detection events, and see what charging for syndrome extraction does to the threshold.',
        hint: 'stim.Circuit.generated("surface_code:rotated_memory_z", distance=d, rounds=d, after_clifford_depolarization=P, before_measure_flip_probability=P, after_reset_flip_probability=P). Then circuit.detector_error_model(decompose_errors=True) lists each error as the detectors it lights and whether it flips observable 0; give each edge weight log((1-p)/p), which turns lightest chain into most likely chain.',
        code: `# Step 5: circuit-level noise, where the threshold really lives
from math import log
import numpy as np
import networkx as nx
import stim

def detector_graph(dem):
    """Every error mechanism the circuit has, reduced to an edge between the
    two detectors it lights, or between one detector and the boundary. The
    weight is log((1-p)/p), so the lightest total chain is the likeliest one,
    and flip says whether repairing along it flips the logical observable."""
    g = nx.Graph()
    g.add_node("B")
    for inst in dem.flattened():
        if inst.type != "error":
            continue
        p = inst.args_copy()[0]
        if p <= 0:
            continue
        dets, flip = [], 0
        for t in inst.targets_copy():
            if t.is_relative_detector_id():
                dets.append(t.val)
            elif t.is_logical_observable_id():
                flip ^= 1
        if not dets or len(dets) > 2:
            continue
        a = dets[0]
        b = dets[1] if len(dets) == 2 else "B"
        w = log((1 - p) / p)
        if g.has_edge(a, b):
            if w < g[a][b]["weight"]:
                g[a][b].update(weight=w, flip=flip)
        else:
            g.add_edge(a, b, weight=w, flip=flip)
    return g

def all_routes(g):
    """Every pair of nodes once: the chain weight between them and whether
    repairing along that chain flips the observable. Done once per circuit,
    not once per shot."""
    cost, parity = {}, {}
    for a, (dist, paths) in nx.all_pairs_dijkstra(g):
        cost[a] = dist
        parity[a] = {}
        for b, path in paths.items():
            f = 0
            for x, y in zip(path, path[1:]):
                f ^= g[x][y]["flip"]
            parity[a][b] = f
    return cost, parity

def predict_flip(cost, parity, lit):
    """Match the lit detectors and return whether the repair flips the
    observable. Same construction as step 3, with weights instead of hops."""
    if not lit:
        return 0
    m = nx.Graph()
    for a in lit:
        m.add_edge(a, ("b", a), weight=-cost[a]["B"])
    for i, a in enumerate(lit):
        for b in lit[i + 1:]:
            m.add_edge(a, b, weight=-cost[a][b])
            m.add_edge(("b", a), ("b", b), weight=0)
    flip = 0
    for u, v in nx.max_weight_matching(m, maxcardinality=True):
        if isinstance(u, tuple) and isinstance(v, tuple):
            continue
        if isinstance(u, tuple) or isinstance(v, tuple):
            a = v if isinstance(u, tuple) else u
            flip ^= parity[a]["B"]
        else:
            flip ^= parity[u][v]
    return flip

SHOTS = 5000
rates = {}
for P in (0.001, 0.003):
    for d in (3, 5):
        # TODO: build the rotated memory-Z experiment for this distance, with
        # d rounds and depolarizing, measurement and reset error all equal to P
        circuit = None

        cost, parity = all_routes(detector_graph(circuit.detector_error_model(decompose_errors=True)))
        det, obs = circuit.compile_detector_sampler(seed=7).sample(SHOTS, separate_observables=True)
        wrong = sum(
            int(predict_flip(cost, parity, [int(x) for x in np.flatnonzero(det[k])]) != obs[k][0])
            for k in range(SHOTS)
        )
        rates[(P, d)] = wrong / SHOTS
        print(f"P={P:.3f} d={d}: {circuit.num_detectors} detectors, "
              f"{wrong} logical errors in {SHOTS} shots, rate {wrong / SHOTS:.2e}")

for P in (0.001, 0.003):
    a, b = rates[(P, 3)], rates[(P, 5)]
    lam = a / b if b else float("inf")
    print(f"P={P:.3f}: Lambda from d=3 to d=5 is {lam:.2f}")
`,
        solution: `# Step 5: circuit-level noise, where the threshold really lives
from math import log
import numpy as np
import networkx as nx
import stim

def detector_graph(dem):
    """Every error mechanism the circuit has, reduced to an edge between the
    two detectors it lights, or between one detector and the boundary. The
    weight is log((1-p)/p), so the lightest total chain is the likeliest one,
    and flip says whether repairing along it flips the logical observable."""
    g = nx.Graph()
    g.add_node("B")
    for inst in dem.flattened():
        if inst.type != "error":
            continue
        p = inst.args_copy()[0]
        if p <= 0:
            continue
        dets, flip = [], 0
        for t in inst.targets_copy():
            if t.is_relative_detector_id():
                dets.append(t.val)
            elif t.is_logical_observable_id():
                flip ^= 1
        if not dets or len(dets) > 2:
            continue
        a = dets[0]
        b = dets[1] if len(dets) == 2 else "B"
        w = log((1 - p) / p)
        if g.has_edge(a, b):
            if w < g[a][b]["weight"]:
                g[a][b].update(weight=w, flip=flip)
        else:
            g.add_edge(a, b, weight=w, flip=flip)
    return g

def all_routes(g):
    """Every pair of nodes once: the chain weight between them and whether
    repairing along that chain flips the observable. Done once per circuit,
    not once per shot."""
    cost, parity = {}, {}
    for a, (dist, paths) in nx.all_pairs_dijkstra(g):
        cost[a] = dist
        parity[a] = {}
        for b, path in paths.items():
            f = 0
            for x, y in zip(path, path[1:]):
                f ^= g[x][y]["flip"]
            parity[a][b] = f
    return cost, parity

def predict_flip(cost, parity, lit):
    """Match the lit detectors and return whether the repair flips the
    observable. Same construction as step 3, with weights instead of hops."""
    if not lit:
        return 0
    m = nx.Graph()
    for a in lit:
        m.add_edge(a, ("b", a), weight=-cost[a]["B"])
    for i, a in enumerate(lit):
        for b in lit[i + 1:]:
            m.add_edge(a, b, weight=-cost[a][b])
            m.add_edge(("b", a), ("b", b), weight=0)
    flip = 0
    for u, v in nx.max_weight_matching(m, maxcardinality=True):
        if isinstance(u, tuple) and isinstance(v, tuple):
            continue
        if isinstance(u, tuple) or isinstance(v, tuple):
            a = v if isinstance(u, tuple) else u
            flip ^= parity[a]["B"]
        else:
            flip ^= parity[u][v]
    return flip

SHOTS = 5000
rates = {}
for P in (0.001, 0.003):
    for d in (3, 5):
        circuit = stim.Circuit.generated(
            "surface_code:rotated_memory_z",
            distance=d, rounds=d,
            after_clifford_depolarization=P,
            before_measure_flip_probability=P,
            after_reset_flip_probability=P,
        )

        cost, parity = all_routes(detector_graph(circuit.detector_error_model(decompose_errors=True)))
        det, obs = circuit.compile_detector_sampler(seed=7).sample(SHOTS, separate_observables=True)
        wrong = sum(
            int(predict_flip(cost, parity, [int(x) for x in np.flatnonzero(det[k])]) != obs[k][0])
            for k in range(SHOTS)
        )
        rates[(P, d)] = wrong / SHOTS
        print(f"P={P:.3f} d={d}: {circuit.num_detectors} detectors, "
              f"{wrong} logical errors in {SHOTS} shots, rate {wrong / SHOTS:.2e}")

for P in (0.001, 0.003):
    a, b = rates[(P, 3)], rates[(P, 5)]
    lam = a / b if b else float("inf")
    print(f"P={P:.3f}: Lambda from d=3 to d=5 is {lam:.2f}")
`,
        validate: ({ code: source, stdout, stderr }) => {
          // The code check comes first here: the starter leaves circuit as
          // None, so the traceback would otherwise hide what is missing.
          const code = live(source)
          if (!/stim\.Circuit\.generated/.test(code)) return { pass: false, message: 'Build the circuit with stim.Circuit.generated, and pass distance=d, rounds=d and the three noise arguments.' }
          if (!/rotated_memory_z/.test(code)) return { pass: false, message: 'Use the rotated_memory_z experiment, the same code the Lab draws.' }
          if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
          const rows = [...stdout.matchAll(/P=([\d.]+) d=(\d): (\d+) detectors, (\d+) logical errors in (\d+) shots, rate ([\d.e+-]+)/g)]
          if (rows.length < 4) return { pass: false, message: 'Print a line for each of the two noise levels at d = 3 and d = 5.' }
          const at = (p, d) => rows.find((r) => Math.abs(Number(r[1]) - p) < 1e-9 && Number(r[2]) === d)
          const d3 = at(0.001, 3)
          const d5 = at(0.001, 5)
          if (!d3 || !d5) return { pass: false, message: 'Print both distances at P = 0.001.' }
          if (Number(d3[3]) !== 24) return { pass: false, message: `A distance-3 memory over 3 rounds has 24 detectors; the circuit reports ${d3[3]}. Pass rounds=d.` }
          if (Number(d5[3]) !== 120) return { pass: false, message: `A distance-5 memory over 5 rounds has 120 detectors; the circuit reports ${d5[3]}.` }
          const r3 = Number(d3[6])
          if (!(r3 > 2e-4 && r3 < 1e-2)) return { pass: false, message: `The d = 3 rate at P = 0.001 came out ${r3}. Near 0.5 means the matching is not using the observable flips; near 0 means no noise reached the circuit.` }
          if (!(Number(d5[6]) <= r3)) return { pass: false, message: 'At P = 0.001, well below the circuit-level threshold, d = 5 must beat d = 3.' }
          const lam = num(stdout, /P=0\.003: Lambda from d=3 to d=5 is ([\d.]+)/)
          if (lam === null) return { pass: false, message: 'Print Lambda at each noise level.' }
          if (lam < 1.5) return { pass: false, message: `Lambda at P = 0.003 came out ${lam}; a working circuit-level decoder gets around 3 here.` }
          return { pass: true, message: `Project done. At 0.3% gate error the real circuit gives Lambda about ${lam.toFixed(1)}, the same suppression the friendly model needed a physical rate near 2% to reach. Paying for syndrome extraction costs you roughly a factor of seven in p, and that gap is what every hardware roadmap is chasing.` }
        },
      },
    ],
    challenges: [
      'In the Lab at d = 7, find a set of 4 errors that survives and a set of 4 that does not, and say what makes the difference.',
      'Weight the matching by distance to each boundary separately instead of to the nearer one, then check whether any syndrome decodes differently. The two boundaries carry different logical consequences, so this is not obviously harmless.',
      'Replace the exhaustive matching in step 3 with the union-find decoder of Delfosse and Nickerson: it runs in almost linear time and loses only a little accuracy. Compare the two logical error rates at p = 5%.',
      'In step 5, raise the noise until d = 5 stops beating d = 3. The rate where they meet is the circuit-level threshold, and it should land under 1%.',
      'Read the Google result (arXiv:2408.13687): a distance-7 code beating distance-5 beating distance-3, with Lambda = 2.14. Work out from your own curves what physical error rate would give that Lambda under the friendly model, and why the real number is so much lower.',
    ],
    expectedOutput:
      'Step 1 prints 9, 25 and 49 data qubits against 8, 24 and 48 ancillas, no clashing pairs, and 10 lone qubits at d = 5 in columns 0 and 4. Step 2 finds distance 3, 5 and 7 by search, each chain lighting no check, with 10 single errors lighting one check and 15 lighting two. Step 3 corrects all 9 single-error sets at d = 3 and all 300 two-error sets at d = 5, then loses to half a crossing chain at every distance. Step 4 prints two rows of rates and a log plot: at p = 2% Lambda is about 3.6, and by p = 16% it has fallen to about 0.8, with the d = 5 curve crossing above the d = 3 curve between 7% and 11%. Step 5 builds the real circuit, 24 detectors at d = 3 and 120 at d = 5, and gets 6 in ten thousand at d = 3 against none seen in 5,000 shots at d = 5 for 0.1% gate error, then 6.0e-3 against 2.0e-3 at 0.3% gate error, which is Lambda = 3.0. In the Lab, one error is always corrected, the smallest failure takes (d+1)/2 well placed errors, the sweep crosses near 9%, and a 2024-class chip comes out below threshold while a 3% chip does not.',
    paper: {
      cite: 'Quantum error correction below the surface code threshold by Google Quantum AI / Acharya et al. (2024)',
      arxiv: '2408.13687',
    },
}
