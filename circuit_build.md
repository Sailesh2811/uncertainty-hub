# Circuit Sandbox — Build Specification

> **Status: shipped, and the sandbox has moved on.** This is the original build
> specification for the Circuit Sandbox. It was built, and then grew several
> things this document does not mention: an implicit classical register with
> multi-bit conditional gates, noise channels sampled as Monte-Carlo
> trajectories, shot sampling in a Web Worker, OpenQASM import, challenges,
> saved circuits synced to the account, and a 12-qubit ceiling.
>
> Kept as a record of the original intent. The behaviour that actually holds
> today is written up in [`CLAUDE.md`](CLAUDE.md) under "Behavioral Contracts",
> and the code of record is `frontend/src/lib/quantum/circuitModel.js`.

A drag-and-drop quantum circuit composer for an educational quantum computing platform. Students build circuits visually and get live state visualizations (Bloch sphere, Q-sphere, probability bar graph) plus exportable code in **Qiskit**, **Cirq**, and **PennyLane**.

---

## 1. Goals

- **Beginner-friendly drag-and-drop** circuit building with zero friction.
- **Consistent, never-glitchy layout** — circuits stay clean even with control gates and multi-qubit gates spanning wires.
- **Auto-arrange / auto-adjust** to compact a circuit into the fewest time-steps without breaking dependencies.
- **Live visualizations**: single-qubit Bloch sphere init, multi-qubit Q-sphere, and a probability bar graph that updates as gates are placed.
- **Code export** in three frameworks: Qiskit, Cirq, PennyLane.
- **Visually appealing, uncongested layout** — generous spacing, clear gate glyphs, readable at a glance.

---

## 2. Core Data Model

The whole app is driven by one canonical circuit object. Everything (rendering, simulation, code export) derives from this.

```ts
type GateType =
  | "H" | "X" | "Y" | "Z" | "S" | "Sdg" | "T" | "Tdg" | "I"
  | "RX" | "RY" | "RZ"          // parameterized
  | "CX" | "CY" | "CZ"          // controlled (1 control)
  | "CCX"                       // Toffoli (2 controls)
  | "SWAP"
  | "MEASURE"
  | "BARRIER";

interface GateInstance {
  id: string;              // uuid
  type: GateType;
  targets: number[];       // qubit indices the gate acts on
  controls: number[];      // control qubit indices (empty for non-controlled)
  params?: number[];       // radians for RX/RY/RZ, etc.
  column: number;          // time-step (x position in the grid)
}

interface Circuit {
  numQubits: number;
  gates: GateInstance[];
  qubitLabels?: string[];  // optional custom names q0, q1...
}
```

**Key rule:** `column` is the logical time-step. The grid is `numQubits` rows × `N` columns. A gate occupies one column across all the wires it touches (targets + controls). Two gates may share a column **only if their occupied wire-spans do not overlap**.

---

## 3. Layout Engine (the part that must never glitch)

### 3.1 Grid coordinate system
- Each qubit = a horizontal wire (row).
- Each column = a fixed-width time slot.
- Suggested spacing (keep it roomy, not congested):
  - Row height: **64px**
  - Column width: **72px**
  - Gate box: **44×44px**, centered in its cell
  - Left gutter (qubit labels + Bloch init): **120px**
  - Top/bottom padding: **32px**

### 3.2 Wire-span occupancy (the consistency guarantee)
A multi-qubit gate (CX, SWAP, CCX, etc.) occupies a **continuous vertical span** from `min(targets+controls)` to `max(targets+controls)`. To keep the layout consistent:

1. **Span reservation:** when a gate is placed in column `c`, it reserves *every* row between its min and max wire — even pass-through rows it doesn't act on. No other gate may occupy those reserved cells in column `c`.
2. **Collision check before drop:** on a drag-drop, compute the candidate gate's span. If any cell in that span/column is occupied, the drop is **rejected or pushed to the next free column** (configurable; default = push right).
3. **Vertical connector lines** for controls/targets are drawn within the reserved span, so they never cross another gate's glyph.

This single "reserve the full span" rule is what prevents the classic bug where a control line visually overlaps an unrelated gate.

### 3.3 Auto-adjust (compaction)
A one-click **"Auto-arrange"** that re-packs the circuit left-to-right into minimum columns while preserving per-qubit gate order:

```
Algorithm: greedy left-packing
- Keep the relative order of gates on each qubit wire (data dependency).
- For each gate (processed in original column, then row order):
    - find the smallest column c such that:
        - c >= (last used column on every wire in this gate's span) + 1   // not before its predecessor on any wire it touches
        - all cells in [span] × c are free
    - place it there; mark those cells used.
```

This compacts the circuit without reordering operations on any qubit (which would change the physics).

