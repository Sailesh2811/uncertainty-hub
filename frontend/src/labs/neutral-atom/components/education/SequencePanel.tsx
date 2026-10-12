import { useEffect, useState } from "react";
import { useExploration } from "@lab-na/systems/ExplorationStore";
import { sequence as findSequence } from "@lab-na/data/sequences";
import type { SequenceDirector } from "@lab-na/systems/SequenceDirector";

/**
 * The guided-experience surface.
 *
 * It sits at the bottom of the frame rather than in the side panel, because a
 * guided step is narration over a moving picture — it should read like a
 * caption, not like a document. Progress is shown as discrete rungs so the
 * length of the journey is legible before you commit to it.
 */
export function SequencePanel({ director }: { director: SequenceDirector | null }) {
  const sequenceId = useExploration((s) => s.sequenceId);
  const stepIndex = useExploration((s) => s.sequenceStep);
  const transitioning = useExploration((s) => s.transitioning);
  const [busy, setBusy] = useState(false);

  const active = findSequence(sequenceId);
  const step = active?.steps[stepIndex];

  // Arrow keys drive the sequence when one is running — the most natural
  // control for a stepped narrative, and it keeps hands off the mouse.
  useEffect(() => {
    if (!active || !director) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowRight" && event.shiftKey) {
        event.preventDefault();
        void director.next();
      }
      if (event.key === "ArrowLeft" && event.shiftKey) {
        event.preventDefault();
        void director.previous();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, director]);

  if (!active || !step || !director) return null;

  const total = active.steps.length;
  const disabled = busy || transitioning;

  const move = async (fn: () => Promise<boolean>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };

  return (
    <section className="sequence surface" aria-label={active.title}>
      <header>
        <div>
          <span className="eyebrow">{active.title}</span>
          <ol className="rungs" aria-hidden="true">
            {active.steps.map((entry, i) => (
              <li key={entry.id} data-state={i === stepIndex ? "now" : i < stepIndex ? "done" : ""}>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Step ${i + 1}`}
                  disabled={disabled}
                  onClick={() => void move(() => director.goTo(i))}
                />
              </li>
            ))}
          </ol>
        </div>
        <button type="button" className="seq-exit" onClick={() => director.stop()}>
          Exit
        </button>
      </header>

      <div className="seq-body">
        <span className="seq-index num">
          {String(stepIndex + 1).padStart(2, "0")} <i>/ {String(total).padStart(2, "0")}</i>
        </span>
        <div>
          <h3>{step.title}</h3>
          <p className="prose">{step.body}</p>
        </div>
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
        <span className="seq-hint" aria-live="polite">
          {transitioning ? "Travelling…" : "Shift + ← / → to step"}
        </span>
        <button
          type="button"
          className="tool primary"
          disabled={disabled || stepIndex === total - 1}
          onClick={() => void move(() => director.next())}
        >
          Next →
        </button>
      </footer>
    </section>
  );
}
