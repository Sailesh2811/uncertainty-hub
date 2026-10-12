import { exploration, useExploration, type ExplorationMode } from "@lab-na/systems/ExplorationStore";
import { SEQUENCES } from "@lab-na/data/sequences";

/**
 * Modes are different ways into the same machine. The guided ones come from
 * the sequence data, so adding a sequence adds a mode without touching this
 * file.
 */
const HINTS: Record<string, string> = {
  tour: "From an atom in a dispenser to a measured qubit",
  gate: "Follow one gate from the circuit to the Rydberg atoms",
  loading: "Load, rearrange and prepare an array",
  deeper: "Descend through the scale ladder",
};

export function ModeBar({ onChange }: { onChange: (mode: ExplorationMode) => void }) {
  const mode = useExploration((s) => s.mode);
  const modes: { id: ExplorationMode; label: string; hint: string }[] = [
    { id: "explore", label: "Explore", hint: "Free exploration of the machine" },
    ...Object.values(SEQUENCES).map((sequence) => ({
      id: sequence.id as ExplorationMode,
      label: sequence.title.length > 22 ? (sequence.shortTitle ?? sequence.title) : sequence.title,
      hint: HINTS[sequence.id] ?? sequence.subtitle,
    })),
    { id: "learn", label: "Learn", hint: "Structured modules" },
  ];
  return (
    <nav className="modebar surface" aria-label="Exploration mode">
      {modes.map((entry) => (
        <button
          key={entry.id}
          type="button"
          aria-pressed={mode === entry.id}
          title={entry.hint}
          onClick={() => {
            exploration.set({ mode: entry.id });
            onChange(entry.id);
          }}
        >
          {entry.label}
        </button>
      ))}
    </nav>
  );
}
