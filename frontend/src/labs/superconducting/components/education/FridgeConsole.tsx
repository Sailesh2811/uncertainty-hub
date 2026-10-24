import { fridge, useFridge } from "@lab-sc/systems/FridgeStore";
import { NOMINAL, TRICRITICAL } from "@lab-sc/physics/cryoModel";
import { Quantities } from "@lab-sc/components/ui/Quantities";
import { PhaseDiagram } from "./PhaseDiagram";
import type { Quantity } from "@lab-sc/data/schema";

/**
 * Run the refrigerator.
 *
 * The rest of this app explains a machine. This is the one place that lets you
 * operate one, and it exists because the fact that governs the entire design —
 * that cooling power goes as T² — is nearly impossible to feel from a sentence
 * and immediate from a slider. Double the load and watch base temperature
 * shoot up rather than drift; turn the still heater past its optimum and watch
 * the machine get *worse* at being cold.
 *
 * Two controls, and they are the two an operator actually has. Everything else
 * on the panel is derived, because everything else in a real machine is derived
 * too: you do not set the mixing chamber temperature, you set the conditions and
 * the mixture settles wherever the physics puts it.
 *
 * Every number here carries the `illustrative` class, and it means it. The
 * phase-diagram anchors are measured properties of helium; the model joining
 * them is a teaching one with plausible constants, not a simulation of any
 * particular machine.
 */

/**
 * Both controls are LOGARITHMIC, and they have to be.
 *
 * A working machine sits at a few hundred nanowatts of load; breaking the
 * phase separation takes about twenty milliwatts. That is five orders of
 * magnitude, and on a linear slider the entire region where the refrigerator
 * actually works would be the first pixel — you could not return to base
 * temperature once you had left it. The slider position is a fraction of the
 * decades, and the readout beside it states the real value.
 */
const HEATER = { min: 0.0001, max: 0.02 };
const LOAD = { min: 1e-8, max: 0.02 };
/** Slider positions are integers over this range, so the thumb never snaps. */
const TICKS = 1000;

function toTick(value: number, range: { min: number; max: number }): number {
  const clamped = Math.min(Math.max(value, range.min), range.max);
  return Math.round((Math.log(clamped / range.min) / Math.log(range.max / range.min)) * TICKS);
}

function fromTick(tick: number, range: { min: number; max: number }): number {
  return range.min * (range.max / range.min) ** (tick / TICKS);
}

/**
 * `embedded` drops the floating card: the simulation dock draws the same
 * console as its Refrigerator tab, inside its own surface.
 */
export function FridgeConsole({ embedded = false }: { embedded?: boolean }) {
  const stillHeaterW = useFridge((s) => s.stillHeaterW);
  const heatLoadW = useFridge((s) => s.heatLoadW);
  const state = useFridge((s) => s.derived);

  const readouts: Quantity[] = [
    {
      label: "Mixing chamber",
      value: formatTemperature(state.mixingChamberK),
      class: "illustrative",
      note: state.separated
        ? "Where the mixture settles under these settings."
        : `Above the ${TRICRITICAL.temperatureK * 1000} mK separation temperature: the phases have merged.`,
    },
    {
      label: "³He circulation",
      value: (state.circulationMolPerS * 1e6).toFixed(0),
      unit: "µmol/s",
      class: "illustrative",
      note: "Set by how fast the still heater boils ³He off.",
    },
    {
      label: "Cooling power at 100 mK",
      value: (state.coolingPowerAt100mKW * 1e6).toFixed(0),
      unit: "µW",
      class: "illustrative",
      note: "Quoted at the reference temperature these machines are specified at, not at the operating point. There it equals the load by definition.",
    },
    {
      label: "Still",
      value: `${state.stillK.toFixed(2)}`,
      unit: "K",
      class: "illustrative",
    },
  ];

  return (
    <section className={embedded ? "console console-embedded" : "console surface"} aria-label="Refrigerator controls">
      <header className="console-head">
        <span className="eyebrow">Run the refrigerator</span>
        {/* The state of the mixture reads as a status light on the header rather
            than as a paragraph in the body: it is one bit of information, and
            it is the one worth seeing without looking for it. */}
        <p className="console-state" data-separated={state.separated}>
          {state.separated
            ? "Two phases: ³He is crossing the boundary and the machine is cooling."
            : `One fluid: above ${TRICRITICAL.temperatureK * 1000} mK the mixture no longer separates, so there is nothing to cross and no cooling.`}
        </p>
        <button
          type="button"
          className="console-reset"
          onClick={() => fridge.set(NOMINAL)}
          disabled={stillHeaterW === NOMINAL.stillHeaterW && heatLoadW === NOMINAL.heatLoadW}
        >
          Nominal
        </button>
      </header>

      <div className="console-body">
        <div className="console-controls">
          <div className="console-knobs">
          <Slider
            id="still-heater"
            label="Still heater"
            tick={toTick(stillHeaterW, HEATER)}
            readout={formatPower(stillHeaterW)}
            hint="More heat boils off more ³He. Past the optimum the exchangers fall behind and base temperature gets worse."
            onChange={(tick) => fridge.set({ stillHeaterW: fromTick(tick, HEATER) })}
          />
          <Slider
            id="heat-load"
            label="Heat load"
            tick={toTick(heatLoadW, LOAD)}
            readout={formatPower(heatLoadW)}
            hint="Everything the processor and its wiring dissipate. Cooling power goes as T², so this gets expensive fast."
            onChange={(tick) => fridge.set({ heatLoadW: fromTick(tick, LOAD) })}
          />
          </div>

          <div className="console-readouts">
            <Quantities items={readouts} />
          </div>

        </div>

        <PhaseDiagram
          temperatureK={state.mixingChamberK}
          separated={state.separated}
          compact
        />
      </div>

      <p
        className="conceptual-note"
        title="The phase diagram's anchors (separation below 867 mK, 6.6 % solubility at absolute zero) are measured properties of helium, and the T² cooling law is standard. What is simplified is the model joining them: how heater power becomes a circulation rate, what the parasitic load is, and how far the heat exchangers fall short."
      >
        <strong>Illustrative.</strong> The phase diagram and the T² cooling law are real; the model
        joining them is a teaching simplification, not any particular machine.
      </p>
    </section>
  );
}

function Slider({
  id,
  label,
  tick,
  readout,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  /** Position on the log scale, 0…TICKS — not the physical value. */
  tick: number;
  readout: string;
  hint: string;
  onChange: (tick: number) => void;
}) {
  return (
    <div className="console-slider">
      <label htmlFor={id}>
        {label}
        <span className="num">{readout}</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={TICKS}
        step={1}
        value={tick}
        title={hint}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <small>{hint}</small>
    </div>
  );
}

function formatTemperature(tK: number): string {
  if (tK < 1) return `${Math.round(tK * 1000)} mK`;
  return `${tK.toFixed(2)} K`;
}

function formatPower(watts: number): string {
  if (watts < 1e-6) return `${(watts * 1e9).toFixed(watts < 1e-7 ? 1 : 0)} nW`;
  if (watts < 1e-3) return `${(watts * 1e6).toFixed(1)} µW`;
  return `${(watts * 1e3).toFixed(2)} mW`;
}
