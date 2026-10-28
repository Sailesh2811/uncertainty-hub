/**
 * Where each hardware lesson points into the 3D labs.
 *
 * A link is `/labs/<lab>#/<route>`: LabHandoff carries the fragment through
 * the lab's pass, and the lab's own deep-link reader (systems/deeplink.ts in
 * each lab) goes to the stage, part, view, sequence or simulation it names.
 * lessonLabLinks.test.js holds every stage,
 * part, view, sequence and simulation id here to the lab's own data, because
 * a stale id fails silently in the browser: the lab just opens at home.
 *
 * Plain data with no JSX, like hardwareLabs.js.
 */
export const LESSON_LAB_LINKS = {
  qubit_modalities: [
    { lab: 'superconducting', route: 'machine?view=overview', label: 'A superconducting quantum computer, room to junction' },
    { lab: 'trapped-ion', route: 'lab?view=overview', label: 'A trapped-ion machine, optical table to one ion' },
    { lab: 'neutral-atom', route: 'lab?view=overview', label: 'A neutral atom machine, tweezers to one atom' },
  ],
  superconducting_chip: [
    { lab: 'superconducting', route: 'chip/chip-qubits', label: 'The qubit array on the chip' },
    { lab: 'superconducting', route: 'transmon/josephson-junction', label: 'One transmon and its junction' },
    { lab: 'superconducting', route: 'chip?sim=collisions', label: 'Frequency collisions against fabrication spread' },
    { lab: 'superconducting', route: 'transmon?sim=readout', label: 'Dispersive readout and the Purcell filter' },
  ],
  trapped_ions_and_atoms: [
    { lab: 'trapped-ion', route: 'trap', label: 'The Paul trap and its electrodes' },
    { lab: 'trapped-ion', route: 'chain', label: 'A chain of ions and its motional modes' },
    { lab: 'neutral-atom', route: 'lab?view=cell', label: 'The glass cell, coils and MOT beams' },
    { lab: 'neutral-atom', route: 'array', label: 'An array of atoms in optical tweezers' },
  ],
  cryogenics_and_control: [
    { lab: 'superconducting', route: 'cryostat/mixing-chamber-vessel', label: 'Inside the dilution unit' },
    { lab: 'superconducting', route: 'machine?mode=signal', label: 'Follow a pulse to the chip and back' },
    { lab: 'superconducting', route: 'machine?sim=heat', label: 'How many qubits the wiring allows' },
    { lab: 'superconducting', route: 'machine?sim=photons', label: 'Attenuators and thermal photons' },
  ],
  running_on_hardware: [
    { lab: 'superconducting', route: 'machine?mode=signal', label: 'Follow a job’s pulses to the chip and back' },
    { lab: 'superconducting', route: 'transmon?sim=readout', label: 'Dispersive readout and its error' },
    { lab: 'superconducting', route: 'transmon?sim=coherence', label: 'Where a qubit’s T1 goes' },
  ],
  pulse_level_control: [
    { lab: 'superconducting', route: 'transmon?sim=pulse', label: 'A pulse as a rotation, with and without DRAG' },
    { lab: 'superconducting', route: 'transmon?sim=transmon', label: 'The transmon’s levels and anharmonicity' },
  ],
}

/** The SPA path for one link. */
export const labLinkPath = (link) => `/labs/${link.lab}#/${link.route}`

/** Splits a route into its stage, part and query, the way the labs parse it. */
export function parseLabRoute(route) {
  const [path = '', query = ''] = route.split('?')
  const [stage, part] = path.split('/').filter(Boolean)
  return { stage, part, params: new URLSearchParams(query) }
}
