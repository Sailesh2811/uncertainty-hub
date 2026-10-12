import { useCallback, useEffect, useRef, useState } from "react";
import { MachineView } from "@lab-na/components/3d/MachineView";
import { ComponentRail } from "@lab-na/components/navigation/ComponentRail";
import { ModeBar } from "@lab-na/components/navigation/ModeBar";
import { Breadcrumb } from "@lab-na/components/navigation/Breadcrumb";
import { ComponentPanel } from "@lab-na/components/education/ComponentPanel";
import { HoverCallout } from "@lab-na/components/hotspots/HoverCallout";
import { Toolbar } from "@lab-na/components/ui/Toolbar";
import { ScaleLadder } from "@lab-na/components/navigation/ScaleLadder";
import { SequencePanel } from "@lab-na/components/education/SequencePanel";
import { ModuleLibrary } from "@lab-na/components/education/ModuleLibrary";
import { StackView } from "@lab-na/components/education/StackView";
import { SimDock } from "@lab-na/components/education/SimDock";
import { ComparePanel } from "@lab-na/components/education/ComparePanel";
import { GlossaryPanel } from "@lab-na/components/education/GlossaryPanel";
import { SearchPalette } from "@lab-na/components/navigation/SearchPalette";
import { registerAllWidgets } from "@lab-na/components/education/widgets/register";
import { setController as publishController } from "@lab-na/systems/controllerRef";
import { startDeepLinks } from "@lab-na/systems/deeplink";
import type { SequenceDirector } from "@lab-na/systems/SequenceDirector";
import type { ExplorationMode } from "@lab-na/systems/ExplorationStore";
import { exploration, useExploration } from "@lab-na/systems/ExplorationStore";
import { describeContext } from "@lab-na/systems/TutorContext";
import type { MachineController } from "@lab-na/systems/MachineController";
import "@lab-na/styles/app.css";
import { LabMasthead } from "../shared/LabMasthead";
import "@lab-na/styles/sims.css";

registerAllWidgets();

