import { lazy, Suspense, useCallback, useEffect } from "react";
import { getController } from "@lab-sc/systems/controllerRef";
import { exploration, useExploration } from "@lab-sc/systems/ExplorationStore";
import { SIM_TABS, defaultTab, simTab } from "@lab-sc/data/simulations";
import { FridgeConsole } from "./FridgeConsole";

/** The refrigerator console, already loaded with the app, drawn inside the dock. */
const FridgePanel = () => <FridgeConsole embedded />;

/**
 * The simulation dock: an instrument strip along the bottom of the view, with
 * one tab per computation the current stage can show. It sits over the model
 * rather than beside it, because the model has to stay visible while you
 * operate it. The numbers come from the hardware chapters' own physics, so
 * the lab and the lessons agree. Panels load on first use, so a visitor who
 * never opens one downloads none of the physics UI.
 */
const panels: Record<string, React.ComponentType> = {
  heat: lazy(() => import("./sims/HeatPanel").then((m) => ({ default: m.HeatPanel }))),
  photons: lazy(() => import("./sims/PhotonsPanel").then((m) => ({ default: m.PhotonsPanel }))),
  fridge: FridgePanel,
  pulse: lazy(() => import("./sims/PulsePanel").then((m) => ({ default: m.PulsePanel }))),
  readout: lazy(() => import("./sims/ReadoutPanel").then((m) => ({ default: m.ReadoutPanel }))),
  coherence: lazy(() => import("./sims/CoherencePanel").then((m) => ({ default: m.CoherencePanel }))),
  collisions: lazy(() => import("./sims/CollisionsPanel").then((m) => ({ default: m.CollisionsPanel }))),
  transmon: lazy(() => import("./sims/TransmonPanel").then((m) => ({ default: m.TransmonPanel }))),
  junction: lazy(() => import("./sims/JunctionPanel").then((m) => ({ default: m.JunctionPanel }))),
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