### 3.4 Drag-and-drop UX
- **Gate palette** on the left/top: grouped (Single-qubit | Rotations | Two-qubit | Multi | Meas).
- Drag a gate → ghost preview snaps to the nearest valid cell; invalid cells show a red outline.
- For controlled gates: drop the **target** first, then click the control qubit(s) — or drag a "control dot" onto another wire in the same column.
- Drag an existing gate to move it; drag off-canvas (or to a trash zone) to delete.
- Click a parameterized gate (RX/RY/RZ) to open a small slider/number input for the angle (in π units and radians).
- Keyboard: `Delete` removes selected, `Ctrl+Z / Ctrl+Y` undo/redo.

---

## 4. Initial-State Setup

### 4.1 Bloch sphere init (per qubit)
Before any gate, each qubit defaults to |0⟩. Allow per-qubit init:
- Presets: |0⟩, |1⟩, |+⟩, |−⟩, |i⟩, |−i⟩.
- Or an interactive Bloch sphere widget in the left gutter where the student drags the state vector (θ, φ) to set the initial state.
- Internally this is just a single-qubit state the simulator starts from (or an implicit RY/RZ prep — keep it as a state for clarity).

---

## 5. Simulation Engine

A client-side **state-vector simulator** (no backend needed for teaching-scale circuits).

