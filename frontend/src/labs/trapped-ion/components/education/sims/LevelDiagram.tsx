import { useState } from "react";
import { exploration, useExploration } from "@lab-ti/systems/ExplorationStore";
import { sim, useSim } from "@lab-ti/systems/SimulationStore";
import { getController } from "@lab-ti/systems/controllerRef";
import { SPECIES, SPECIES_IDS, type Level, type Species, type Transition } from "@lab-ti/data/species";
import { laser, spectrumLabel, styleNote, type Laser } from "@lab-ti/data/lasers";

/**
 * The level diagram. Interactive: hovering or focusing a transition names its
 * laser, wavelength, linewidth and purpose, and lights the same beam in the 3D
 * scene (the controller listens to `hoveredTransition`). Drawn from the
 * species data, so switching species redraws it and rebuilds the atom stage.
 * Hyperfine sublevels are spaced evenly and drawn far larger than their real
 * splitting, and the diagram says so.
 */

const W = 340;
const H = 270;
const COLS: Record<Level["column"], number> = { S: 70, P: 170, D: 262, F: 262, virtual: 170 };

/** A laser's colour as ink on the panel. In light mode it is the wavelength
 *  colour exactly (`--laser-mix` is 100%); in dark mode it is mixed toward
 *  the text colour until a violet or deep red line still reads on navy. */
const ink = (color: string) => `color-mix(in srgb, ${color} var(--laser-mix, 100%), var(--text-primary))`;

function dash(l: Laser) {
  return l.style === "hatch" ? "1.5 2.5" : l.style === "dashed" ? "6 3" : l.style === "ribbon" ? "1 2" : undefined;
}

function layout(sp: Species) {
  const pTop = sp.levels.find((l) => l.id === "P1/2")!.energyCm;
  const y = (l: Level) => (l.virtual ? 36 : 232 - (l.energyCm / pTop) * 150);
  const spots = new Map<string, { x: number; y: number }>();
  for (const l of sp.levels) {
    const subs = l.sublevels ?? [];
    const bars = Math.max(subs.length, 1);
    subs.forEach((s, k) => spots.set(s.id, { x: COLS[l.column], y: y(l) - k * 9 }));
    spots.set(l.id, { x: COLS[l.column], y: y(l) - ((bars - 1) * 9) / 2 });
  }
  return { y, spots };
}

export function LevelDiagram({ compact = false }: { compact?: boolean }) {
  const speciesId = useSim((s) => s.species);
  const hovered = useExploration((s) => s.hoveredTransition);
  const [pinned, setPinned] = useState<string | null>(null);
  const sp = SPECIES[speciesId];
  const { y, spots } = layout(sp);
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
      <div className="species-row" role="group" aria-label="Ion species">
        {SPECIES_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={speciesId === id}
            onClick={() => {
              const c = getController();
              if (c) void c.setSpecies(id);
              else sim.set({ species: id });
              setPinned(null);
            }}
          >
            {SPECIES[id].symbol}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${compact ? 240 : H}`} role="group" aria-label={`Energy levels of ${sp.symbol}`}>
        <title>{`Energy levels and laser transitions of ${sp.symbol}`}</title>
        {sp.levels.map((l) => {
          const subs = l.sublevels ?? [];
          const bars = Math.max(subs.length, 1);
          return (
            <g key={l.id}>
              {Array.from({ length: bars }, (_, k) => (
                <line
                  key={k}
                  x1={COLS[l.column] - 26}
                  x2={COLS[l.column] + 26}
                  y1={y(l) - k * 9}
                  y2={y(l) - k * 9}
                  className={l.virtual ? "lvl-virtual" : "lvl-bar"}
                />
              ))}
              {subs.map((s, k) => (
                <text key={s.id} className="lvl-sub" x={COLS[l.column] - 30} y={y(l) - k * 9 + 3} textAnchor="end">
                  {s.label}
                </text>
              ))}
              <text className="lvl-name" x={COLS[l.column]} y={y(l) + 13} textAnchor="middle">
                {l.label}
              </text>
            </g>
          );
        })}
        {sp.branching.map((b, i) => {
          const a = spots.get(b.from);
          const c = spots.get(b.to);
          if (!a || !c) return null;
          const mx = (a.x + c.x) / 2;
          const my = (a.y + c.y) / 2 - 8;
          return (
            <g key={`b${i}`}>
              <path d={`M${a.x - 12},${a.y + 2} Q${mx},${my} ${c.x + (c.x < a.x ? 12 : -12)},${c.y - 2}`} className="decay" />
              <text className="branch" x={mx} y={my + 2} textAnchor="middle">
                {(b.fraction * 100).toFixed(1)} %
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
          const off = same ? 30 : ((index % 4) - 1.5) * 9;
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
            <span className="num">
              {active.linewidthMHz !== undefined ? `Linewidth ${active.linewidthMHz} MHz` : (active.linewidthText ?? "")}
            </span>
            <p>{active.purpose}</p>
            <small>{styleNote(laser(active.laser))}</small>
          </div>
        ) : (
          <p className="hint">
            Hover or focus a transition to see its laser and purpose, and to light its beam in the scene. Hyperfine
            sublevels are spaced for readability, not to scale.
          </p>
        )}
      </figcaption>
    </figure>
  );
}
