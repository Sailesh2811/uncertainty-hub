import { useMemo, useState } from "react";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { getController } from "../../../systems/controllerRef";
import { CIRCUIT } from "@lab-na/config/defaults";
import { vacuumLifetime } from "@lab-na/physics/vacuum";
import type { Circuit, Gate } from "@lab-na/physics/circuit";
import type { ZonedEvent } from "@lab-na/physics/schedule";
import { useBudgetInput } from "./BudgetPanel";

/**
 * The circuit composer. A circuit is lowered to the native gates of a neutral
 * atom machine (global and local rotations, free virtual Z, CZ and CCZ),
 * grouped into entangling rounds that fit in the zone with their blockade
 * radii apart, scheduled with moves, and sampled with the gate, loss and
 * readout errors of the current settings.
 */

type GateKind = Gate["kind"];
const PALETTE: { kind: GateKind; label: string; arity: 1 | 2 | 3; angle?: boolean }[] = [
  { kind: "h", label: "H", arity: 1 },
  { kind: "x", label: "X", arity: 1 },
  { kind: "z", label: "Z", arity: 1 },
  { kind: "rx", label: "Rx", arity: 1, angle: true },
  { kind: "ry", label: "Ry", arity: 1, angle: true },
  { kind: "rz", label: "Rz", arity: 1, angle: true },
  { kind: "cz", label: "CZ", arity: 2 },
  { kind: "cnot", label: "CNOT", arity: 2 },
  { kind: "ccz", label: "CCZ", arity: 3 },
];

const bellCircuit = (n: number): Circuit => ({ qubits: n, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }] });
const ghz = (n: number): Circuit => ({ qubits: n, gates: [{ kind: "h", q: [0] }, ...Array.from({ length: n - 1 }, (_, i): Gate => ({ kind: "cnot", q: [i, i + 1] }))] });
const parallel = (n: number): Circuit => ({
  qubits: n,
  gates: [...Array.from({ length: Math.floor(n / 2) }, (_, i): Gate => ({ kind: "h", q: [2 * i] })), ...Array.from({ length: Math.floor(n / 2) }, (_, i): Gate => ({ kind: "cz", q: [2 * i, 2 * i + 1] }))],
});
const toffoli = (n: number): Circuit => ({ qubits: Math.max(n, 3), gates: [{ kind: "h", q: [0] }, { kind: "h", q: [1] }, { kind: "ccz", q: [0, 1, 2] }, { kind: "h", q: [2] }] });

const EVENT_COLORS: Record<ZonedEvent["kind"], string> = {
  init: "#6f6558",
  global: "var(--cat-laser)",
  local: "var(--cat-control)",
  "virtual-z": "var(--text-faint)",
  "move-in": "var(--cat-atom)",
  cz: "var(--accent)",
  ccz: "var(--signal)",
  "move-out": "var(--cat-atom)",
  measure: "var(--readout)",
};
const EVENT_LABEL: Partial<Record<ZonedEvent["kind"], string>> = { init: "cool and pump", global: "global pulse", local: "local pulse", "move-in": "move", cz: "CZ", ccz: "CCZ", measure: "image" };

