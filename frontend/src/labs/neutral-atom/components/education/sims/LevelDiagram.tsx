import { useState } from "react";
import { exploration, useExploration } from "../../../systems/ExplorationStore";
import { sim, useSim } from "../../../systems/SimulationStore";
import { getController } from "../../../systems/controllerRef";
import { SPECIES, ATOM_IDS, type Level, type AtomSpecies, type Transition } from "@lab-na/data/atoms";
import { laser, spectrumLabel, styleNote, type Laser } from "@lab-na/data/lasers";

/**
 * The level diagram. Interactive: hovering or focusing a transition names its
 * laser, wavelength, linewidth and purpose, and lights the same beam in the 3D
 * scene (the controller listens to `hoveredTransition`). Drawn from the
 * species data, so switching species redraws it and rebuilds the atom stage.
 * The layout is a schematic: levels are placed by kind (ground, first excited,
 * metastable, intermediate, Rydberg), not by energy, and hyperfine sublevels
 * are spaced evenly, far larger than their real splitting. The diagram says so.
 */

const W = 340;
const H = 270;

const ROW: Record<Level["column"], number> = { S: 236, P: 178, metastable: 128, intermediate: 100, rydberg: 44, virtual: 150 };

/** A laser's colour as ink on the panel. In light mode it is the wavelength
 *  colour exactly (`--laser-mix` is 100%); in dark mode it is mixed toward
 *  the text colour until a violet or deep red line still reads on navy. */
const ink = (color: string) => `color-mix(in srgb, ${color} var(--laser-mix, 100%), var(--text-primary))`;

function dash(l: Laser) {
  return l.style === "hatch" ? "1.5 2.5" : l.style === "dashed" ? "6 3" : l.style === "ribbon" ? "1 2" : undefined;
}

/** Places each level by kind and spreads the levels of one kind across the width. */
function layout(sp: AtomSpecies) {
  const byColumn = new Map<Level["column"], Level[]>();
  for (const l of sp.levels) byColumn.set(l.column, [...(byColumn.get(l.column) ?? []), l]);
  const pos = new Map<string, { x: number; y: number }>();
  const xBand: Record<Level["column"], [number, number]> = { S: [20, 90], P: [100, 210], metastable: [100, 210], intermediate: [215, 270], rydberg: [270, 330], virtual: [215, 270] };
  for (const [col, levels] of byColumn) {
    const [a, b] = xBand[col];
    const sorted = [...levels].sort((p, q) => p.energyCm - q.energyCm);
    sorted.forEach((l, i) => {
      const x = sorted.length === 1 ? (a + b) / 2 : a + ((b - a) * (i + 0.5)) / sorted.length;
      pos.set(l.id, { x, y: ROW[col] });
    });
  }
  const spots = new Map<string, { x: number; y: number }>();
  for (const l of sp.levels) {
    const p = pos.get(l.id)!;
    const subs = l.sublevels ?? [];
    subs.forEach((s, k) => spots.set(s.id, { x: p.x, y: p.y - k * 9 }));
    spots.set(l.id, { x: p.x, y: p.y - ((Math.max(subs.length, 1) - 1) * 9) / 2 });
  }
  return { pos, spots };
}

