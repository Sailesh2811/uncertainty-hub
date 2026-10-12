import type { CirculationSpec } from "@lab-sc/engine/CirculationRunner";
import type { ParticleFieldSpec } from "@lab-sc/engine/ParticleField";
import type { StageId } from "../schema";
import { MIXING_STAGE } from "@lab-sc/geometry/specs/dilution.spec";

/**
 * The animated behaviour of each refrigerator stage, as data.
 *
 * Kept beside the sequences rather than in the builders, for the same reason
 * the signal routes are: what a part LOOKS like and what is happening TO it are
 * different concerns, and the route through the machine has to be readable
 * without opening a geometry file.
 */

/** The helium palette, shared with the materials so the two cannot drift. */
const CONCENTRATED = "#7a68c4";
const DILUTE = "#3d8ca8";
const VAPOUR = "#b49ad8";

export const CIRCULATION: Record<string, CirculationSpec> = {
  /**
   * One turn of the loop, in the cold-circuit stage.
   *
   * Four legs, four colours, because the ³He is in a different state on each:
   * liquid coming down, dissolved in superfluid ⁴He going up, vapour leaving
   * the still, and gas on its way back round. Drawn as a closed circuit with no
   * beginning, which is the honest shape — there is no source of helium and no
   * sink, only a fixed charge going round.
   */
  coldCircuit: {
    id: "cold-circuit-flow",
    carriers: 54,
    radius: 0.05,
    legs: [
      {
        id: "condensing",
        label: "Condensing: gas down, cooled at every stage, liquid by 4 K",
        colour: CONCENTRATED,
        waypoints: [
          { kind: "part", partId: "concentrated-line", offset: [0, 2.4, 0] },
          { kind: "part", partId: "condenser-4k" },
          { kind: "part", partId: "flow-impedance" },
          { kind: "part", partId: "still-heat-exchanger" },
        ],
      },
      {
        id: "precool",
        label: "Precooled against the outgoing stream",
        colour: CONCENTRATED,
        waypoints: [
          { kind: "part", partId: "still-heat-exchanger" },
          { kind: "part", partId: "counterflow-exchangers", offset: [-0.5, 0, 0] },
          { kind: "part", partId: "mixing-chamber-vessel", offset: [-0.3, 0.3, 0] },
        ],
      },
      {
        id: "crossing",
        label: "Across the phase boundary: this is where the cooling happens",
        colour: DILUTE,
        waypoints: [
          { kind: "part", partId: "mixing-chamber-vessel", offset: [-0.3, 0.3, 0] },
          { kind: "part", partId: "mixing-chamber-vessel", offset: [0, -0.2, 0] },
          { kind: "part", partId: "dilute-return-line", offset: [0, -2.0, 0] },
        ],
      },
      {
        id: "return",
        label: "Up the dilute line on osmotic pressure, to the still",
        colour: DILUTE,
        waypoints: [
          { kind: "part", partId: "dilute-return-line", offset: [0, -2.0, 0] },
          { kind: "part", partId: "counterflow-exchangers", offset: [0.5, 0, 0] },
          { kind: "part", partId: "still-vessel", offset: [0.2, -0.2, 0] },
        ],
      },
      {
        id: "evaporation",
        label: "Evaporates preferentially and is pumped away",
        colour: VAPOUR,
        waypoints: [
          { kind: "part", partId: "still-vessel", offset: [0.2, -0.2, 0] },
          { kind: "part", partId: "still-vessel", offset: [0.2, 0.3, 0] },
          { kind: "part", partId: "still-pump-line", offset: [0, 1.0, 0] },
        ],
      },
      {
        id: "back",
        label: "Compressed at room temperature and sent back down",
        colour: VAPOUR,
        waypoints: [
          { kind: "part", partId: "still-pump-line", offset: [0, 1.0, 0] },
          { kind: "point", position: [1.2, 5.2, 0] },
          { kind: "point", position: [0, 5.4, 0] },
          { kind: "part", partId: "concentrated-line", offset: [0, 2.4, 0] },
        ],
      },
    ],
  },
};

/**
 * The populations inside each vessel.
 *
 * The counts and sizes come from the geometry spec, so the picture and the
 * dimensions cannot disagree, and the ratio between them is the honest 6.6 %.
 */
export const PHASE_FIELDS: Partial<Record<StageId, ParticleFieldSpec>> = {
  "mixing-chamber": {
    radius: MIXING_STAGE.vessel.radius * 0.9,
    floor: -MIXING_STAGE.vessel.height / 2,
    roof: MIXING_STAGE.vessel.height / 2,
    upper: {
      colour: CONCENTRATED,
      count: MIXING_STAGE.concentrated.count,
      size: MIXING_STAGE.concentrated.size,
    },
    lower: { colour: DILUTE, count: MIXING_STAGE.dilute.count, size: MIXING_STAGE.dilute.size },
    crossingRate: 6,
  },
  /**
   * The still deliberately has no field.
   *
   * Its picture is a ratio, not a motion: a liquid that is 99 % ⁴He under a
   * vapour that is 90 % ³He. Stating that needs four populations — the
   * majority and the minority on each side of the surface — and the minority
   * on each side is the whole point. A two-population field would have to drop
   * them, so the still's species are authored statically in its builder
   * instead, at their real proportions.
   */
};

/** Where the interface sits when the model is not driving it. */
export const FIELD_DEFAULTS: Partial<Record<StageId, number>> = {
  "mixing-chamber": 0.55,
};