export function CircuitComposer() {
  const s = useSim((x) => x);
  const d = useDerived();
  const circuit = s.circuit;
  const [kind, setKind] = useState<GateKind>("h");
  const [qs, setQs] = useState<[number, number, number]>([0, 1, 2]);
  const [angle, setAngle] = useState(0.5);
  const [shots, setShots] = useState<number>(CIRCUIT.shots);
  const spec = PALETTE.find((p) => p.kind === kind)!;
  const budgetIn = useBudgetInput();
  const budget = usePhysics("gateBudget", budgetIn, [JSON.stringify(budgetIn)], 80);

  const gates = useMemo(() => circuit.gates.filter((g) => g.kind !== "measure"), [circuit.gates]);
  const body: Circuit = useMemo(() => ({ qubits: circuit.qubits, gates }), [circuit.qubits, gates]);
  const czError = budget.data ? 1 - budget.data.czFidelity : 5e-3;
  const imgFid = budget.data?.circuitTerms.find((t) => t.id === "readout");
  const readErr = imgFid ? imgFid.infidelity / Math.max(budgetIn.circuit.measurements, 1) : 1e-3;
  const errors = { oneQubit: Math.max(czError * 0.1, 1e-4), cz: czError, ccz: Math.min(czError * 2.2, 0.5), falseNegative: readErr, falsePositive: readErr / 4 };
  const lifetimeS = vacuumLifetime(s.pressureMbar, s.tweezer.depthK, 300);
  const run = usePhysics(
    "circuitRun",
    { circuit: body, errors, shots, seed: CIRCUIT.seed + s.runToken, blockadeRadiusM: d.rydberg.blockadeRadiusM, pairSpacingM: s.rydberg.pairSpacingM, lifetimeS },
    [JSON.stringify(gates), circuit.qubits, shots, czError, readErr, s.runToken, d.rydberg.blockadeRadiusM, s.rydberg.pairSpacingM, lifetimeS],
    120,
  );

  const setCircuit = (next: Circuit) => {
    const qubits = Math.min(Math.max(next.qubits, 2), CIRCUIT.maxQubits);
    sim.set({ circuit: { qubits, gates: [...next.gates, ...Array.from({ length: qubits }, (_, q): Gate => ({ kind: "measure", q: [q] }))] } });
  };
  const add = () => {
    const q = qs.map((v) => Math.min(v, circuit.qubits - 1));
    if (new Set(q.slice(0, spec.arity)).size < spec.arity) return;
    const gate = { kind, q: q.slice(0, spec.arity) } as Gate;
    if (spec.angle) (gate as { theta: number }).theta = angle * Math.PI;
    setCircuit({ qubits: circuit.qubits, gates: [...gates, gate] });
  };
  const qubitOptions = Array.from({ length: circuit.qubits }, (_, i) => i);
  const sel = (label: string, i: 0 | 1 | 2) => (
    <label className="ctl select" key={label}>
      <span>{label}</span>
      <select value={qs[i]} onChange={(e) => setQs((p) => p.map((v, k) => (k === i ? Number(e.target.value) : v)) as [number, number, number])}>
        {qubitOptions.map((q) => (
          <option key={q} value={q}>
            {q + 1}
          </option>
        ))}
      </select>
    </label>
  );

  const entries = run.data ? Object.entries(run.data.run.counts).sort((x, y) => y[1] - x[1]).slice(0, 12) : [];
  const total = run.data?.run.shots ?? 1;
  const schedule = run.data?.schedule.events ?? [];
  const end = schedule.reduce((m, e) => Math.max(m, e.start + e.duration), 1e-9);
  const colW = 40;
  const rowH = 22;
  const diagramW = Math.max(220, gates.length * colW + 40);
  const conn = run.data?.connectivity ?? [];
  const sched = run.data?.schedule;

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Preset" value="" options={[{ id: "bell", label: "Bell pair" }, { id: "ghz", label: "GHZ" }, { id: "par", label: "Parallel CZ" }, { id: "tof", label: "Toffoli" }]} onChange={(p) => setCircuit(p === "bell" ? bellCircuit(circuit.qubits) : p === "ghz" ? ghz(circuit.qubits) : p === "par" ? parallel(circuit.qubits) : toffoli(circuit.qubits))} />
        <Slider id="nq" label="Qubits" value={circuit.qubits} min={2} max={CIRCUIT.maxQubits} step={1} format={(v) => String(Math.round(v))} onChange={(v) => setCircuit({ qubits: Math.round(v), gates: gates.filter((g) => g.q.every((q) => q < Math.round(v))) })} hint="Atoms of the array used as qubits." />
        <div className="gate-palette" role="group" aria-label="Gate">
          {PALETTE.map((p) => (
            <button key={p.kind} type="button" aria-pressed={kind === p.kind} onClick={() => setKind(p.kind)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="ctl-row">
          {sel(spec.arity === 1 ? "Qubit" : "Control / first", 0)}
          {spec.arity >= 2 ? sel(spec.arity === 2 ? "Target / second" : "Second", 1) : null}
          {spec.arity === 3 ? sel("Target", 2) : null}
          {spec.angle ? (
            <label className="ctl select">
              <span>Angle (× π)</span>
              <input type="number" step={0.0625} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
            </label>
          ) : null}
        </div>
        <div className="btn-row">
          <button type="button" onClick={add}>Add gate</button>
          <button type="button" onClick={() => setCircuit({ qubits: circuit.qubits, gates: gates.slice(0, -1) })} disabled={gates.length === 0}>Remove last</button>
          <button type="button" onClick={() => setCircuit({ qubits: circuit.qubits, gates: [] })} disabled={gates.length === 0}>Clear</button>
        </div>
        <Slider id="shots" label="Shots" value={shots} min={100} max={4000} log format={(v) => String(Math.round(v))} onChange={(v) => setShots(Math.round(v))} />
        <div className="btn-row">
          <button type="button" onClick={() => sim.set({ runToken: s.runToken + 1 })}>Sample again</button>
          <button type="button" disabled={!run.data} onClick={() => run.data && void getController()?.playSchedule(run.data.schedule.events, circuit)}>Run on the machine</button>
        </div>
        <Readouts
          items={[
            { label: "Compiled duration", value: sched ? fmt.us(sched.totalTimeS) : "...", note: sched ? `${sched.twoQubitGates} CZ in ${sched.layers} rounds, ${sched.moves} moves, ${sched.midCircuitMeasurements} mid-circuit images.` : undefined },
            { label: "Time moving atoms", value: sched ? fmt.us(sched.movingTimeS) : "...", note: "Atoms travel to the entangling zone and back." },
            { label: "Atoms that survive the circuit", value: sched ? fmt.pct(sched.survival, 1) : "...", note: "Background loss and move loss. A lost atom reads as 1." },
            { label: "Entangling slots", value: run.data ? String(run.data.zone.slots) : "...", note: run.data ? `Pairs are ${(run.data.zone.slotPitch * 1e6).toFixed(0)} µm apart, beyond the blockade radius.` : undefined },
            { label: "CZ error used", value: fmt.sci(errors.cz, 1), note: "From the error budget." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <figure className="plot circuit" aria-label="Circuit diagram">
          <svg viewBox={`0 0 ${diagramW} ${circuit.qubits * rowH + 12}`} style={{ width: "100%", height: Math.min(circuit.qubits * rowH + 12, 200) }} role="img" aria-label={`Circuit of ${gates.length} gates on ${circuit.qubits} qubits`}>
            {qubitOptions.map((q) => (
              <g key={q}>
                <text x={4} y={q * rowH + 18} className="tick">q{q + 1}</text>
                <line x1={26} x2={diagramW - 6} y1={q * rowH + 14} y2={q * rowH + 14} className="wire" />
              </g>
            ))}
            {gates.map((g, i) => {
              const x = 34 + i * colW;
              const remove = () => setCircuit({ qubits: circuit.qubits, gates: gates.filter((_, k) => k !== i) });
              if (g.q.length >= 2) {
                const ys = g.q.map((q) => q * rowH + 14);
                const lo = Math.min(...ys);
                const hi = Math.max(...ys);
                return (
                  <g key={i} className="gate" onClick={remove}>
                    <line x1={x + 12} x2={x + 12} y1={lo} y2={hi} className="link" />
                    {g.kind === "cnot" ? (
                      <g>
                        <circle cx={x + 12} cy={ys[0]!} r={4} className="dot" />
                        <circle cx={x + 12} cy={ys[1]!} r={8} className="plus" />
                        <line x1={x + 4} x2={x + 20} y1={ys[1]!} y2={ys[1]!} className="plus-l" />
                        <line x1={x + 12} x2={x + 12} y1={ys[1]! - 8} y2={ys[1]! + 8} className="plus-l" />
                      </g>
                    ) : (
                      ys.map((y, k) => <circle key={k} cx={x + 12} cy={y} r={4} className="dot" />)
                    )}
                  </g>
                );
              }
              const y = g.q[0]! * rowH + 14;
              return (
                <g key={i} className="gate" onClick={remove}>
                  <rect x={x} y={y - 9} width={24} height={18} rx={3} className="box" />
                  <text x={x + 12} y={y + 4} textAnchor="middle" className="box-t">{g.kind.toUpperCase()}</text>
                </g>
              );
            })}
          </svg>
          <figcaption className="hint">Click a gate to remove it. Every circuit ends with a measurement of all qubits.</figcaption>
        </figure>
        <figure className="plot histogram" aria-label="Measurement histogram">
          <figcaption className="eyebrow">Measured bitstrings, {total} shots. Bars are the measured fraction, ticks the ideal probability.</figcaption>
          <ul>
            {entries.map(([bits, count]) => {
              const idx = bits.split("").reduce((acc, ch, q) => acc + (ch === "1" ? 1 << q : 0), 0);
              const ideal = run.data?.run.ideal[idx] ?? 0;
              return (
                <li key={bits}>
                  <span className="num">{bits}</span>
                  <span className="b-track">
                    <i style={{ width: `${(count / total) * 100}%` }} />
                    <em style={{ left: `${ideal * 100}%` }} />
                  </span>
                  <b className="num">{count}</b>
                </li>
              );
            })}
          </ul>
        </figure>
        <figure className="plot schedule" aria-label="Pulse schedule">
          <figcaption className="eyebrow">Compiled schedule by atom</figcaption>
          <svg viewBox={`0 0 340 ${circuit.qubits * 12 + 10}`}>
            {schedule.filter((e) => e.duration > 0 || e.kind === "virtual-z").map((e, k) =>
              e.qubits.map((q) => (
                <rect key={`${k}-${q}`} x={28 + (e.start / end) * 300} y={q * 12 + 3} width={Math.max(2, (e.duration / end) * 300)} height={9} rx={1.5} fill={EVENT_COLORS[e.kind]} opacity={e.kind === "init" || e.kind === "measure" ? 0.35 : 0.9} />
              )),
            )}
            {qubitOptions.map((q) => (
              <text key={q} x={2} y={q * 12 + 11} className="tick">q{q + 1}</text>
            ))}
          </svg>
          <figcaption className="legend">
            {(["init", "global", "local", "move-in", "cz", "ccz", "measure"] as const).map((k) => (
              <span key={k}><i style={{ background: EVENT_COLORS[k] }} />{EVENT_LABEL[k]}</span>
            ))}
          </figcaption>
        </figure>
        <figure className="plot connectivity" aria-label="Same circuit on three platforms">
          <figcaption className="eyebrow">The same circuit on three platforms (typical gate times)</figcaption>
          <ul>
            {conn.map((c) => (
              <li key={c.platform} title={c.note}>
                <span className="b-label">{c.platform}</span>
                <b className="num">{c.totalTwoQubitGates} two-qubit gates{c.extraSwaps > 0 ? `, ${c.extraSwaps} SWAPs` : ""}, {fmt.us(c.timeS)}</b>
              </li>
            ))}
          </ul>
        </figure>
      </div>
      <PanelNote>
        Simplified model: gates are followed by random Pauli faults with the budget's probability (one number per gate class);
        atom loss and imaging flips are drawn per shot. Entangling rounds are packed greedily into the zone slots.
        Platform times use typical gate times, not a model of those machines.
      </PanelNote>
    </div>
  );
}
