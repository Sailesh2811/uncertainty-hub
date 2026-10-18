/**
 * The 3D hardware labs: one interactive model per qubit platform.
 *
 * Each lab is its own page entry (frontend/labs/<key>/index.html, source in
 * src/labs/<key>), not a route in the SPA, because each was written as a
 * full-viewport app that styles html, body and :root. In production the page
 * is not on the static host: the API serves it at /api/labs/<key>/ to a
 * browser holding that lab's pass (lib/labSession.js), so links go to
 * LabHandoff at /labs/<key>. `path` is the public URL (search copy, sitemap,
 * and the source page under `vite` dev); it lands on LabHandoff too.
 *
 * Plain data with no JSX, because lib/seo.js (which the sitemap script runs
 * in bare Node) reads the titles and descriptions from here.
 */
export const HARDWARE_LABS = [
  {
    key: 'superconducting',
    path: '/labs/superconducting/',
    name: 'Superconducting',
    tag: 'Cryostat',
    scale: 'From a 2 m refrigerator to a 1 nm tunnel barrier',
    summary:
      'Walk into a dilution refrigerator, strip it down plate by plate, and descend to the transmon and the Josephson junction that make the qubit.',
    detail:
      'Follow one control pulse from the room-temperature racks to the chip and back as a readout signal. Follow the helium-3 round its closed loop to the phase boundary at 10 mK. Then run the refrigerator yourself: turn up the still heater or the heat load, and watch the base temperature respond until the two phases merge.',
    does: ['Guided tour, 12 steps', 'Follow the signal', 'Run the dilution fridge'],
    seoTitle: '3D Superconducting Quantum Computer: Cryostat to Qubit',
    seoDescription:
      'Explore a superconducting quantum computer in 3D. Strip down the dilution refrigerator, follow a control pulse to the chip, and descend to a single Josephson junction.',
  },
  {
    key: 'trapped-ion',
    path: '/labs/trapped-ion/',
    name: 'Trapped ion',
    tag: 'Paul trap',
    scale: 'From the lab bench to one ion',
    summary:
      'Fly from the optical table through the vacuum chamber and the electrodes of a Paul trap to a chain of ions, and then to one ion and its energy levels.',
    detail:
      'Every laser beam is coloured by its wavelength and drawn where it would land. Open the simulations to find the trap stability region, cool a chain to its motional ground state, run a Mølmer-Sørensen gate, shuttle ions between zones and read out a qubit by its fluorescence.',
    does: ['Trap and cooling physics', 'Two-qubit gate, step by step', 'Fluorescence readout'],
    seoTitle: '3D Trapped-Ion Quantum Computer: Trap to Single Ion',
    seoDescription:
      'Explore a trapped-ion quantum computer in 3D, from the vacuum chamber to one ion, with live Paul trap, laser cooling, gate, shuttling and readout simulations.',
  },
  {
    key: 'neutral-atom',
    path: '/labs/neutral-atom/',
    name: 'Neutral atom',
    tag: 'Tweezer array',
    scale: 'From a 3 m installation to one atom',
    summary:
      'Fly into a glass vacuum cell, through the cold cloud of a magneto-optical trap, to an array of single atoms held in laser tweezers.',
    detail:
      'Load the tweezers and rearrange the atoms into a defect-free array, then follow one CZ gate from the circuit to the Rydberg laser pulse and back to a histogram. The simulations cover the trap, the Rydberg blockade, imaging readout and the error budget behind each gate.',
    does: ['Load and rearrange atoms', 'Rydberg blockade CZ gate', 'Imaging readout'],
    seoTitle: '3D Neutral Atom Quantum Computer: Tweezers to Atom',
    seoDescription:
      'Explore a neutral atom quantum computer in 3D. Load and rearrange atoms in optical tweezers, run a Rydberg blockade CZ gate and read the array out by imaging.',
  },
]

/** The lab a /labs/<key> path names, or null. */
export function labForKey(key) {
  return HARDWARE_LABS.find((lab) => lab.key === key) ?? null
}
