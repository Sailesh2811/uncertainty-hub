import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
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
  const trigger = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const transitioning = useExploration((s) => s.transitioning);

  useEffect(() => {
    if (!open) return;
    // A menu takes focus on its first item, so the arrows work at once.
    list.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Arrows and Home/End move through the views, Escape closes and hands
  // focus back to the button, Tab closes and moves on (ARIA menu pattern).
  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (event.key === "ArrowDown") next = (at + 1) % items.length;
    else if (event.key === "ArrowUp") next = (at - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
      return;
    } else if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (next >= 0) {
      event.preventDefault();
      items[next]?.focus();
    }
  };

  return (
    <div className="view-menu" ref={root}>
      <button
        type="button"
        className="tool"
        ref={trigger}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        Views <span aria-hidden="true">▴</span>
      </button>
      {open ? (
        <div className="view-list surface" role="menu" aria-label="Camera views" ref={list} onKeyDown={onMenuKey}>
          {MACHINE_VIEWS.map((view) => (
            <button
              key={view.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              aria-disabled={transitioning || undefined}
              onClick={() => {
                if (transitioning) return;
                setOpen(false);
                trigger.current?.focus();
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
