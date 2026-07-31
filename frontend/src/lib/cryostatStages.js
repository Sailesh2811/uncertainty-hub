/**
 * Cooling stages of a dilution refrigerator, at their real temperatures.
 *
 * Kept out of the Cryostat3D component file so the 3D scene and the page copy
 * can both read from one source without breaking fast refresh.
 */

export const STAGES = [
  {
    id: 'room',
    temp: '300 K',
    kelvin: 300,
    name: 'Room-temperature flange',
    detail:
      'The top plate is just the lab. Control electronics, waveform generators, and readout digitisers all sit outside at room temperature and reach in through coaxial cables.',
    y: 2.60, r: 2.0, cold: 0,
  },
  {
    id: 'pt1',
    temp: '50 K',
    kelvin: 50,
    name: 'Pulse-tube first stage',
    detail:
      'A mechanical pulse-tube cooler handles the first step. Its job is bulk heat removal: catching the heat radiating in from the room so the colder stages never feel it.',
    y: 1.70, r: 1.80, cold: 0.12,
  },
  {
    id: 'pt2',
    temp: '4 K',
    kelvin: 4,
    name: 'Liquid-helium stage',
    detail:
      'At 4 kelvin the coaxial cables turn superconducting and the low-noise amplifiers that read the qubits switch on. This is as cold as a pulse tube alone can get.',
    y: 0.75, r: 1.60, cold: 0.3,
  },
  {
    id: 'still',
    temp: '800 mK',
    kelvin: 0.8,
    name: 'Still plate',
    detail:
      'Below 4 K a helium-3 / helium-4 mixture takes over. The still boils helium-3 out of that mixture, and the evaporation is what pulls the temperature down further.',
    y: -0.25, r: 1.34, cold: 0.55,
  },
  {
    id: 'cold',
    temp: '100 mK',
    kelvin: 0.1,
    name: 'Cold plate',
    detail:
      'Heat exchangers pre-cool the returning helium-3 here. Every control line carries an attenuator at this stage, to strip room-temperature noise off the incoming pulses.',
    y: -1.20, r: 1.12, cold: 0.78,
  },
  {
    id: 'mxc',
    temp: '10 mK',
    kelvin: 0.01,
    name: 'Mixing chamber',
    detail:
      'The processor bolts on here, about a hundredth of a degree above absolute zero — colder than deep space. Only down here does the surrounding heat drop far enough below the qubit’s own energy gap for superposition to last long enough to compute with.',
    y: -2.20, r: 0.92, cold: 1,
  },
]

/**
 * Radii taper 2.00 → 0.92 in even steps of roughly 0.2, rather than the
 * sharper 2.00 → 0.66 they used to. Two reasons: a real mixing-chamber plate
 * is not a tiny disc — it carries the whole experiment — and the gentler taper
 * leaves the cable looms room to step inward one stage at a time instead of
 * raking in at an angle. Vertical gaps widen slightly going down (0.90 → 1.00)
 * because that is where the dilution unit and the processor need the space.
 */

