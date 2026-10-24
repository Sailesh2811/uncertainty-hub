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
// After the shared masthead, whose stylesheet the lab's own rules override.
import { LabMasthead } from "../shared/LabMasthead";
import { HelpSheet } from "@lab-na/components/ui/HelpSheet";
import { LAB_VIEWS } from "@lab-na/data/views";
import { stageChain } from "@lab-na/data/stages";
import { sequence as findSequence } from "@lab-na/data/sequences";
import { prefersReducedMotion } from "@lab-na/systems/motion";
import "@lab-na/styles/app.css";
import "@lab-na/styles/sims.css";

/**
 * One sentence about what the canvas shows: the rung of the scale ladder and
 * the selection. It describes the canvas (aria-describedby) and is what the
 * status region says when nothing is being narrated.
 */
function sceneSummary(stage: Parameters<typeof stageChain>[0]): string {
  const here = stageChain(stage).at(-1);
  const scale = here ? `Scale: ${here.label}, ${here.subject}. ` : "";
  return `${scale}${describeContext()}`;
}

registerAllWidgets();

export function App() {
  const [controller, setController] = useState<MachineController | null>(null);
  const [director, setDirector] = useState<SequenceDirector | null>(null);
  const [loading, setLoading] = useState(true);
  const [stackOpen, setStackOpen] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const autoplay = useExploration((s) => s.autoplay);
  const selected = useExploration((s) => s.selected);
  const sequenceId = useExploration((s) => s.sequenceId);
  const compareOpen = useExploration((s) => s.compareOpen);
  const glossaryOpen = useExploration((s) => s.glossary !== null);
  const mode = useExploration((s) => s.mode);
  const stage = useExploration((s) => s.stage);
  const sequenceStep = useExploration((s) => s.sequenceStep);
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
    // The guided tour plays itself by default, unless the reader asked for
    // reduced motion; the others wait to be stepped.
    else void active.start(mode, { autoplay: mode === "tour" && !prefersReducedMotion() });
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

  /** Starts the whole-lab tour, playing on its own. With reduced motion it
   *  waits on the first step for Next or Auto play instead. */
  const startTour = useCallback(() => {
    exploration.set({ mode: "tour", moduleOpen: null, compareOpen: false, glossary: null });
    setStackOpen(false);
    void directorRef.current?.start("tour", { autoplay: !prefersReducedMotion() });
  }, []);

  const activeSequence = findSequence(sequenceId);
  const activeStep = activeSequence?.steps[sequenceStep];
  const scene = sceneSummary(stage);
  const announcement =
    activeSequence && activeStep
      ? `${activeSequence.title}, step ${sequenceStep + 1} of ${activeSequence.steps.length}: ${activeStep.title}.`
      : scene;

  // Escape always gets you out, from anywhere, including when focus is in a
  // panel rather than on the canvas. The digits fly to the named views, R
  // resets, M toggles the magnetic shield, T starts the tour and ? opens the
  // help.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const active = controllerRef.current;
      if (event.key === "Escape") {
        if (helpOpen) setHelpOpen(false);
        else if (exploration.get().selected) clear();
        // With nothing selected, Escape climbs one rung of the scale ladder,
        // so it always means one step back. An open menu or a running
        // sequence keeps its own Escape.
        else if (!exploration.get().sequenceId && !exploration.get().transitioning && !document.querySelector(".view-list")) {
          void active?.ascend();
        }
        return;
      }
      if (event.key === "?") {
        setHelpOpen((open) => !open);
        return;
      }
      if (!active || exploration.get().transitioning || exploration.get().searchOpen) return;
      const view = LAB_VIEWS.find((entry) => entry.key === event.key);
      if (view) {
        if (exploration.get().sequenceId) directorRef.current?.stop();
        exploration.set({ mode: "explore" });
        void active.goToView(view.id);
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "r") active.resetView();
      if (key === "m" && exploration.get().stage === "lab") active.setShield(!exploration.get().shield);
      if (key === "t" && !exploration.get().sequenceId) startTour();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clear, helpOpen, startTour]);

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

        <div className="actions" role="group" aria-label="Tour and help">
          <button
            type="button"
            className="action-tour"
            data-on={Boolean(sequenceId) && autoplay}
            onClick={() => {
              if (sequenceId === "tour") director?.toggle();
              else startTour();
            }}
          >
            <span aria-hidden="true">{sequenceId === "tour" && autoplay ? "❚❚" : "▶"}</span>
            {sequenceId === "tour" && autoplay ? "Pause tour" : sequenceId === "tour" ? "Play tour" : "Auto tour"}
          </button>
          <button
            type="button"
            className="action-help"
            aria-label="Controls and shortcuts"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((open) => !open)}
          >
            ?
          </button>
        </div>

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

      <Intro dismissed={Boolean(selected) || Boolean(sequenceId) || loading} onTour={startTour} />

      {helpOpen ? <HelpSheet onClose={() => setHelpOpen(false)} /> : null}

      {/* A textual equivalent of the current 3D view, for assistive tech:
          the canvas's description, and a polite status that says the tour
          step while one runs and the scale and selection otherwise. Both
          exist from the first render, and change only on a real change. */}
      <p id="lab-scene-description" className="sr-only">
        {scene}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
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
 * The opening card. It sits below the machine rather than over it: the model
 * is already visible and already interactive, and the card offers the two
 * ways in, a tour that plays itself or free exploration, then clears itself
 * the moment the reader engages with either.
 */
