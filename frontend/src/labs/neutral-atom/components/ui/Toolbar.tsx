import { exploration, useExploration } from "@lab-na/systems/ExplorationStore";
import { openSim } from "@lab-na/components/education/SimDock";
import type { MachineController } from "@lab-na/systems/MachineController";

/**
 * View controls and the way into the simulations, comparison, glossary and
 * search. Deliberately few: the model is the interface, and a wall of buttons
 * competes with it.
 */
export function Toolbar({
  controller,
  stackOpen,
  onToggleStack,
  railOpen,
  onToggleRail,
}: {
  controller: MachineController | null;
  stackOpen: boolean;
  onToggleStack: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
}) {
  const explode = useExploration((s) => s.explode);
  const autoRotate = useExploration((s) => s.autoRotate);
  const simOpen = useExploration((s) => s.simTab !== null);
  const compareOpen = useExploration((s) => s.compareOpen);
  const glossaryOpen = useExploration((s) => s.glossary !== null);

  if (!controller) return null;

  return (
    <div className="toolbar surface" role="group" aria-label="View controls">
      {/* Only rendered on narrow viewports, where the component list shares
          the bottom sheet with the explanation panel. */}
      <button
        type="button"
        className="tool mobile-only"
        aria-pressed={railOpen}
        onClick={onToggleRail}
      >
        Parts
      </button>

      <button
        type="button"
        className="tool"
        aria-pressed={autoRotate}
        onClick={() => controller.setAutoRotate(!autoRotate)}
      >
        Orbit
      </button>

      <span className="tool-divider" aria-hidden="true" />

      <div className="explode-control">
        <label className="eyebrow" htmlFor="explode-range">
          Strip down
        </label>
        <input
          id="explode-range"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={explode}
          aria-valuetext={`${Math.round(explode * 100)} percent separated`}
          onChange={(event) => controller.setExplode(Number(event.target.value))}
        />
        <span className="num" style={{ fontSize: 10, color: "var(--text-muted)", width: 30 }}>
          {Math.round(explode * 100)}%
        </span>
      </div>

      <span className="tool-divider" aria-hidden="true" />

      <button
        type="button"
        className="tool"
        aria-pressed={simOpen}
        title="Open the live simulations for this stage"
        onClick={() => (simOpen ? exploration.set({ simTab: null }) : openSim())}
      >
        Simulate
      </button>
      <button type="button" className="tool" aria-pressed={compareOpen} onClick={() => exploration.set({ compareOpen: !compareOpen, glossary: null })}>
        Compare
      </button>
      <button type="button" className="tool" aria-pressed={glossaryOpen} onClick={() => exploration.set({ glossary: glossaryOpen ? null : "", compareOpen: false })}>
        Glossary
      </button>
      <button type="button" className="tool" title="Search (Ctrl K)" onClick={() => exploration.set({ searchOpen: true })}>
        Search
      </button>

      <span className="tool-divider" aria-hidden="true" />

      <button type="button" className="tool" aria-pressed={stackOpen} onClick={onToggleStack}>
        Stack
      </button>

      <button type="button" className="tool" onClick={() => controller.resetView()}>
        Reset
      </button>
    </div>
  );
}
