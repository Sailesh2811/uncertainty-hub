import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { exploration, useExploration } from "@lab-sc/systems/ExplorationStore";
import { openSim } from "@lab-sc/components/education/SimDock";
import type { MachineController } from "@lab-sc/systems/MachineController";
import { MACHINE_VIEWS } from "@lab-sc/data/views";

/**
 * View controls. Deliberately few on the bar itself: the model is the
 * interface, and a wall of buttons competes with it. The bar holds what
 * changes what you can see; the simulations, comparison, glossary, search and
 * system stack sit one click away under Tools.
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
  const simOpen = useExploration((s) => s.simTab !== null);
  const compareOpen = useExploration((s) => s.compareOpen);
  const glossaryOpen = useExploration((s) => s.glossary !== null);
  const shields = useExploration((s) => s.shields);
  const stage = useExploration((s) => s.stage);

  if (!controller) return null;

  return (
    <div className="toolbar surface" role="group" aria-label="View controls">
      {/* Only rendered on narrow viewports, where the component list shares
          the bottom sheet with the explanation panel. */}
      <button type="button" className="tool mobile-only" aria-pressed={railOpen} onClick={onToggleRail}>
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

      {stage === "machine" ? (
        <button
          type="button"
          className="tool"
          aria-pressed={shields}
          title="Show the vacuum can and radiation shields, as the machine looks when it is running (S)"
          onClick={() => controller.setShields(!shields)}
        >
          Shields
        </button>
      ) : null}

      <span className="tool-divider" aria-hidden="true" />

      <Menu label="Tools" active={simOpen || compareOpen || glossaryOpen || stackOpen}>
        {(close) => (
          <>
            <MenuItem
              title="Simulate"
              hint="Live physics for this stage"
              pressed={simOpen}
              onClick={() => {
                close();
                if (simOpen) exploration.set({ simTab: null });
                else openSim();
              }}
            />
            <MenuItem
              title="Compare"
              hint="Superconducting qubits against ions and atoms"
              pressed={compareOpen}
              onClick={() => {
                close();
                exploration.set({ compareOpen: !compareOpen, glossary: null });
              }}
            />
            <MenuItem
              title="Glossary"
              hint="Every term, with where it lives in the machine"
              pressed={glossaryOpen}
              onClick={() => {
                close();
                exploration.set({ glossary: glossaryOpen ? null : "", compareOpen: false });
              }}
            />
            <MenuItem
              title="Search"
              hint="Parts, terms and modules"
              shortcut="Ctrl K"
              onClick={() => {
                close();
                exploration.set({ searchOpen: true });
              }}
            />
            <MenuItem
              title="System stack"
              hint="From the circuit down to the junction, layer by layer"
              pressed={stackOpen}
              onClick={() => {
                close();
                onToggleStack();
              }}
            />
          </>
        )}
      </Menu>

      <button type="button" className="tool" title="Back to the starting view (R)" onClick={() => controller.resetView()}>
        Reset
      </button>
    </div>
  );
}

/** A popover that opens upward from the toolbar and closes on outside click or Escape. */
function Menu({
  label,
  active = false,
  children,
}: {
  label: string;
  active?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    // A menu takes focus on its first item, so the arrows work at once.
    list.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const onDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  /** Closes the menu and hands focus back to its button. */
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  // Arrows and Home/End move through the items, Escape closes and returns
  // focus to the button, Tab closes and moves on (ARIA menu pattern).
  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    let next = -1;
    if (event.key === "ArrowDown") next = (at + 1) % items.length;
    else if (event.key === "ArrowUp") next = (at - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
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

  // The button says whether the menu is open (aria-expanded); whether one of
  // its panels is showing is drawn, not announced, since that panel is.
  return (
    <div className="view-menu" ref={root}>
      <button
        type="button"
        className="tool"
        ref={trigger}
        aria-expanded={open}
        aria-haspopup="menu"
        data-active={active}
        onClick={() => setOpen((value) => !value)}
      >
        {label} <span aria-hidden="true">▴</span>
      </button>
      {open ? (
        <div className="view-list surface" role="menu" aria-label={label} ref={list} onKeyDown={onMenuKey}>
          {children(close)}
        </div>
      ) : null}
    </div>
  );
}

function MenuItem({
  title,
  hint,
  shortcut,
  pressed,
  disabled,
  onClick,
}: {
  title: string;
  hint: string;
  shortcut?: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={pressed === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={pressed}
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      {shortcut ? <kbd>{shortcut}</kbd> : <span className="menu-dot" data-on={Boolean(pressed)} aria-hidden="true" />}
      <span>
        <b>{title}</b>
        <small>{hint}</small>
      </span>
    </button>
  );
}

/**
 * Named viewpoints, as a menu that opens upward from the toolbar. The digit
 * beside each is its keyboard shortcut.
 */
function ViewMenu({ controller }: { controller: MachineController }) {
  const transitioning = useExploration((s) => s.transitioning);
  return (
    <Menu label="Views">
      {(close) =>
        MACHINE_VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={transitioning || undefined}
            onClick={() => {
              if (transitioning) return;
              close();
              void controller.goToView(view.id);
            }}
          >
            <kbd>{view.key}</kbd>
            <span>
              <b>{view.label}</b>
              <small>{view.hint}</small>
            </span>
          </button>
        ))
      }
    </Menu>
  );
}
