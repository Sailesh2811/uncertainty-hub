import { lazy, Suspense } from "react";
import { registerWidget } from "./index";

/**
 * Registers the live widgets a component card can embed. Each is one of the
 * dock's panels (or a compact piece of one), loaded on first use. The card
 * declares which it wants in the component's data.
 */
const lazyOf = (load: () => Promise<object>, name: string) =>
  lazy(() => load().then((m) => ({ default: (m as Record<string, React.ComponentType>)[name]! })));

const Mot = lazyOf(() => import("../sims/MotPanel"), "MotPanel");
const Tweezer = lazyOf(() => import("../sims/TweezerPanel"), "TweezerPanel");
const Loading = lazyOf(() => import("../sims/LoadingPanel"), "LoadingPanel");
const Rearrange = lazyOf(() => import("../sims/RearrangePanel"), "RearrangePanel");
const Rydberg = lazyOf(() => import("../sims/RydbergPanel"), "RydbergPanel");
const ManyBody = lazyOf(() => import("../sims/ManyBodyPanel"), "ManyBodyPanel");
const Analog = lazyOf(() => import("../sims/AnalogPanel"), "AnalogPanel");
const Scaling = lazyOf(() => import("../sims/ScalingPanel"), "ScalingPanel");
const Pressure = lazyOf(() => import("../sims/VacuumPanel"), "VacuumPanel");
const Qubit = lazyOf(() => import("../sims/QubitPanel"), "QubitPanel");
const Gate = lazyOf(() => import("../sims/RydbergGatePanel"), "RydbergGatePanel");
const Readout = lazyOf(() => import("../sims/ReadoutPanel"), "ReadoutPanel");
const Budget = lazyOf(() => import("../sims/BudgetPanel"), "BudgetPanel");
const LevelsLazy = lazy(() => import("../sims/LevelDiagram").then((m) => ({ default: m.LevelDiagram })));
const AtomLazy = lazy(() => import("../sims/AtomPanel").then((m) => ({ default: m.AtomPanel })));

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="widget">
      <Suspense fallback={<p className="hint">Loading...</p>}>{children}</Suspense>
    </div>
  );
}

export function registerAllWidgets() {
  registerWidget("mot", () => <Box><Mot /></Box>);
  registerWidget("tweezer", () => <Box><Tweezer /></Box>);
  registerWidget("loading", () => <Box><Loading /></Box>);
  registerWidget("rearrange", () => <Box><Rearrange /></Box>);
  registerWidget("rydberg", () => <Box><Rydberg /></Box>);
  registerWidget("manybody", () => <Box><ManyBody /></Box>);
  registerWidget("analog", () => <Box><Analog /></Box>);
  registerWidget("scaling", () => <Box><Scaling /></Box>);
  registerWidget("pressure", () => <Box><Pressure /></Box>);
  registerWidget("bloch", () => <Box><Qubit /></Box>);
  registerWidget("gate", () => <Box><Gate /></Box>);
  registerWidget("readout", () => <Box><Readout /></Box>);
  registerWidget("budget", () => <Box><Budget /></Box>);
  registerWidget("levels", () => <Box><LevelsLazy compact /></Box>);
  registerWidget("atom", () => <Box><AtomLazy /></Box>);
}
