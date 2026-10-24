import { useEffect, useRef } from "react";
import { MACHINE_VIEWS } from "@lab-sc/data/views";

const MOUSE: [string, string][] = [
  ["Drag", "Orbit round the machine"],
  ["Right drag or Shift drag", "Pan"],
  ["Scroll or pinch", "Zoom"],
  ["Click a marker or part", "Select it and fly to it"],
  ["Click it again", "Deselect"],
];

const KEYS: [string, string][] = [
  ["T", "Start the guided tour"],
  ["Space", "Play or pause a running tour"],
  ["Shift ← / →", "Previous or next tour step"],
  ["S", "Show or hide the shields"],
  ["Ctrl K", "Search parts, terms, modules and simulations"],
  ["R", "Reset the view"],
  ["← ↑ → ↓", "Orbit, with the model focused"],
  ["+ / −", "Zoom, with the model focused"],
  ["Esc", "One step back: close this sheet, deselect, then climb a level"],
];

/**
 * Every way of getting around, on one sheet. Opened from the ? button or the
 * ? key, closed by either, by Escape, or by clicking outside it.
 */
export function HelpSheet({ onClose }: { onClose: () => void }) {
  const sheet = useRef<HTMLDivElement | null>(null);
  // The parent passes a new closure each render; reading it through a ref
  // keeps the effect below to one run, so a re-render behind the open sheet
  // cannot pull focus back into it.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const node = sheet.current;
    node?.focus();
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (node && !node.contains(target) && !target.closest(".action-help")) close.current();
    };
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      // Focus goes back where it came from (the ? button, usually), unless
      // the reader has already moved it somewhere else.
      const now = document.activeElement;
      const lost = !now || now === document.body || (node?.contains(now) ?? false);
      if (lost && opener && opener.isConnected) opener.focus();
    };
  }, []);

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
            {MACHINE_VIEWS.map((view) => (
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
