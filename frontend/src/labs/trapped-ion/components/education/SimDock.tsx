import { lazy, Suspense, useCallback, useEffect } from "react";
import { getController } from "@lab-ti/systems/controllerRef";
import { exploration, useExploration } from "@lab-ti/systems/ExplorationStore";
import { SIM_TABS, defaultTab, simTab } from "@lab-ti/data/simulations";

/**
 * The simulation dock: an instrument strip along the bottom of the view, with
 * one tab per computation the current stage can show. It sits over the model
 * rather than beside it, because the model has to stay visible while you
 * operate it: the sliders here move the trap, the chain and the beams you can
 * see. Panels load on first use, so a visitor who never opens one downloads
 * none of the physics UI.
 */
const panels: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  circuit: lazy(() => import("./sims/CircuitComposer").then((m) => ({ default: m.CircuitComposer }))),
  budget: lazy(() => import("./sims/BudgetPanel").then((m) => ({ default: m.BudgetPanel }))),
  readout: lazy(() => import("./sims/ReadoutPanel").then((m) => ({ default: m.ReadoutPanel }))),
  pressure: lazy(() => import("./sims/VacuumPanel").then((m) => ({ default: m.VacuumPanel }))),
  trap: lazy(() => import("./sims/TrapPanels").then((m) => ({ default: m.StabilityPanel }))),
  potential: lazy(() => import("./sims/TrapPanels").then((m) => ({ default: m.PotentialPanel }))),
  shuttle: lazy(() => import("./sims/ShuttlePanel").then((m) => ({ default: m.ShuttlePanel }))),
  chain: lazy(() => import("./sims/ChainPanels").then((m) => ({ default: m.ModesPanel }))),
  cooling: lazy(() => import("./sims/ChainPanels").then((m) => ({ default: m.CoolingPanel }))),
  gate: lazy(() => import("./sims/GatePanel").then((m) => ({ default: m.GatePanel }))),
  qubit: lazy(() => import("./sims/QubitPanel").then((m) => ({ default: m.QubitPanel }))),
  levels: lazy(() => import("./sims/LevelDiagram").then((m) => ({ default: m.LevelDiagram }))),
};

export function SimDock() {
  const stage = useExploration((s) => s.stage);
  const open = useExploration((s) => s.simTab);
  // Tell the viewer how much of the bottom the dock covers, so the model stays
  // centred in the space above it.
  const watch = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    // Measured from the dock's top edge to the bottom of the window, so a
    // tour caption under the dock counts too.
    const report = () => getController()?.viewer.setBottomInset(window.innerHeight - el.getBoundingClientRect().top + 12);
    const ro = new ResizeObserver(report);
    ro.observe(el);
    report();
    (el as HTMLElement & { _ro?: ResizeObserver })._ro = ro;
  }, []);
  useEffect(() => () => getController()?.viewer.setBottomInset(0), []);
  useEffect(() => {
    if (!open) getController()?.viewer.setBottomInset(0);
  }, [open]);
  if (!open) return null;
  const tabs = SIM_TABS.filter((t) => t.stages.includes(stage));
  const active = tabs.find((t) => t.id === open) ?? tabs.find((t) => t.id === defaultTab(stage)) ?? tabs[0];
  if (!active) return null;
  const Panel = panels[active.id]!;
  return (
    <section className="dock surface" aria-label="Simulations" ref={watch}>
      <header className="dock-head">
        {/* Tabs follow the ARIA pattern: one tab stop, arrows and Home/End
            move between them and select as they go. */}
        <div
          className="dock-tabs"
          role="tablist"
          aria-label="Simulation"
          onKeyDown={(e) => {
            const at = tabs.findIndex((t) => t.id === active.id);
            let next = -1;
            if (e.key === "ArrowRight") next = (at + 1) % tabs.length;
            else if (e.key === "ArrowLeft") next = (at - 1 + tabs.length) % tabs.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = tabs.length - 1;
            if (next < 0) return;
            e.preventDefault();
            exploration.set({ simTab: tabs[next]!.id });
            requestAnimationFrame(() => document.getElementById(`sim-tab-${tabs[next]!.id}`)?.focus());
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              id={`sim-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={t.id === active.id}
              aria-controls="sim-tabpanel"
              tabIndex={t.id === active.id ? 0 : -1}
              onClick={() => exploration.set({ simTab: t.id })}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" className="panel-close" aria-label="Close simulations" onClick={() => exploration.set({ simTab: null })}>
          ×
        </button>
      </header>
      <p className="dock-blurb">{active.blurb}</p>
      <div className="dock-body" role="tabpanel" id="sim-tabpanel" aria-labelledby={`sim-tab-${active.id}`}>
        <Suspense fallback={<p className="hint">Loading the simulation...</p>}>
          <Panel />
        </Suspense>
      </div>
    </section>
  );
}

/** Opens the dock on a tab (or the stage's default). */
export function openSim(id?: string) {
  const stage = exploration.get().stage;
  const tab = simTab(id ?? null)?.id ?? defaultTab(stage);
  exploration.set({ simTab: tab });
}
