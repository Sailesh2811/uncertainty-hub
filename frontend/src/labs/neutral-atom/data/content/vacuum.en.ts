import type { ContentRecord } from "@lab-na/data/schema";

/**
 * Explanations for the cell and its vacuum hardware. Pressure and lifetime
 * numbers come from `config/defaults.ts` and `physics/vacuum.ts`.
 */
export const VACUUM_CONTENT: Record<string, ContentRecord> = {
  "cell-body": {
    tagline: "The fused silica box where the atoms live, at about 1e-11 mbar.",
    summary:
      "The cell body is a rectangular box of fused silica, a few centimeters across, cut open in this view. Atoms are collected in its center from rubidium vapor, held there in tweezers and measured. Its walls are thin on the objective side so that a lens can sit a few millimeters away, and it is joined by a short metal stem to the pumps and the dispenser.",
    why: "An atom can only be trapped for seconds if it is not hit by background gas, and it can only be imaged and addressed if the light reaches it without a metal chamber in the way. Glass gives both: it holds ultra-high vacuum and it is transparent.",
    whatBreaks:
      "A slow leak or an outgassing surface raises the pressure and shortens the lifetime of an atom in a tweezer, and the first symptom is atoms missing from the array between the first and the second image. A crack at a glass-to-metal seal is the end of the cell.",
    engineering:
      "The cell is made from fused silica or quartz, with glass-to-metal transitions at the stem. It is baked at 200 to 300 degrees C for days with the pumps running, which drives water off the walls, and then held by an ion pump and a getter. The pressure is read by an ion gauge. All windows are anti-reflection coated for the wavelengths that cross them.",
    physics:
      "At 1e-11 mbar and 300 K, the gas has about 2.4e5 molecules per cubic centimeter, mostly hydrogen. A collision transfers energy to an atom in a trap of depth U, and it is lost if the energy exceeds U. The cross section for a van der Waals collision depends on the trap depth as U to the minus 2/5, so the lifetime scales as 1 over pressure times U to the 2/5. In this model a 1 mK tweezer at 1e-11 mbar holds an atom for 50 seconds, and 1e-10 mbar holds it for 5.",
    mathematics:
      "n = P / (kB T) is the gas density for pressure P, Boltzmann constant kB and temperature T. Loss rate = (1/50 s) (P / 1e-11 mbar) (U / 1 mK)^(-2/5) sqrt(300 K / T_gas).",
    simplifiedModel:
      "The lifetime is one scaling law with an anchored prefactor, and does not model the gas composition or the shape of the trap.",
    quantities: [
      { label: "Pressure", value: "about 1e-11", unit: "mbar", class: "typical", note: "Baked cell, ion pump and getter" },
      { label: "Molecules per cm^3 at 1e-11 mbar", value: "2.4e5", class: "approximate", note: "Ideal gas at 300 K" },
      { label: "Atom lifetime in a 1 mK tweezer", value: "about 50", unit: "s", class: "approximate" },
    ],
  },

  "cell-windows": {
    tagline: "Thin anti-reflection-coated glass faces for the objective and every laser beam.",
    summary:
      "Every beam enters or leaves through a window of the cell, and the one facing the objective is thin, 1 to 2 mm, so that a lens of NA 0.6 can sit within a centimeter of the atoms. Each window carries an anti-reflection coating for 780, 850 and 480 nm, which cuts the reflection from about 4 percent per surface to below 0.5.",
    why: "A reflection from the objective window forms a weak second focus of the tweezer light that can trap atoms where they do not belong, and each percent of power lost on the way to the atoms is power the laser must replace.",
    whatBreaks:
      "A rubidium film on the inside of a window scatters light and raises the background of every image. A coating that is damaged by the bake lets through more reflection and creates ghost traps.",
    quantities: [
      { label: "Reflection per coated surface", value: "below 0.5", unit: "percent", class: "typical" },
      { label: "Objective-side window thickness", value: "1 to 2", unit: "mm", class: "typical" },
    ],
  },

  feedthroughs: {
    tagline: "Sealed electrical connections for the dispenser and the gauge.",
    summary:
      "Ceramic-insulated pins pass through a flange of the metal stem, carrying a few amperes to the rubidium dispenser and the high voltage to the ion gauge and the ion pump. They are the only electrical connections into the cell.",
    why: "The dispenser has to be heated from outside the vacuum, and a feedthrough does that without a leak.",
    whatBreaks:
      "A feedthrough that overheats at a high dispenser current cracks its ceramic and leaks, and a loose connection makes the dispenser current flicker.",
  },

  "ion-pump": {
    tagline: "A pump with no moving parts that buries gas molecules in titanium.",
    summary:
      "An ion pump ionizes the gas in a discharge held in a magnetic field, and accelerates the ions into titanium plates where they are buried or react. It pumps all gases except noble gases and hydrogen at a modest speed, and it holds the cell near 1e-10 mbar alone and below it together with a getter. Its current is a rough pressure reading.",
    why: "A pump with moving parts would vibrate the cell and the optics, and a turbopump is needed only to start. After the bake the ion pump keeps the vacuum for years without maintenance.",
    whatBreaks:
      "A pump that saturates with hydrogen loses speed, and the pressure rises. A stray magnetic field from the pump magnet also reaches the atoms, so it sits on a stem far from the cell and is shielded.",
    engineering:
      "A stack of stainless steel cells with titanium plates between permanent magnets, run at 3 to 5 kV with a current of microamperes. A 2 to 10 liter per second pump suffices for a small cell, and its magnets are 20 to 40 cm from the atoms.",
    quantities: [
      { label: "Pumping speed", value: "2 to 10", unit: "L/s", class: "typical" },
      { label: "Base pressure alone", value: "about 1e-10", unit: "mbar", class: "typical" },
    ],
  },

  "getter-pump": {
    tagline: "A porous alloy that binds hydrogen and active gases on its surface.",
    summary:
      "A non-evaporable getter is a coating or a strip of zirconium alloy that is activated by heating to 400 degrees C, after which it chemically binds hydrogen, nitrogen and oxygen at room temperature. It pumps hydrogen, the dominant gas at low pressure, much faster than an ion pump does.",
    why: "At 1e-11 mbar most of the remaining gas is hydrogen from the walls, and it is the molecule most likely to collide with an atom in the tweezer. The getter removes it.",
    whatBreaks:
      "A getter that is saturated stops pumping and the pressure rises slowly over months, which is fixed by a reactivation. Heating it too high outgasses the other parts of the cell.",
    engineering:
      "A strip of a few centimeters in a side arm, activated by a current through the strip during the bake, and used with a small ion pump for the gases the getter does not take.",
    quantities: [
      { label: "Activation temperature", value: "about 400", unit: "degrees C", class: "typical" },
    ],
  },

  "alkali-dispenser": {
    tagline: "A heated metal strip that releases rubidium vapor when a current passes.",
    summary:
      "The dispenser is a small trough of rubidium chromate and a reductant. A few amperes heat it to about 500 degrees C and release rubidium atoms into the cell, where they fill the MOT region. The vapor pressure of rubidium rises to about 1e-9 mbar while the dispenser is on, then falls in seconds as the atoms stick to the walls, which keeps the background low during the experiment.",
    why: "A rubidium ampoule would need a heated reservoir and a valve, and a dispenser is a simple, controllable, pulsed source that adds nothing to the vacuum when it is off.",
    whatBreaks:
      "A dispenser that is too hot coats the windows with rubidium and degrades the images, and one that is too cold delivers too few atoms and the MOT loads slowly.",
    engineering:
      "A stainless steel boat with a pellet of rubidium chromate and a getter, welded to two pins of a feedthrough. The FPGA switches 3 to 6 A through it for seconds before the loading step.",
    quantities: [
      { label: "Dispenser current", value: "3 to 6", unit: "A", class: "typical" },
      { label: "Rubidium partial pressure while on", value: "about 1e-9", unit: "mbar", class: "approximate" },
    ],
  },

  "ion-gauge": {
    tagline: "A gauge that measures pressure by counting the ions it makes from the gas.",
    summary:
      "A hot-cathode ion gauge, a Bayard-Alpert type, accelerates electrons through the gas and collects the ions they make. The ion current is proportional to the gas density, and reads pressures down to about 1e-11 mbar. Despite its name it has nothing to do with ion traps.",
    why: "The pump current gives only a rough pressure, and the gauge calibrates it.",
    whatBreaks:
      "A gauge heats the cell with its filament and outgasses, so it is switched off for the experiment, and a gauge reads wrong when its filament degrades.",
    quantities: [
      { label: "Lowest pressure read", value: "about 1e-11", unit: "mbar", class: "typical" },
    ],
  },

  "bakeout-jacket": {
    tagline: "A heated jacket that drives water off the walls, removed after the bake.",
    summary:
      "For a week before use the whole cell and its stem are wrapped in a jacket of heater tape and foil and held at 200 to 300 degrees C with the pumps running. The heat drives adsorbed water and hydrogen out of the walls so the pressure can reach 1e-11 mbar. The jacket is taken off when it is done.",
    why: "Water on the walls evaporates slowly at room temperature and is the main gas in an unbaked system. A bake clears it in days.",
    whatBreaks:
      "A bake that is too fast cracks the glass-to-metal seals, and an uneven bake leaves the cold spot the water collects on.",
    engineering:
      "The ramp is a few degrees per hour up and down so the glass and the metal expand together, and the cell is baked with the objective and the coils removed.",
    quantities: [
      { label: "Bake temperature", value: "200 to 300", unit: "degrees C", class: "typical" },
      { label: "Bake duration", value: "several", unit: "days", class: "typical" },
    ],
  },

  "pressure-scale": {
    tagline: "A scale from atmosphere to 1e-13 mbar, with the pressures of the machine marked.",
    summary:
      "The scale shows the pressure from atmosphere down to the 1e-13 mbar of a cryogenic cell, and where the baked cell, the rubidium vapor during loading and a typical MOT cell fall. The lifetime of an atom in a 1 mK tweezer is shown beside it.",
    why: "The numbers span twelve orders of magnitude, and a log scale makes the distance between a leaky cell and a good one visible at a glance.",
    whatBreaks:
      "Nothing here is hardware. It is a reading aid, and the pressure it shows is a setting of the simulation.",
    engineering:
      "The lifetime curve follows the model of the glass cell card: proportional to 1 over pressure, with a trap depth factor of U to the 2/5 and a gas temperature factor of the square root of the temperature.",
    physics:
      "Lifetime = 50 s (1e-11 mbar / P) (U / 1 mK)^(2/5) sqrt(T_gas / 300 K). A 4 K cell at 1e-13 mbar has a factor 100 for the pressure and a factor of 8.7 for the gas temperature in the other direction, so its lifetime is about ten minutes in this model.",
    mathematics:
      "tau = tau0 (P0 / P) (U / U0)^(2/5) sqrt(T_gas / T0), with tau0 = 50 s, P0 = 1e-11 mbar, U0 = 1 mK, T0 = 300 K.",
    simplifiedModel:
      "The lifetime is a single scaling law anchored to a typical value; real lifetimes depend on the gas composition and on the shape of the trap.",
  },

  "cryogenic-cell": {
    tagline: "Variant: a cell cooled to 4 K for longer lifetimes and longer Rydberg states.",
    summary:
      "In a cryogenic cell the science region is surrounded by a shield cooled to about 4 K by a closed-cycle cooler, with a small aperture for the objective and the beams. Gas molecules freeze onto the shield, so the pressure falls to 1e-13 mbar or below, and the thermal radiation that drives Rydberg transitions nearly vanishes. This is a variant, drawn in the scene when you switch it on.",
    why: "The lifetime of a trapped atom is limited by the vacuum, and the lifetime of a Rydberg state is limited at room temperature by blackbody radiation, 130 microseconds for n=70. A cold cell lengthens both: an atom lives for minutes and the Rydberg state for 330 microseconds.",
    whatBreaks:
      "A cooler adds vibration to the cell and the objective, which moves the tweezers. A warm leak of light through an aperture heats the shield and spoils the vacuum, and thermal contraction shifts the optics when the cell cools.",
    engineering:
      "A pulse-tube cryocooler with a vibration-damped cold head cools a copper shield with windows of thin glass, an anti-reflective coating and a cold filter for infrared. Rubidium is deposited on the shield during loading, so the dispenser is replaced by a pulsed light source or a 2D MOT.",
    quantities: [
      { label: "Shield temperature", value: "about 4", unit: "K", class: "typical" },
      { label: "Pressure", value: "1e-13 or below", unit: "mbar", class: "approximate" },
      { label: "n=70 Rydberg lifetime at 4 K", value: "about 330", unit: "µs", class: "approximate", note: "Radiative decay only", source: "Beterov et al., PRA 79, 052504 (2009)" },
    ],
  },

  "two-d-mot": {
    tagline: "Variant: a 2D MOT in a high-pressure chamber that pushes cold atoms into the cell.",
    summary:
      "A 2D MOT cools atoms in two directions only, along a line, so the atoms stream out along it. A push beam sends them through a hole of about a millimeter into the main cell, where they are caught by the 3D MOT. The source chamber can be at 1e-8 mbar while the cell stays at 1e-11. This is a variant, drawn in the scene when you select it.",
    why: "A dispenser inside the cell must pulse and its vapor lingers. A 2D MOT keeps the high vapor pressure in a separate chamber and delivers a cold, slow, collimated beam at a few 1e9 atoms per second.",
    whatBreaks:
      "A clogged differential aperture stops the flux, and a misaligned push beam drops it by half. Light scattered by the 2D MOT reaches the main cell and heats the tweezers if it is not blocked.",
    engineering:
      "A separate glass or metal chamber with four elongated beams, a quadrupole pair and a push beam of a few milliwatts, connected through a tube with a differential aperture.",
    quantities: [
      { label: "Flux into the main cell", value: "1e8 to 1e10", unit: "atoms/s", class: "architecture-dependent" },
    ],
  },

  "zeeman-slower": {
    tagline: "Variant: a tapered coil that slows a hot atomic beam to MOT speeds.",
    summary:
      "A Zeeman slower is a long solenoid whose field falls along the atomic beam, with a beam of resonant light pointing against the atoms. As the atoms slow, their Doppler shift decreases, and the field decreases in step so they stay on resonance. It slows strontium and ytterbium from an oven, where the atoms start at several hundred m/s. This is a variant, drawn when you select it.",
    why: "A solid metal such as strontium needs an oven at 500 degrees C, and its atoms are far faster than a MOT can capture. A slower brings them down to 10 to 30 m/s.",
    whatBreaks:
      "A wrong field profile leaves atoms out of resonance partway and they are not slowed, and the slowing light that continues to the MOT heats it, so its frequency has to be kept off the MOT line.",
    engineering:
      "A tapered solenoid 20 to 50 cm long with a field of about 500 gauss at its entrance, a laser of tens of mW and a window at its exit with a heater against coating.",
    quantities: [
      { label: "Length", value: "20 to 50", unit: "cm", class: "typical" },
      { label: "Exit speed", value: "10 to 30", unit: "m/s", class: "typical" },
    ],
  },

  "mot-region": {
    tagline: "The spot at the center of the cell where six beams and a field gather a cloud.",
    summary:
      "The MOT region is a few millimeters across at the center of the cell, where the six cooling beams cross and the magnetic field is zero. A cloud of about 1e7 rubidium atoms collects there. The tweezers are focused in its middle, and descending takes you inside to see how the cloud is made.",
    why: "Every atom in the array started as vapor, and the MOT is the step that turns hot vapor into a cold cloud that tweezers can capture. Nothing else cools atoms from room temperature to hundreds of microkelvin in seconds.",
    whatBreaks:
      "A misaligned beam or an unbalanced field pushes the cloud off the center, and the tweezers load from its edge, where the atom density is lower and hotter.",
    engineering:
      "The region is defined by the overlap of six beams of 1 cm radius and the zero of a 12 G/cm quadrupole field. The objective sits on the side of the cell and is focused on it, and the cameras see the cloud as a bright spot.",
    physics:
      "In the MOT the beams slow atoms by the Doppler effect and the Zeeman shift of the field makes the restoring force depend on position, a force of the form F = -beta v - kappa x. Loading follows dN/dt = R - N/tau, and the temperature is limited by the Doppler temperature of 146 microkelvin at best. Radiation trapping limits the density to about 1e11 per cubic centimeter.",
    quantities: [
      { label: "Atoms at saturation", value: "about 1e7", class: "approximate", note: "For the default settings and 1e-9 mbar of vapor" },
      { label: "Cloud radius", value: "0.2 to 1", unit: "mm", class: "typical" },
    ],
  },
};
