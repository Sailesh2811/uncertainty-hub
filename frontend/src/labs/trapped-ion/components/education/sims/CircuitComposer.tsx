import { useMemo, useState } from "react";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useSim } from "@lab-ti/systems/SimulationStore";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { getController } from "@lab-ti/systems/controllerRef";
import { CIRCUIT, SHUTTLING } from "@lab-ti/config/defaults";
import { lineRoutingOverhead, type Circuit, type Gate, type ScheduleEvent } from "@lab-ti/physics/circuit";
import { detectionError, optimalThreshold } from "@lab-ti/physics/detection";
import { useBudgetInput } from "./BudgetPanel";

/**
 * The circuit composer. A circuit is compiled to the native gates of an ion
 * machine (rotations, free virtual Z, and one XX gate on any pair), scheduled
 * with beams and durations, and sampled with the gate and readout errors of the
 * current settings. All-to-all connectivity is the point: the count for a
 * nearest-neighbor line is shown beside it.
 */

type GateKind = Gate["kind"];
const PALETTE: { kind: GateKind; label: string; arity: 1 | 2; angle?: boolean }[] = [
  { kind: "h", label: "H", arity: 1 },
  { kind: "x", label: "X", arity: 1 },
  { kind: "y", label: "Y", arity: 1 },
  { kind: "z", label: "Z", arity: 1 },
  { kind: "rx", label: "Rx", arity: 1, angle: true },
  { kind: "ry", label: "Ry", arity: 1, angle: true },
  { kind: "rz", label: "Rz", arity: 1, angle: true },
  { kind: "cnot", label: "CNOT", arity: 2 },
  { kind: "ms", label: "MS", arity: 2, angle: true },
];

const bellCircuit = (n: number): Circuit => ({ qubits: n, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, 1] }] });
const ghz = (n: number): Circuit => ({ qubits: n, gates: [{ kind: "h", q: [0] }, ...Array.from({ length: n - 1 }, (_, i): Gate => ({ kind: "cnot", q: [i, i + 1] }))] });
const longRange = (n: number): Circuit => ({ qubits: n, gates: [{ kind: "h", q: [0] }, { kind: "cnot", q: [0, n - 1] }, { kind: "cnot", q: [0, Math.floor(n / 2)] }] });

const EVENT_COLORS: Record<ScheduleEvent["kind"], string> = {
  init: "#6f6558",
  pulse: "var(--cat-laser)",
  "virtual-z": "var(--text-faint)",
  ms: "var(--cat-ion)",
  shuttle: "var(--cat-trap)",
  detect: "var(--readout)",
};

