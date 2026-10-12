import { useEffect, useRef } from "react";
import { LAB_VIEWS } from "@lab-ti/data/views";

const MOUSE: [string, string][] = [
  ["Drag", "Orbit round the lab"],
  ["Right drag or Shift drag", "Pan"],
  ["Scroll or pinch", "Zoom"],
  ["Click a marker or part", "Select it and fly to it"],
  ["Click it again", "Deselect"],
];

const KEYS: [string, string][] = [
  ["T", "Start the guided tour"],
  ["Space", "Play or pause a running tour"],
  ["Shift ← / →", "Previous or next tour step"],
  ["M", "Show or hide the magnetic shield"],
  ["Ctrl K", "Search parts, terms and modules"],
  ["R", "Reset the view"],
  ["← ↑ → ↓", "Orbit, with the model focused"],
  ["+ / −", "Zoom, with the model focused"],
  ["Esc", "Deselect, or close this sheet"],
];

/**
 * Every way of getting around, on one sheet. Opened from the ? button or the
 * ? key, closed by either, by Escape, or by clicking outside it.
 */
export function HelpSheet({ onClose }: { onClose: () => void }) {
  const sheet = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    sheet.current?.focus();
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (sheet.current && !sheet.current.contains(target) && !target.closest(".action-help")) onClose();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  return (
    <div
      className="help surface"
      role="dialog"
      aria-modal="false"
      aria-label="Controls and shortcuts"
      tabIndex={-1}
      ref={sheet}
    >
      <header>
        <h2>Getting around</h2>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>
      <div className="help-cols">
        <section>
          <span className="eyebrow">Mouse and touch</span>
          <dl>
            {MOUSE.map(([key, text]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <span className="eyebrow">Keyboard</span>
          <dl>
            {KEYS.map(([key, text]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <span className="eyebrow">Jump to a view</span>
          <dl>
            {LAB_VIEWS.map((view) => (
              <div key={view.id}>
                <dt>
                  <kbd>{view.key}</kbd>
                </dt>
                <dd>{view.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