- State = complex vector of length `2^numQubits` (use two `Float64Array`s for real/imag, or a `{re, im}` array).
- Support up to ~**8–10 qubits** comfortably in the browser.
- Apply gates as matrix operations on the relevant qubit indices (tensor-aware application — don't materialize full 2ⁿ×2ⁿ matrices; apply gate to the targeted amplitude pairs).
- Recompute on every circuit edit (debounced ~50ms).

### 5.1 Outputs the UI consumes
- **Full statevector** (amplitudes + phases) → feeds Q-sphere.
- **Per-qubit reduced state** (partial trace) → feeds individual Bloch spheres.
- **Measurement probabilities** = `|amplitude|²` per basis state → feeds the probability bar graph.

---

## 6. Visualizations

### 6.1 Probability bar graph
- X-axis: computational basis states (`|000⟩`, `|001⟩`, …) — show binary labels.
- Y-axis: probability 0–1.
- Updates live as gates are placed.
- For many qubits, only show states with non-negligible probability (threshold, e.g. > 0.001) to avoid clutter; offer a "show all" toggle.
- Hover a bar → exact probability + amplitude (magnitude ∠ phase).

### 6.2 Bloch sphere (single / few qubits)
- One Bloch sphere per qubit, showing its reduced single-qubit state.
- Note (teaching moment): when qubits are **entangled**, the reduced state moves *inside* the sphere (mixed state) — show the vector shrinking. This is a feature, not a bug; label it as "entangled — reduced state is mixed."

### 6.3 Q-sphere (multi-qubit)
- Single sphere; each basis state is a point on the sphere positioned by Hamming weight (number of 1s) — poles for |00…0⟩ and |11…1⟩.
- **Dot size** ∝ probability `|amp|²`.
- **Dot color** ∝ phase of the amplitude (color wheel).
- Lines from center to each populated basis-state point.
- This gives students an at-a-glance read of amplitude magnitude + relative phase across all basis states.

### 6.4 Layout of viz panels
- Right-hand dock with tabs or stacked panels: **Probabilities | Bloch | Q-sphere | Code**.
- Keep generous whitespace; don't cram all four into view at once on small screens — tabbed on mobile, side-by-side on desktop.

---

## 7. Code Export (Qiskit / Cirq / PennyLane)

Generate clean, copy-pasteable code from the canonical `Circuit`. Iterate gates in `column` order, then row order. Tabbed code panel with a "Copy" button per language.

### 7.1 Gate name mapping

| Sandbox | Qiskit            | Cirq                    | PennyLane            |
|---------|-------------------|-------------------------|----------------------|
| H       | `qc.h(q)`         | `cirq.H(q)`             | `qml.Hadamard(q)`    |
| X       | `qc.x(q)`         | `cirq.X(q)`             | `qml.PauliX(q)`      |
| Y       | `qc.y(q)`         | `cirq.Y(q)`             | `qml.PauliY(q)`      |
| Z       | `qc.z(q)`         | `cirq.Z(q)`             | `qml.PauliZ(q)`      |
| S       | `qc.s(q)`         | `cirq.S(q)`             | `qml.S(q)`           |
| T       | `qc.t(q)`         | `cirq.T(q)`             | `qml.T(q)`           |
| RX(θ)   | `qc.rx(θ, q)`     | `cirq.rx(θ)(q)`         | `qml.RX(θ, q)`       |
| RY(θ)   | `qc.ry(θ, q)`     | `cirq.ry(θ)(q)`         | `qml.RY(θ, q)`       |
| RZ(θ)   | `qc.rz(θ, q)`     | `cirq.rz(θ)(q)`         | `qml.RZ(θ, q)`       |
| CX      | `qc.cx(c, t)`     | `cirq.CNOT(c, t)`       | `qml.CNOT([c, t])`   |
| CZ      | `qc.cz(c, t)`     | `cirq.CZ(c, t)`         | `qml.CZ([c, t])`     |
| CCX     | `qc.ccx(c1,c2,t)` | `cirq.CCNOT(c1,c2,t)`   | `qml.Toffoli([c1,c2,t])` |
| SWAP    | `qc.swap(a, b)`   | `cirq.SWAP(a, b)`       | `qml.SWAP([a, b])`   |
| MEASURE | `qc.measure(q,c)` | `cirq.measure(q)`       | `qml.measure(q)` / sample |

### 7.2 Template — Qiskit
```python
from qiskit import QuantumCircuit

qc = QuantumCircuit({numQubits}, {numQubits})
# --- gates in time order ---
{gate_lines}
qc.measure_all()
```

### 7.3 Template — Cirq
```python
import cirq

q = cirq.LineQubit.range({numQubits})
circuit = cirq.Circuit()
circuit.append([
{gate_lines}
])
print(circuit)
```

### 7.4 Template — PennyLane
```python
import pennylane as qml

dev = qml.device("default.qubit", wires={numQubits})

@qml.qnode(dev)
def circuit():
{gate_lines}
    return qml.probs(wires=range({numQubits}))
```

> **Note on qubit ordering:** Qiskit uses little-endian (qubit 0 is the rightmost bit in basis labels). Pick one convention for the sandbox's basis labels and document it; ideally match Qiskit so exported code and the probability graph agree.

---

## 8. Suggested Component Architecture (React)

```
<CircuitSandbox>
 ├─ <GatePalette/>          // draggable gate sources
 ├─ <CircuitCanvas>         // the grid; handles DnD + layout engine
 │    ├─ <QubitRow/> ×N     // wire + label + Bloch-init widget
 │    └─ <GateGlyph/> ×M    // rendered from Circuit.gates
 ├─ <Toolbar/>              // Auto-arrange, undo/redo, add/remove qubit, clear
 └─ <VizDock>
      ├─ <ProbabilityChart/>
      ├─ <BlochPanel/>      // per-qubit
      ├─ <QSphere/>
      └─ <CodePanel/>       // Qiskit | Cirq | PennyLane tabs
```

- State management: a single `Circuit` in context/store; `useSimulator(circuit)` hook returns `{ statevector, probs, reducedStates }`, recomputed (memoized + debounced) on change.
- Layout engine and simulator are **pure functions** of `Circuit` → easy to test and keeps rendering deterministic (no glitches).

---

## 9. Tech Stack Suggestion

- **React + TypeScript**
- Drag-and-drop: `dnd-kit` (clean, accessible) — or custom pointer events for tight grid-snapping control.
- Charts: lightweight custom SVG or a small lib for the probability bars.
- 3D spheres (Bloch / Q-sphere): `three.js` (or `react-three-fiber`).
- Simulator: hand-written state-vector sim in TS (no heavy deps). Optional WASM later for >12 qubits.

---

## 10. Build Phases / Milestones

1. **MVP layout** — grid, palette, drag single-qubit gates, the span-reservation rule, probability bar graph (sim for ≤4 qubits).
2. **Multi-qubit + controls** — CX/CZ/CCX/SWAP with span reservation + connector lines; auto-arrange.
3. **Visualizations** — Bloch (with reduced/mixed-state shrink), Q-sphere.
4. **Initial-state Bloch init** per qubit.
5. **Code export** — Qiskit, Cirq, PennyLane with copy buttons.
6. **Polish** — undo/redo, parameter sliders, responsive viz dock, threshold filtering, theming.

---

## 11. Acceptance Criteria (the things you specifically asked for)

- [ ] Drag-and-drop is smooth and snaps to a clean grid.
- [ ] Layout stays **consistent** with control gates and multi-qubit gates — connector lines never overlap unrelated gates (span-reservation rule enforced).
- [ ] One-click **auto-adjust** compacts the circuit without changing the physics.
- [ ] **Probability bar graph** updates live.
- [ ] **Bloch sphere** init + per-qubit display.
- [ ] **Q-sphere** for multi-qubit amplitude/phase view.
- [ ] **Code export** in Qiskit, Cirq, and PennyLane, all matching the circuit.
- [ ] Layout is **uncongested and visually appealing** (roomy spacing, clear glyphs, tabbed viz dock).
