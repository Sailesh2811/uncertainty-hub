import { useEffect, useRef, useState } from "react";
import { useExploration } from "@lab-sc/systems/ExplorationStore";
import type { MachineController } from "@lab-sc/systems/MachineController";
import { MACHINE_VIEWS } from "@lab-sc/data/views";

/**
 * View controls. Deliberately few: the model is the interface, and a wall of
 * buttons competes with it. Everything here changes what you can see, not
 * what the app is doing.
 */
export function Toolbar({
  controller,
  stackOpen,
  onToggleStack,
  railOpen,
  onToggleRail,
}: {
  controller: MachineController | null;
  stackOpen: boolean;
  onToggleStack: () => void;
  railOpen: boolean;
  onToggleRail: () => void;
}) {
  const explode = useExploration((s) => s.explode);
  const autoRotate = useExploration((s) => s.autoRotate);
  const shields = useExploration((s) => s.shields);
  const stage = useExploration((s) => s.stage);

  if (!controller) return null;
  const onMachine = stage === "machine";

  return (
    <div className="toolbar surface" role="group" aria-label="View controls">
      {/* Only rendered on narrow viewports, where the component list shares
          the bottom sheet with the explanation panel. */}
      <button
        type="button"
        className="tool mobile-only"
        aria-pressed={railOpen}
        onClick={onToggleRail}
      >
        Parts
      </button>

      <ViewMenu controller={controller} />

      <button
        type="button"
        className="tool"
        aria-pressed={autoRotate}
        title="Slowly orbit the model when nothing is selected"
        onClick={() => controller.setAutoRotate(!autoRotate)}
      >
        Orbit
      </button>

      <span className="tool-divider" aria-hidden="true" />

      <div className="explode-control">
        <label className="eyebrow" htmlFor="explode-range">
          Strip down
        </label>
        <input
          id="explode-range"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={explode}
          aria-valuetext={`${Math.round(explode * 100)} percent separated`}
          onChange={(event) => controller.setExplode(Number(event.target.value))}
        />
        <span className="num explode-readout">{Math.round(explode * 100)}%</span>
      </div>

      {onMachine ? (
        <button
          type="button"
          className="tool"
          aria-pressed={shields}
          title="Show the vacuum can and radiation shields, as the machine looks when it is running"
          onClick={() => controller.setShields(!shields)}
        >
          Shields
        </button>
      ) : null}

      <span className="tool-divider" aria-hidden="true" />

      <button type="button" className="tool" aria-pressed={stackOpen} onClick={onToggleStack}>
        Stack
      </button>

      <button type="button" className="tool" title="Back to the starting view (R)" onClick={() => controller.resetView()}>
        Reset
      </button>
    </div>
  );
}

/**
 * Named viewpoints, as a menu that opens upward from the toolbar. The digit
 * beside each is its keyboard shortcut.
 */
function ViewMenu({ controller }: { controller: MachineController }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const transitioning = useExploration((s) => s.transitioning);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="view-menu" ref={root}>
      <button
        type="button"
        className="tool"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        Views <span aria-hidden="true">▴</span>
      </button>
      {open ? (
        <div className="view-list surface" role="menu" aria-label="Camera views">
          {MACHINE_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              role="menuitem"
              disabled={transitioning}
              onClick={() => {
                setOpen(false);
                void controller.goToView(view.id);
              }}
            >
              <kbd>{view.key}</kbd>
              <span>
                <b>{view.label}</b>
                <small>{view.hint}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
