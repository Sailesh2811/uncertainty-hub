import { useEffect, useMemo, useRef, useState } from "react";
import { exploration, useExploration } from "@lab-sc/systems/ExplorationStore";
import { search, type SearchEntry } from "@lab-sc/systems/search";
import { SIM_TABS } from "@lab-sc/data/simulations";
import { openSim } from "@lab-sc/components/education/SimDock";
import type { MachineController } from "@lab-sc/systems/MachineController";

const KIND_LABEL: Record<SearchEntry["kind"], string> = {
  component: "Part",
  glossary: "Term",
  module: "Module",
  simulation: "Simulation",
  stage: "Stage",
};

/**
 * The search palette. Opens with Ctrl or Cmd plus K, or with "/" outside a text
 * field. It finds components, glossary terms, learning modules, simulations and
 * stages, and takes you to them: a part is flown to in the model, a term opens
 * in the glossary, a simulation opens in the dock.
 */
export function SearchPalette({ controller }: { controller: MachineController | null }) {
  const open = useExploration((s) => s.searchOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        exploration.set({ searchOpen: !exploration.get().searchOpen });
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        exploration.set({ searchOpen: true });
      } else if (e.key === "Escape" && exploration.get().searchOpen) {
        exploration.set({ searchOpen: false });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return open ? <PaletteDialog controller={controller} /> : null;
}

/** Mounted fresh each time the palette opens, so its query always starts empty. */
function PaletteDialog({ controller }: { controller: MachineController | null }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => search(query), [query]);

  useEffect(() => {
    // Focus moves into the palette, and back to whatever opened it when it
    // closes, unless the choice itself moved focus somewhere new.
    const opener = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => input.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      const now = document.activeElement;
      if ((!now || now === document.body) && opener && opener.isConnected) opener.focus();
    };
  }, []);

  const choose = (e: SearchEntry) => {
    exploration.set({ searchOpen: false });
    if (e.kind === "component") void controller?.revealComponent(e.id);
    else if (e.kind === "glossary") exploration.set({ glossary: e.id, compareOpen: false });
    else if (e.kind === "module") exploration.set({ mode: "learn", moduleOpen: e.id, glossary: null, compareOpen: false });
    else if (e.kind === "simulation") {
      const tab = SIM_TABS.find((t) => t.id === e.id);
      const here = exploration.get().stage;
      if (tab && !tab.stages.includes(here)) {
        void controller?.descendToStage(tab.stages[tab.stages.length - 1]!).then(() => openSim(e.id));
      } else openSim(e.id);
    } else if (e.kind === "stage") void controller?.descendToStage(e.id as never);
  };

  return (
    <div className="palette-wrap" onMouseDown={(e) => e.target === e.currentTarget && exploration.set({ searchOpen: false })}>
      <div className="palette surface" role="dialog" aria-modal="true" aria-label="Search">
        {/* A combobox: focus stays in the field, the arrows move the active
            option, and the field tells a screen reader which one it is. */}
        <input
          ref={input}
          className="search-input"
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="palette-results"
          aria-autocomplete="list"
          aria-activedescendant={results[active] ? `palette-option-${active}` : undefined}
          placeholder="Search parts, terms, modules, simulations"
          aria-label="Search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) choose(results[active]!);
            else if (e.key === "Tab") e.preventDefault(); // the field is the dialog's one stop
          }}
        />
        <ul role="listbox" id="palette-results" aria-label="Results">
          {results.map((r, i) => (
            <li
              key={`${r.kind}-${r.id}`}
              id={`palette-option-${i}`}
              className="palette-option"
              role="option"
              aria-selected={i === active}
              data-active={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(r)}
            >
              <span className="kind">{KIND_LABEL[r.kind]}</span>
              <b>{r.title}</b>
              <small>{r.detail}</small>
            </li>
          ))}
        </ul>
        <p className="none" role="status">
          {query && results.length === 0 ? `Nothing matches "${query}".` : ""}
        </p>
        <p className="hint">Enter to go, arrows to move, Escape to close.</p>
      </div>
    </div>
  );
}
