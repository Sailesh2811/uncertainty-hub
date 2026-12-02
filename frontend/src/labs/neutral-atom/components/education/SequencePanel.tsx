import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { exploration, useExploration } from "@lab-na/systems/ExplorationStore";
import { sequence as findSequence } from "@lab-na/data/sequences";
import type { SequenceDirector } from "@lab-na/systems/SequenceDirector";
import { narrator } from "@lab-na/systems/narration";
import { getController } from "@lab-na/systems/controllerRef";

/**
 * The guided-experience surface.
 *
 * It sits at the bottom of the frame rather than in the side panel, because a
 * guided step is narration over a moving picture: it should read like a
 * caption, not like a document. Progress is shown as discrete rungs so the
 * length of the journey is legible before you commit to it.
 *
 * Every sequence can play itself. The bar under the caption is the step's
 * reading time running down; it is a CSS animation keyed to the director's
 * dwell, so it costs no React renders while it runs, and pausing freezes it
 * exactly where the director's clock stopped.
 */
export function SequencePanel({ director }: { director: SequenceDirector | null }) {
  const sequenceId = useExploration((s) => s.sequenceId);
  const stepIndex = useExploration((s) => s.sequenceStep);
  const transitioning = useExploration((s) => s.transitioning);
  const autoplay = useExploration((s) => s.autoplay);
  const dwelling = useExploration((s) => s.dwelling);
  const dwellEpoch = useExploration((s) => s.dwellEpoch);
  const dwellMs = useExploration((s) => s.dwellMs);
  const [busy, setBusy] = useState(false);

  const simTab = useExploration((s) => s.simTab);
  const voiceOn = useSyncExternalStore(narrator.subscribe, () => narrator.on);
  const active = findSequence(sequenceId);
  // The control is offered only where there is something to hear.
  const narrated = useMemo(() => (active ? narrator.has(active.id, active.steps) : false), [active]);

  // The caption and the toolbar above it cover the bottom of the canvas, so
  // the view is shifted up to centre the model in what is left. The
  // simulation dock does the same when it is open, and owns the inset then.
  useEffect(() => {
    if (!active || simTab) return;
    let frame = 0;
    const apply = () => {
      const caption = document.querySelector(".sequence");
      const toolbar = document.querySelector(".toolbar");
      const tops = [caption, toolbar].filter(Boolean).map((el) => (el as HTMLElement).getBoundingClientRect().top);
      if (!tops.length) return;
      getController()?.viewer.setBottomInset(window.innerHeight - Math.min(...tops) + 12);
    };
    // After the dock's own effect, which resets the inset when it closes.
    frame = requestAnimationFrame(apply);
    window.addEventListener("resize", apply);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", apply);
      getController()?.viewer.setBottomInset(0);
    };
  }, [active, simTab, stepIndex]);
  const step = active?.steps[stepIndex];

  // Arrow keys drive the sequence when one is running, and Space plays and
  // pauses it: the natural controls for a stepped narrative.
  useEffect(() => {
    if (!active || !director) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName) && event.key === " ") return;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowRight" && event.shiftKey) {
        event.preventDefault();
        void director.next();
      }
      if (event.key === "ArrowLeft" && event.shiftKey) {
        event.preventDefault();
        void director.previous();
      }
      if (event.key === " ") {
        event.preventDefault();
        director.toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, director]);

  if (!active || !step || !director) return null;

  const total = active.steps.length;
  const disabled = busy || transitioning;
  const last = stepIndex === total - 1;

  const move = async (fn: () => Promise<boolean>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };

  let status = "Shift + ← / → to step · Space to play";
  if (transitioning) status = "Travelling…";
  else if (autoplay && !dwelling) status = "Arriving…";
  else if (autoplay) status = "Playing · drag the model to pause";
  else if (last) status = "End of the tour";

  return (
    <section className="sequence surface" aria-label={active.title} data-autoplay={autoplay}>
      <header>
        <div>
          <span className="eyebrow">{active.title}</span>
          <ol className="rungs" aria-hidden="true">
            {active.steps.map((entry, i) => (
              <li key={entry.id} data-state={i === stepIndex ? "now" : i < stepIndex ? "done" : ""}>
                <button
                  type="button"
                  tabIndex={-1}
                  title={entry.title}
                  aria-label={`Step ${i + 1}: ${entry.title}`}
                  disabled={disabled}
                  onClick={() => void move(() => director.goTo(i))}
                />
              </li>
            ))}
          </ol>
        </div>
        <button
          type="button"
          className="seq-exit"
          onClick={() => {
            director.stop();
            exploration.set({ mode: "explore" });
          }}
        >
          Exit
        </button>
      </header>

      <div className="seq-body">
        <span className="seq-index num">
          {String(stepIndex + 1).padStart(2, "0")} <i>/ {String(total).padStart(2, "0")}</i>
        </span>
        <div>
          <h2>{step.title}</h2>
          <p className="prose">{step.body}</p>
        </div>
      </div>

      <div className="seq-progress" aria-hidden="true" data-on={autoplay}>
        {autoplay && dwellMs > 0 ? (
          <i
            key={`${stepIndex}-${dwellEpoch}`}
            style={{ animationDuration: `${dwellMs}ms`, animationPlayState: dwelling ? "running" : "paused" }}
          />
        ) : null}
      </div>

      <footer>
        <button
          type="button"
          className="tool"
          disabled={disabled || stepIndex === 0}
          onClick={() => void move(() => director.previous())}
        >
          ← Back
        </button>
        <button
          type="button"
          className="tool play"
          data-on={autoplay}
          onClick={() => director.toggle()}
          title={autoplay ? "Pause the tour (Space)" : "Play the tour automatically (Space)"}
        >
          <span className="play-glyph" aria-hidden="true">
            {autoplay ? "❚❚" : "▶"}
          </span>
          {autoplay ? "Pause" : last ? "Replay" : "Auto play"}
        </button>
        {narrated ? (
          <button
            type="button"
            className="tool voice"
            aria-pressed={voiceOn}
            onClick={() => {
              narrator.setOn(!voiceOn);
              // Switched on part way through a step taken by hand: read it now.
              if (!voiceOn && !autoplay) narrator.speak(active.id, step);
            }}
            title={voiceOn ? "Stop reading the steps aloud" : "Read the steps aloud"}
          >
            Voice
          </button>
        ) : null}
        {/* Not a live region: "Travelling", "Arriving" would be spoken on
            every move. The step itself is announced by the App's status. */}
        <span className="seq-hint">
          {status}
        </span>
        <button
          type="button"
          className="tool primary"
          disabled={disabled || last}
          onClick={() => void move(() => director.next())}
        >
          Next →
        </button>
      </footer>
    </section>
  );
}
