import { lazy, Suspense } from "react";
import { registerWidget } from "./index";
import { useExploration } from "@lab-ti/systems/ExplorationStore";

/**
 * Registers the live widgets a component card can embed. Each is one of the
 * dock's panels (or a compact piece of one), loaded on first use. The card
 * declares which it wants in the component's data.
 */
const lazyOf = (load: () => Promise<object>, name: string) =>
  lazy(() => load().then((m) => ({ default: (m as Record<string, React.ComponentType>)[name]! })));

const Stability = lazyOf(() => import("../sims/TrapPanels"), "StabilityPanel");
const Potential = lazyOf(() => import("../sims/TrapPanels"), "PotentialPanel");
const Pressure = lazyOf(() => import("../sims/VacuumPanel"), "VacuumPanel");
const Modes = lazyOf(() => import("../sims/ChainPanels"), "ModesPanel");
const Cooling = lazyOf(() => import("../sims/ChainPanels"), "CoolingPanel");
const Qubit = lazyOf(() => import("../sims/QubitPanel"), "QubitPanel");
const Gate = lazyOf(() => import("../sims/GatePanel"), "GatePanel");
const Readout = lazyOf(() => import("../sims/ReadoutPanel"), "ReadoutPanel");
const Budget = lazyOf(() => import("../sims/BudgetPanel"), "BudgetPanel");
const Shuttle = lazyOf(() => import("../sims/ShuttlePanel"), "ShuttlePanel");
const LevelsLazy = lazy(() => import("../sims/LevelDiagram").then((m) => ({ default: m.LevelDiagram })));
const IonLazy = lazy(() => import("../sims/IonPanel").then((m) => ({ default: m.IonPanel })));

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="widget">
      <Suspense fallback={<p className="hint">Loading...</p>}>{children}</Suspense>
    </div>
  );
}

function IonWidget({ id }: { id: string }) {
  const index = Number(id.replace("ion-", ""));
  useExploration((s) => s.selected);
  return (
    <Box>
      <IonLazy ionIndex={index} />
    </Box>
  );
}

export function registerAllWidgets() {
  registerWidget("stability", () => <Box><Stability /></Box>);
  registerWidget("potential", () => <Box><Potential /></Box>);
  registerWidget("pressure", () => <Box><Pressure /></Box>);
  registerWidget("modes", () => <Box><Modes /></Box>);
  registerWidget("cooling", () => <Box><Cooling /></Box>);
  registerWidget("bloch", () => <Box><Qubit /></Box>);
  registerWidget("gate", () => <Box><Gate /></Box>);
  registerWidget("readout", () => <Box><Readout /></Box>);
  registerWidget("budget", () => <Box><Budget /></Box>);
  registerWidget("shuttle", () => <Box><Shuttle /></Box>);
  registerWidget("levels", () => <Box><LevelsLazy compact /></Box>);
  registerWidget("ion", ({ node }) => <IonWidget id={node.id} />);
}

