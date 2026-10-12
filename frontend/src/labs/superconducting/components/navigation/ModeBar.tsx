import { exploration, useExploration, type ExplorationMode } from "@lab-sc/systems/ExplorationStore";

const MODES: { id: ExplorationMode; label: string; hint: string }[] = [
  { id: "explore", label: "Explore", hint: "Free exploration of the machine" },
  { id: "tour", label: "Guided tour", hint: "From room temperature to the qubit" },
  { id: "signal", label: "Follow the signal", hint: "Trace one operation through the hardware" },
  { id: "helium", label: "Follow the ³He", hint: "One closed loop, 300 K to 10 mK and back" },
  { id: "deeper", label: "Go deeper", hint: "Descend through the scale ladder" },
  { id: "learn", label: "Learn", hint: "Structured modules" },
];

export function ModeBar({ onChange }: { onChange: (mode: ExplorationMode) => void }) {
  const mode = useExploration((s) => s.mode);
  return (
    <nav className="modebar surface" aria-label="Exploration mode">
      {MODES.map((entry) => (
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