export function LevelDiagram({ compact = false }: { compact?: boolean }) {
  const atomId = useSim((s) => s.atom);
  const hovered = useExploration((s) => s.hoveredTransition);
  const [pinned, setPinned] = useState<string | null>(null);
  const sp = SPECIES[atomId];
  const { pos, spots } = layout(sp);
  const active = sp.transitions.find((t) => t.id === (hovered ?? pinned));
  const seen = new Set<string>();
  const drawn: { t: Transition; index: number }[] = [];
  sp.transitions.forEach((t, index) => {
    const sig = `${t.from}|${t.fromSub}|${t.to}|${t.toSub}|${t.laser}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    drawn.push({ t, index });
  });
  const lightOn = (id: string | null) => exploration.set({ hoveredTransition: id });

  return (
    <figure className="levels-diagram">
      <div className="species-row" role="group" aria-label="Atom species">
        {ATOM_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={atomId === id}
            onClick={() => {
              const c = getController();
              if (c) void c.setSpecies(id);
              else sim.set({ atom: id });
              setPinned(null);
            }}
          >
            {SPECIES[id].symbol}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${compact ? 250 : H}`} role="group" aria-label={`Energy levels of ${sp.symbol}`}>
        <title>{`Energy levels and laser transitions of ${sp.symbol}`}</title>
        {sp.levels.map((l) => {
          const p = pos.get(l.id)!;
          const subs = l.sublevels ?? [];
          const bars = Math.max(subs.length, 1);
          return (
            <g key={l.id}>
              {Array.from({ length: bars }, (_, k) => (
                <line key={k} x1={p.x - 22} x2={p.x + 22} y1={p.y - k * 9} y2={p.y - k * 9} className={l.virtual ? "lvl-virtual" : "lvl-bar"} />
              ))}
              {subs.map((s, k) => (
                <text key={s.id} className="lvl-sub" x={p.x - 25} y={p.y - k * 9 + 3} textAnchor="end">
                  {s.label}
                </text>
              ))}
              <text className="lvl-name" x={p.x} y={p.y + 13} textAnchor="middle">
                {l.virtual ? "virtual" : l.label}
              </text>
            </g>
          );
        })}
        {drawn.map(({ t, index }) => {
          const a = spots.get(t.fromSub ?? t.from);
          const c = spots.get(t.toSub ?? t.to);
          if (!a || !c) return null;
          const l = laser(t.laser);
          const same = t.from === t.to;
          const off = same ? 30 : ((index % 4) - 1.5) * 7;
          const x1 = a.x + off;
          const x2 = c.x + off;
          const on = active?.id === t.id || (active && active.from === t.from && active.to === t.to && active.laser === t.laser && active.fromSub === t.fromSub && active.toSub === t.toSub);
          return (
            <g
              key={t.id}
              className="tr"
              data-on={on}
              tabIndex={0}
              role="button"
              aria-label={`${t.label}, ${l.label}`}
              onMouseEnter={() => lightOn(t.id)}
              onMouseLeave={() => lightOn(null)}
              onFocus={() => lightOn(t.id)}
              onBlur={() => lightOn(null)}
              onClick={() => setPinned(pinned === t.id ? null : t.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setPinned(pinned === t.id ? null : t.id)}
            >
              <line x1={x1} y1={a.y} x2={x2} y2={c.y} stroke="transparent" strokeWidth={12} />
              <line x1={x1} y1={a.y} x2={x2} y2={c.y} style={{ stroke: ink(l.color) }} strokeWidth={on ? 3 : 1.8} strokeDasharray={dash(l)} markerEnd={`url(#ah-${t.laser})`} />
              <defs>
                <marker id={`ah-${t.laser}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" style={{ fill: ink(l.color) }} />
                </marker>
              </defs>
              <text className="tr-label" x={(x1 + x2) / 2 + (same ? 4 : 5)} y={(a.y + c.y) / 2 + 3} style={{ fill: ink(l.color) }}>
                {spectrumLabel(l)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>
        {active ? (
          <div className="tr-card">
            <b style={{ color: ink(laser(active.laser).color) }}>{laser(active.laser).label}</b>
            <span className="num">{active.linewidthText ?? (active.linewidthMhz !== undefined ? `Linewidth ${active.linewidthMhz} MHz` : "")}</span>
            <p>{active.purpose}</p>
            <small>{styleNote(laser(active.laser))}</small>
          </div>
        ) : (
          <p className="hint">
            Hover or focus a transition to see its laser and purpose, and to light its beam in the scene. Schematic: levels are
            placed by kind, not by energy, and hyperfine sublevels are spaced for readability. The Rydberg level is far above
            the others; the gap is not drawn to scale.
          </p>
        )}
      </figcaption>
    </figure>
  );
}
