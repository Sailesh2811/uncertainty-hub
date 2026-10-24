import { useCallback, useEffect, useRef, useState } from "react";
import { MachineView } from "@lab-sc/components/3d/MachineView";
import { ComponentRail } from "@lab-sc/components/navigation/ComponentRail";
import { ModeBar } from "@lab-sc/components/navigation/ModeBar";
import { Breadcrumb } from "@lab-sc/components/navigation/Breadcrumb";
import { ComponentPanel } from "@lab-sc/components/education/ComponentPanel";
import { HoverCallout } from "@lab-sc/components/hotspots/HoverCallout";
import { Toolbar } from "@lab-sc/components/ui/Toolbar";
import { ScaleLadder } from "@lab-sc/components/navigation/ScaleLadder";
import { FridgeConsole } from "@lab-sc/components/education/FridgeConsole";
import { SequencePanel } from "@lab-sc/components/education/SequencePanel";
import { ModuleLibrary } from "@lab-sc/components/education/ModuleLibrary";
import { StackView } from "@lab-sc/components/education/StackView";
import { SimDock } from "@lab-sc/components/education/SimDock";
import { ComparePanel } from "@lab-sc/components/education/ComparePanel";
import { GlossaryPanel } from "@lab-sc/components/education/GlossaryPanel";
import { SearchPalette } from "@lab-sc/components/navigation/SearchPalette";
import { setController as publishController } from "@lab-sc/systems/controllerRef";
import { startDeepLinks } from "@lab-sc/systems/deeplink";
import type { SequenceDirector } from "@lab-sc/systems/SequenceDirector";
import type { ExplorationMode } from "@lab-sc/systems/ExplorationStore";
import { exploration, useExploration } from "@lab-sc/systems/ExplorationStore";
import { describeContext } from "@lab-sc/systems/TutorContext";
import type { StageId } from "@lab-sc/data/schema";
import type { MachineController } from "@lab-sc/systems/MachineController";
import { LabMasthead } from "../shared/LabMasthead";
import { HelpSheet } from "@lab-sc/components/ui/HelpSheet";
import { MACHINE_VIEWS } from "@lab-sc/data/views";
import { stageChain } from "@lab-sc/data/stages";
import { sequence as findSequence } from "@lab-sc/data/sequences";
import { prefersReducedMotion } from "@lab-sc/systems/motion";
import "@lab-sc/styles/app.css";
import "@lab-sc/styles/sims.css";

/**
 * One sentence about what the canvas shows: the rung of the scale ladder and
 * the selection. It describes the canvas (aria-describedby) and is what the
 * status region says when nothing is being narrated.
 */
function sceneSummary(stage: StageId): string {
  const here = stageChain(stage).at(-1);
  const scale = here ? `Scale: ${here.label}, ${here.subject}. ` : "";
  return `${scale}${describeContext()}`;
}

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
  const mode = useExploration((s) => s.mode);
  const stage = useExploration((s) => s.stage);
  const sequenceStep = useExploration((s) => s.sequenceStep);
  const compareOpen = useExploration((s) => s.compareOpen);
  const glossaryOpen = useExploration((s) => s.glossary !== null);
  const simOpen = useExploration((s) => s.simTab !== null);
  const controllerRef = useRef<MachineController | null>(null);
  const directorRef = useRef<SequenceDirector | null>(null);

  const stopLinks = useRef<(() => void) | null>(null);
  const handleReady = useCallback((instance: MachineController) => {
    controllerRef.current = instance;
    publishController(instance);
    setController(instance);
    void import("@lab-sc/systems/SequenceDirector").then(({ SequenceDirector }) => {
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
    // The guided tour plays itself by default, unless the reader asked for
    // reduced motion; the others wait to be stepped.
    if (mode === "tour") void active.start("tour", { autoplay: !prefersReducedMotion() });
    else if (mode === "signal") void active.start("signal");
    else if (mode === "helium") void active.start("helium");
    else if (mode === "deeper") void active.start("deeper");
    else active.stop();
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

  /** Starts the whole-machine tour, playing on its own. With reduced motion
   *  it waits on the first step for Next or Auto play instead. */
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
  // resets, S toggles the shields, T starts the tour and ? opens the help.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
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
      const view = MACHINE_VIEWS.find((entry) => entry.key === event.key);
      if (view) {
        if (exploration.get().sequenceId) directorRef.current?.stop();
        exploration.set({ mode: "explore" });
        void active.goToView(view.id);
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "r") active.resetView();
      if (key === "s" && exploration.get().stage === "machine") active.setShields(!exploration.get().shields);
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
        <LabMasthead title="Superconducting" blurb="The superconducting quantum computer, from the room to the qubit." />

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

        {/* The console belongs to the three fridge stages and to nothing else.
            It is hidden while a sequence is running — the narration owns the
            screen there, and the machine should be at its nominal settings
            while someone is being walked round the loop — and while the
            curriculum or the system stack is open, since those take the whole
            column it sits in. The simulation dock takes the same slot, and
            carries the same console as its Refrigerator tab, so it wins. */}
        {FRIDGE_STAGES.has(stage) && !sequenceId && !stackOpen && mode !== "learn" && !simOpen ? (
          <FridgeConsole />
        ) : null}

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

      <Intro
        dismissed={Boolean(selected) || Boolean(sequenceId) || simOpen || compareOpen || glossaryOpen || loading}
        onTour={startTour}
      />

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
          <p className="label">Cooling to base temperature</p>
        </div>
      </div>
    </div>
  );
}

/** The stages inside the refrigerator, where the console has something to run. */
const FRIDGE_STAGES = new Set<StageId>(["cryostat", "mixing-chamber", "still"]);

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
        <h2>Walk round a superconducting quantum computer</h2>
        <p>
          From the room-temperature racks, through the dilution refrigerator, down to a single
          Josephson junction at ten millikelvin.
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