export function App() {
  const [controller, setController] = useState<MachineController | null>(null);
  const [director, setDirector] = useState<SequenceDirector | null>(null);
  const [loading, setLoading] = useState(true);
  const [stackOpen, setStackOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const selected = useExploration((s) => s.selected);
  const sequenceId = useExploration((s) => s.sequenceId);
  const compareOpen = useExploration((s) => s.compareOpen);
  const glossaryOpen = useExploration((s) => s.glossary !== null);
  const mode = useExploration((s) => s.mode);
  const controllerRef = useRef<MachineController | null>(null);
  const directorRef = useRef<SequenceDirector | null>(null);

  const stopLinks = useRef<(() => void) | null>(null);
  const handleReady = useCallback((instance: MachineController) => {
    controllerRef.current = instance;
    publishController(instance);
    setController(instance);
    void import("@lab-na/systems/SequenceDirector").then(({ SequenceDirector }) => {
      const created = new SequenceDirector(instance);
      directorRef.current = created;
      setDirector(created);
      // Deep links start once both the controller and the director exist.
      stopLinks.current?.();
      stopLinks.current = startDeepLinks(instance, () => directorRef.current);
    });
  }, []);

  useEffect(() => () => stopLinks.current?.(), []);

  /**
   * Modes are not separate screens — they are different ways into the same
   * machine, so switching one only changes which guided experience is running.
   */
  const handleMode = useCallback((mode: ExplorationMode) => {
    const active = directorRef.current;
    if (!active) return;
    if (mode === "explore" || mode === "learn") active.stop();
    else void active.start(mode);
    if (mode !== "learn") exploration.set({ moduleOpen: null });
  }, []);

  /**
   * "Show in machine" is the join between the curriculum and the model. It
   * leaves the reader in Learn mode but moves the camera, so the text and the
   * thing it describes are on screen together.
   */
  const showInMachine = useCallback((id: string) => {
    void controllerRef.current?.revealComponent(id);
  }, []);

  const select = useCallback((id: string) => {
    exploration.set({ compareOpen: false, glossary: null });
    controllerRef.current?.select(id);
    // On mobile the list and the explanation share one sheet, so choosing a
    // part has to hand the sheet over to the explanation.
    setRailOpen(false);
  }, []);

  const clear = useCallback(() => {
    controllerRef.current?.clearSelection({ returnHome: true });
  }, []);

  const descend = useCallback((id: string) => {
    void controllerRef.current?.descendInto(id);
  }, []);

  // Escape always gets you out, from anywhere, including when focus is in a
  // panel rather than on the canvas.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && exploration.get().selected) clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clear]);

  return (
    <div className="app" data-sequence={Boolean(sequenceId)} data-rail={railOpen}>
      <a className="skip-link" href="#component-list">
        Skip to component list
      </a>

      <MachineView onReady={handleReady} onLoadingChange={setLoading} />
      <HoverCallout controller={controller} />

      <div className="overlay">
        <LabMasthead title="Neutral atom" blurb="The neutral atom quantum computer, from the lab to a single atom." />

        <ModeBar onChange={handleMode} />

        <div id="component-list" style={{ display: "contents" }}>
          <ComponentRail onSelect={select} open={railOpen} onClose={() => setRailOpen(false)} />
        </div>

        {glossaryOpen ? (
          <GlossaryPanel onShowInMachine={showInMachine} />
        ) : compareOpen ? (
          <ComparePanel />
        ) : stackOpen ? (
          <StackView
            onSelect={(id) => {
              setStackOpen(false);
              showInMachine(id);
            }}
            onClose={() => setStackOpen(false)}
          />
        ) : mode === "learn" ? (
          <ModuleLibrary onShowInMachine={showInMachine} />
        ) : selected && !sequenceId ? (
          <ComponentPanel onSelect={select} onClose={clear} onDescend={descend} />
        ) : null}

        {sequenceId ? <SequencePanel director={director} /> : null}

        <SimDock />

        <ScaleLadder controller={controller} />
        <Toolbar
          controller={controller}
          stackOpen={stackOpen}
          onToggleStack={() => setStackOpen((open) => !open)}
          railOpen={railOpen}
          onToggleRail={() => setRailOpen((open) => !open)}
        />
        <Breadcrumb onSelect={select} />
      </div>

      <SearchPalette controller={controller} />

      <Intro dismissed={Boolean(selected) || Boolean(sequenceId)} />

      {/* A textual equivalent of the current 3D view, for assistive tech. */}
      <p className="sr-only" role="status" aria-live="polite">
        {describeContext()}
      </p>

      <div className="loading" data-done={!loading}>
        <div>
          <div className="bar">
            <i />
          </div>
          <p className="label">Pumping down to ultra-high vacuum</p>
        </div>
      </div>
    </div>
  );
}

/**
 * The opening statement. It sits over the model rather than in front of it —
 * the machine is already visible and already interactive underneath, and the
 * text clears itself the moment the user engages.
 */
function Intro({ dismissed }: { dismissed: boolean }) {
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    if (engaged) return;
    const engage = () => setEngaged(true);
    window.addEventListener("pointerdown", engage, { once: true });
    window.addEventListener("wheel", engage, { once: true, passive: true });
    window.addEventListener("keydown", engage, { once: true });
    return () => {
      window.removeEventListener("pointerdown", engage);
      window.removeEventListener("wheel", engage);
      window.removeEventListener("keydown", engage);
    };
  }, [engaged]);

  return (
    <div className="intro" data-hidden={engaged || dismissed} aria-hidden={engaged || dismissed}>
      <div className="intro-inner">
        <h2>Qaulium AI Neutral-Atom Virtual Labs</h2>
        <p>
          Explore a machine that computes with single atoms held by light: from the lasers and racks of the lab,
          through the glass cell and the cloud of cold atoms, to an array of tweezers and one rubidium atom holding a qubit.
        </p>
        <p className="hint">Drag to orbit · scroll to zoom · click any marker</p>
      </div>
    </div>
  );
}