export function CircuitComposer() {
  const s = useSim((x) => x);
  const circuit = s.circuit;
  const [kind, setKind] = useState<GateKind>("h");
  const [qa, setQa] = useState(0);
  const [qb, setQb] = useState(1);
  const [angle, setAngle] = useState(0.5);
  const [layout, setLayout] = useState<"chain" | "qccd">("chain");
  const [shots, setShots] = useState<number>(CIRCUIT.shots);
  const spec = PALETTE.find((p) => p.kind === kind)!;
  const budgetIn = useBudgetInput();
  const budgetKey = JSON.stringify(budgetIn);
  const budgetResult = usePhysics("budget", budgetIn, [budgetKey], 80);
  const budget = { total: budgetResult.data?.total ?? 1e-3 };
  const readout = useMemo(() => {
    const cfg = { detector: s.detection.detector, brightRate: s.detection.brightRate, darkRate: s.detection.darkRate, time: s.detection.timeS, darkToBright: s.detection.darkToBright, brightToDark: s.detection.brightToDark };
    return detectionError(cfg, optimalThreshold(cfg)).average;
  }, [s.detection]);

  const gates = useMemo(() => circuit.gates.filter((g) => g.kind !== "measure"), [circuit.gates]);
  const body: Circuit = useMemo(() => ({ qubits: circuit.qubits, gates }), [circuit.qubits, gates]);
  const gatesKey = JSON.stringify(gates);
  const errors = { twoQubitError: budget.total, oneQubitError: Math.max(budget.total * 0.08, 1e-5), readoutFlip: readout };
  const run = usePhysics(
    "circuit",
    { circuit: body, shots, seed: CIRCUIT.seed + s.runToken, errors, compileOptions: { layout, zoneSize: SHUTTLING.zoneSize, piTime: CIRCUIT.piTimeS, msTime: s.gate.timeS, detectTime: s.detection.timeS, initTime: CIRCUIT.initTimeS, shuttleTime: SHUTTLING.hopS } },
    [gatesKey, circuit.qubits, shots, layout, budget.total, readout, s.runToken, s.gate.timeS],
    120,
  );
  const routing = useMemo(() => lineRoutingOverhead(body), [body]);

  const setCircuit = (next: Circuit) => {
    sim.set({ circuit: { ...next, gates: [...next.gates, ...Array.from({ length: next.qubits }, (_, q): Gate => ({ kind: "measure", q: [q] }))] }, chainSize: Math.max(s.chainSize, next.qubits) });
  };
  const add = () => {
    const a = Math.min(qa, circuit.qubits - 1);
    const b = Math.min(qb, circuit.qubits - 1);
    if (spec.arity === 2 && a === b) return;
    const gate = (spec.arity === 1 ? { kind, q: [a] } : { kind, q: [a, b] }) as Gate;
    if (spec.angle) (gate as { theta: number }).theta = angle * Math.PI;
    setCircuit({ qubits: circuit.qubits, gates: [...gates, gate] });
  };
  const qubitOptions = Array.from({ length: circuit.qubits }, (_, i) => i);
  const sel = (label: string, v: number, set: (n: number) => void) => (
    <label className="ctl select">
      <span>{label}</span>
      <select value={v} onChange={(e) => set(Number(e.target.value))}>
        {qubitOptions.map((i) => (
          <option key={i} value={i}>
            {i + 1}
          </option>
        ))}
      </select>
    </label>
  );

  const entries = run.data ? Object.entries(run.data.counts).sort((x, y) => y[1] - x[1]).slice(0, 12) : [];
  const total = run.data?.shots ?? 1;
  const schedule = run.data?.compiled.schedule ?? [];
  const end = schedule.reduce((m, e) => Math.max(m, e.start + e.duration), 1e-9);
  const colW = 40;
  const rowH = 22;
  const diagramW = Math.max(220, gates.length * colW + 40);

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Preset" value="" options={[{ id: "bell", label: "Bell pair" }, { id: "ghz", label: "GHZ" }, { id: "long", label: "Long range" }]} onChange={(p) => setCircuit(p === "bell" ? bellCircuit(circuit.qubits) : p === "ghz" ? ghz(circuit.qubits) : longRange(circuit.qubits))} />
        <Slider id="nq" label="Qubits" value={circuit.qubits} min={2} max={CIRCUIT.maxQubits} step={1} format={(v) => String(Math.round(v))} onChange={(v) => setCircuit({ qubits: Math.round(v), gates: gates.filter((g) => g.q.every((q) => q < Math.round(v))) })} hint="Ions in the chain, counted from the left." />
        <div className="gate-palette" role="group" aria-label="Gate">
          {PALETTE.map((p) => (
            <button key={p.kind} type="button" aria-pressed={kind === p.kind} onClick={() => setKind(p.kind)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="ctl-row">
          {sel(spec.arity === 2 ? "Control / first" : "Qubit", qa, setQa)}
          {spec.arity === 2 ? sel("Target / second", qb, setQb) : null}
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
        <Segmented label="Hardware layout" value={layout} options={[{ id: "chain", label: "One chain" }, { id: "qccd", label: "Multi-zone chip" }]} onChange={setLayout} />
        <Slider id="shots" label="Shots" value={shots} min={100} max={4000} log format={(v) => String(Math.round(v))} onChange={(v) => setShots(Math.round(v))} />
        <div className="btn-row">
          <button type="button" onClick={() => sim.set({ runToken: s.runToken + 1 })}>Sample again</button>
          <button type="button" disabled={!run.data} onClick={() => run.data && void getController()?.playSchedule(run.data.compiled.schedule, circuit.qubits)}>Run on the machine</button>
        </div>
        <Readouts
          items={[
            { label: "Two-qubit gates, all-to-all", value: String(routing.allToAll), note: "Every pair of ions is directly coupled through the shared motion." },
            { label: "Same circuit on a nearest-neighbor line", value: `${routing.line} gates`, note: `${routing.swaps} SWAPs of 3 gates each to bring partners together.` },
            { label: "Compiled duration", value: fmt.us(end), note: `${schedule.filter((e) => e.kind === "ms").length} entangling gates, ${schedule.filter((e) => e.kind === "shuttle").length} shuttles.` },
            { label: "Two-qubit gate error used", value: fmt.sci(errors.twoQubitError, 1), note: "From the error budget." },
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
              if (g.q.length === 2) {
                const y1 = g.q[0]! * rowH + 14;
                const y2 = g.q[1]! * rowH + 14;
                return (
                  <g key={i} className="gate" onClick={() => setCircuit({ qubits: circuit.qubits, gates: gates.filter((_, k) => k !== i) })}>
                    <line x1={x + 12} x2={x + 12} y1={y1} y2={y2} className="link" />
                    <circle cx={x + 12} cy={y1} r={4} className={g.kind === "cnot" ? "dot" : "box-two"} />
                    {g.kind === "cnot" ? <g><circle cx={x + 12} cy={y2} r={8} className="plus" /><line x1={x + 4} x2={x + 20} y1={y2} y2={y2} className="plus-l" /><line x1={x + 12} x2={x + 12} y1={y2 - 8} y2={y2 + 8} className="plus-l" /></g> : <g><circle cx={x + 12} cy={y2} r={4} className="box-two" /><text x={x + 18} y={(y1 + y2) / 2 + 3} className="tick">MS</text></g>}
                  </g>
                );
              }
              const y = g.q[0]! * rowH + 14;
              return (
                <g key={i} className="gate" onClick={() => setCircuit({ qubits: circuit.qubits, gates: gates.filter((_, k) => k !== i) })}>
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
              const ideal = run.data?.ideal[idx] ?? 0;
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
          <figcaption className="eyebrow">Compiled pulse schedule (qubit 1 is the left-most ion)</figcaption>
          <svg viewBox={`0 0 340 ${circuit.qubits * 12 + 10}`}>
            {schedule.filter((e) => e.duration > 0 || e.kind === "virtual-z").map((e, k) =>
              e.qubits.map((q) => (
                <rect key={`${k}-${q}`} x={28 + (e.start / end) * 300} y={q * 12 + 3} width={Math.max(2, (e.duration / end) * 300)} height={9} rx={1.5} fill={EVENT_COLORS[e.kind]} opacity={e.kind === "init" || e.kind === "detect" ? 0.35 : 0.9} />
              )),
            )}
            {qubitOptions.map((q) => (
              <text key={q} x={2} y={q * 12 + 11} className="tick">q{q + 1}</text>
            ))}
          </svg>
          <figcaption className="legend">
            {(["init", "pulse", "ms", "shuttle", "detect"] as const).map((k) => (
              <span key={k}><i style={{ background: EVENT_COLORS[k] }} />{k === "ms" ? "XX gate" : k === "init" ? "cool and pump" : k}</span>
            ))}
          </figcaption>
        </figure>
      </div>
      <PanelNote>
        Simplified model: gates are followed by random Pauli faults with the error budget's probability (one number per gate
        class), and each readout flips with the detection error. CNOT compiles to one XX gate and four single-qubit
        rotations; Z rotations are free frame changes.
      </PanelNote>
    </div>
  );
}