function Intro({ dismissed, onTour }: { dismissed: boolean; onTour: () => void }) {
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    if (engaged) return;
    const canvas = document.querySelector(".stage-mount canvas");
    const engage = () => setEngaged(true);
    canvas?.addEventListener("pointerdown", engage, { once: true });
    canvas?.addEventListener("wheel", engage, { once: true, passive: true });
    return () => {
      canvas?.removeEventListener("pointerdown", engage);
      canvas?.removeEventListener("wheel", engage);
    };
  }, [engaged, dismissed]);

  const hidden = engaged || dismissed;
  return (
    <div className="intro" data-hidden={hidden} aria-hidden={hidden}>
      <div className="intro-card surface">
        <span className="eyebrow">Qaulium AI · Virtual hardware lab</span>
        <h2>Walk round a neutral-atom quantum computer</h2>
        <p>
          From the laser table and the electronics racks, through the glass cell and the cloud of cold atoms,
          to an array of optical tweezers and one rubidium atom holding a qubit.
        </p>
        <div className="intro-actions">
          <button
            type="button"
            className="intro-primary"
            tabIndex={hidden ? -1 : 0}
            onClick={() => {
              setEngaged(true);
              onTour();
            }}
          >
            <span aria-hidden="true">▶</span> Take the guided tour
          </button>
          <button
            type="button"
            className="intro-secondary"
            tabIndex={hidden ? -1 : 0}
            onClick={() => setEngaged(true)}
          >
            Explore on my own
          </button>
          <button
            type="button"
            className="intro-secondary intro-find"
            tabIndex={hidden ? -1 : 0}
            onClick={() => {
              setEngaged(true);
              document.querySelector<HTMLInputElement>(".rail-search")?.focus();
            }}
          >
            Find a part
          </button>
        </div>
        <ol className="intro-steps">
          <li>
            <b>Look around.</b> Drag to orbit, scroll to zoom.
          </li>
          <li>
            <b>Pick a part.</b> Click a ringed marker, or choose one from the list.
          </li>
          <li>
            <b>Go deeper.</b> The scale ladder takes you inside; Esc steps back out.
          </li>
        </ol>
        <p className="hint">Press ? for every shortcut</p>
        <p className="intro-small-screen">
          This lab works best on a larger screen. On a phone, pick a part from Parts and move
          between Views in the toolbar.
        </p>
      </div>
    </div>
  );
}
