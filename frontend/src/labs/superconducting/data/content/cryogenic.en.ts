import type { ContentRecord, ComponentId } from "../schema";

/**
 * Explanations for the helium circuit. English.
 *
 * The rule this file is written to: a dilution refrigerator is not explained by
 * naming its parts. It is explained by one mechanism — a ³He atom crossing a
 * surface into a phase where it has more room, absorbing heat as it goes — and
 * by the loop of machinery that keeps that crossing happening. Every entry
 * below is written to serve that one sentence, and where a part exists only to
 * make the loop possible, it says so rather than claiming independent
 * importance.
 */
export const CRYOGENIC_CONTENT: Record<ComponentId, ContentRecord> = {
  // ------------------------------------------------- machine stage: the supply
  "gas-handling-system": {
    tagline: "The half of the helium circuit that is at room temperature.",
    summary:
      "Most diagrams of a dilution refrigerator stop at the cryostat, which makes the helium look like a supply being consumed. It is not. It is a fixed charge going round a closed loop, and for most of that loop it is a gas at room temperature in this rack: pumped out of the still, cleaned, compressed, and sent back down to be condensed again.",
    engineering:
      "A frame of pumps, valves and storage vessels standing beside the machine. A turbomolecular pump backed by a scroll pump draws vapour off the still; a sealed circulation pump returns it through a liquid-nitrogen trap to the condensing line. The manifold selects between condensing, circulating and recovering the charge. Nothing in it is exotic, and all of it is noisy and warm, which is one reason it stands apart from the cryostat rather than on it.",
    physics:
      "The loop has to be sealed for a reason that is economic rather than physical: ³He is a by-product of tritium decay, is not mined, and a machine's charge is worth a substantial fraction of the machine. A leak does not merely degrade performance, it loses the working fluid.",
    conceptualNote:
      "Layout is conceptual. Real gas handling systems vary enormously in arrangement and size, and are often in a neighbouring room rather than beside the cryostat.",
  },
  "he3-circulation-pump": {
    tagline: "Sends ³He back down the condensing line.",
    summary:
      "Takes the vapour the still pump has removed and returns it, at pressure, to the top of the cryostat. This is the step that makes the circuit a circuit.",
    engineering:
      "Sealed against the atmosphere on both sides, because the working fluid must not be lost and air must not get in. Its throughput sets the ceiling on circulation rate, but the still heater, not the pump, is what actually decides how much ³He is moving at any moment.",
  },
  "still-pump-turbo": {
    tagline: "Draws vapour off the still, which is what drives everything.",
    summary:
      "A turbomolecular pump on the still's vapour space, backed by a roughing pump. Removing vapour from the still is the only motive force in the whole cold circuit: nothing pumps the mixing chamber.",
    engineering:
      "Sized for volume rather than for pressure: at 0.7 K the vapour is thin, so the pumping line is wide and the pump is chosen for throughput at low inlet pressure. Its speed and the still heater together set the ³He circulation rate.",
  },
  "cold-trap": {
    tagline: "Freezes out the contamination that would block the impedance.",
    summary:
      "A trap sitting in liquid nitrogen, on the return path. Any air or pump oil in the circulating gas freezes here rather than further down, where it would reach the flow impedance and plug it.",
    engineering:
      "This is the most common practical failure of a dilution refrigerator. The flow impedance is a capillary a few tens of micrometres across; a trace of air freezing in it stops circulation and forces a warm-up, which costs days. The trap is regenerated whenever the machine is warm.",
  },
  "ghs-manifold": {
    tagline: "The valves that decide what the mixture is doing.",
    summary:
      "A panel of valves selecting between condensing the mixture into the cryostat, circulating it in steady state, and recovering it into the storage vessels when the machine is warmed up.",
    engineering:
      "Cool-down is a sequence rather than a switch: precool on the pulse tube, condense the mixture in against the 4 K stage, and only then start circulating. Getting the order wrong at best wastes a day and at worst blocks the impedance with liquid that has not been properly condensed.",
  },
  "storage-dumps": {
    tagline: "They hold the entire ³He/⁴He charge whenever the machine is warm.",
    summary:
      "The mixture has to live somewhere when the refrigerator is not cold. These vessels hold all of it, and what they hold is the single most valuable consumable in the installation.",
    engineering:
      "Sized so the whole charge fits at a pressure the circuit can tolerate. The ³He and ⁴He are stored mixed, in the ratio the machine runs at, so recondensing is a matter of opening the right valve rather than of re-blending.",
    physics:
      "³He is about one part in ten million of natural helium, which makes extracting it from gas wells impractical. Essentially all of the world's supply is a decay product of tritium from nuclear weapons stockpiles, which makes it a limited and politically-inflected resource, and one of the real constraints on how many dilution refrigerators can be built.",
  },
  "condensing-line": {
    tagline: "Carries ³He from room temperature down to be liquefied.",
    summary:
      "The downward leg. Gas enters warm at the top of the cryostat and is progressively cooled against each stage on the way down, arriving at the condenser ready to become liquid.",
    engineering:
      "Clamped to the 50 K and 4 K stages as it passes them. That clamping is not incidental: an unthermalised line would deliver its own heat straight to the bottom of the machine, and at the temperatures down there that heat is enormously expensive to remove.",
  },
  "still-pump-line": {
    tagline: "Wide bore, because low-pressure vapour needs room.",
    summary:
      "The upward leg. ³He vapour leaves the still through this line on its way to the pump, and its diameter is one of the things that limits how much of it can be moved.",
    engineering:
      "Deliberately much wider than the liquid line beside it. Vapour at the still's pressure is thin, so throughput is set by conductance rather than by pressure difference, and conductance goes roughly as the cube of the bore.",
  },

  // --------------------------------------------- cold-circuit stage: the loop
  "cold-circuit": {
    tagline: "One sealed loop of helium, going round continuously.",
    summary:
      "Seen without its shields and vacuum can, the refrigerator is a single connected circuit. ³He comes down one side as liquid, crosses into the dilute phase at the very bottom, climbs the other side dissolved in superfluid ⁴He, evaporates at the still, and is pumped back to the top. It never stops and nothing is used up.",
    engineering:
      "Read it as a loop with four jobs along it. Get the ³He cold enough to be liquid (condenser). Keep it liquid (flow impedance). Get it cold enough that crossing the boundary will help (still exchanger, then the counterflow stack). And keep taking ³He off the far end so the crossing continues (the still). Every part in this stage does one of those four things.",
    physics:
      "The crucial property is that this is continuous. Other ways of reaching millikelvin (adiabatic demagnetisation, for instance) are single-shot: they get cold, hold for a while, and must be recycled. A dilution refrigerator holds base temperature indefinitely, which is the only reason a quantum computer can sit at 10 mK for months at a time.",
    conceptualNote:
      "Proportions are conceptual and the circuit is drawn cut open. In a real machine the vessels are sealed, the exchanger stack is more crowded, and most of this is hidden behind the radiation shields and vacuum can that are left out of this model.",
  },
  "concentrated-line": {
    tagline: "Incoming ³He, on its way to the boundary.",
    summary:
      "The liquid ³He travelling down toward the mixing chamber, after condensing. It is the warmer of the two streams, and everything in this section of the machine exists to cool it further before it arrives.",
    engineering:
      "Kept deliberately thin-walled and long. It has to carry helium down without carrying heat down with it, so it is made of material and dimensions chosen for low thermal conductance, the opposite of what you would want from a pipe anywhere else.",
  },
  "condenser-4k": {
    tagline: "³He gas becomes liquid here, against the 4 K stage.",
    summary:
      "The gas arriving from the room-temperature pumps is cooled against the coldest stage the pulse tube can reach, and condenses. Below this point the ³He is a liquid for the rest of its journey down.",
    engineering:
      "In a cryogen-free machine this step is done against the pulse tube's second stage, often with a Joule-Thomson expansion to bridge the last of the gap. Older systems used a separate pumped ⁴He pot at about 1 K for the same job. Both arrangements are in service, and which one a given machine uses is a design choice rather than a rule.",
  },
  "flow-impedance": {
    tagline: "A deliberate constriction that keeps the ³He from boiling away.",
    summary:
      "A very narrow capillary immediately below the condenser. It restricts the flow enough that the pressure upstream stays high, and high pressure is what keeps the ³He liquid instead of flashing back to vapour as it cools further.",
    engineering:
      "Sized as a compromise: too little impedance and the liquid boils off before it reaches the exchangers; too much and the circulation rate is throttled below what the still can pump. It is also the narrowest passage in the whole circuit, which is why the cold trap upstream matters so much: this is what a speck of frozen air blocks.",
  },
  "still-heat-exchanger": {
    tagline: "The last precool before the counterflow stack.",
    summary:
      "The incoming ³He is brought down to the still's temperature here, around 0.7 K, by running it against the still itself.",
    engineering:
      "Placing it at the still is a cooling-budget decision, and the same one that governs the whole vertical layout of the machine: do each job at the warmest stage that can still do it, because cooling power is far cheaper up here than it is at the bottom.",
  },
  "counterflow-exchangers": {
    tagline: "Outgoing cold ³He is used to cool the incoming warm ³He.",
    summary:
      "A stack in which the two streams run past each other in opposite directions, separated by as much surface area as can be packed in. The ³He on its way out is colder than the ³He on its way in, so it is spent cooling it.",
    engineering:
      "Counterflow is what makes the bottom of the machine reachable at all. Without it the incoming stream arrives at the mixing chamber far too warm, and the chamber spends its entire cooling power on the fluid rather than on the experiment.",
    physics:
      "The obstacle is Kapitza resistance, the thermal boundary resistance between liquid helium and a solid, which rises roughly as 1/T³. As the temperature falls, getting heat across the wall between the two streams becomes dramatically harder, and the only available answer is more area. That is the entire reason for the sintered silver inside.",
    mathematics:
      "Because cooling power at the mixing chamber goes as T², a stream arriving at T_in rather than at T_mix costs ṅ₃·11·T_in² of it: Q̇ = ṅ₃(95 T_mix² − 11 T_in²). At T_mix = 10 mK the useful term is 84·ṅ₃·10⁻⁴; incoming helium just 30 mK too warm erases it entirely.",
  },
  "sintered-silver": {
    tagline: "Fused silver powder: square metres of area in a thimble.",
    summary:
      "Inside each exchanger is a plug of silver powder sintered into a porous solid. Helium soaks through the pores, and the contact area between liquid and metal becomes enormous.",
    engineering:
      "A few cubic centimetres can present several square metres of surface. This is the only practical answer to a boundary resistance that rises as 1/T³. You cannot improve the material, so you buy area instead. It is also why these exchangers are heavy, expensive and slow to make.",
  },
  "dilute-return-line": {
    tagline: "³He climbing to the still with nothing pushing it.",
    summary:
      "The returning stream: ³He dissolved in superfluid ⁴He, travelling upward from the mixing chamber to the still. No pump touches it, and it goes up anyway.",
    engineering:
      "Wider than the incoming line, and run against it through the exchangers so the cold it is carrying is not wasted. What it carries is not really a liquid flow in the ordinary sense. It is ³He moving through a stationary superfluid background.",
    physics:
      "It is driven by osmotic pressure. The still end is kept ³He-poor because the pumping keeps removing ³He; the mixing chamber end is saturated at 6.6 %. That concentration gradient across a common ⁴He background produces a real pressure difference, and that is what drives the flow. The ⁴He itself is superfluid (no viscosity, carrying no entropy), so it acts as a mechanical vacuum that the ³He moves through almost as if it were a gas.",
  },
  "still-vessel": {
    tagline: "Held at 0.7 K and pumped, which is what drives the whole loop.",
    summary:
      "A pot of mostly-⁴He liquid, kept near 0.7 K and continuously pumped. Because ³He evaporates far more readily than ⁴He at that temperature, what the pump removes is almost entirely ³He. That removal is what keeps ³He crossing the boundary two metres below.",
    engineering:
      "Fed from the dilute phase, so its liquid is roughly 1 % ³He. A heater on the pot sets how fast it boils, and therefore how fast ³He circulates: the one control an operator regularly touches. A restriction at the pumping line keeps superfluid ⁴He from creeping out along the walls.",
    physics:
      "At 0.7 K the vapour pressure of ⁴He has collapsed to almost nothing while ³He's is still substantial, so the vapour above the liquid is over 90 % ³He even though the liquid is 99 % ⁴He. Pumping that vapour therefore selectively strips ³He out of the mixture, leaving the dilute phase downstream unsaturated, and it is that unsaturation, transmitted as osmotic pressure, that pulls ³He across the phase boundary in the mixing chamber.",
    mathematics:
      "Circulation rate follows the heat put in: ṅ₃ ≈ Q̇_still / L₃, with L₃ the latent heat of ³He at the still temperature. More heater power means more flow, but also a warmer still and a warmer returning stream, so base temperature improves with flow only up to a point, and then gets worse.",
  },
  "mixing-chamber-vessel": {
    tagline: "The coldest point in the machine, and the only place cooling happens.",
    summary:
      "A copper pot holding two liquids that will not mix: nearly-pure ³He floating on ³He dissolved in superfluid ⁴He. ³He crossing downward through the surface between them absorbs heat, and that is the entire refrigerator.",
    engineering:
      "Concentrated ³He enters above the boundary; dilute ³He is drawn off from below it. The outlet's height is not incidental: taking the return from above the boundary would let ³He go round the loop without ever changing phase, and the machine would do nothing. The load reaches the pot through a cold finger on its underside.",
    physics:
      "Below about 867 mK a ³He/⁴He mixture separates spontaneously into two phases. A ³He atom moving from the concentrated phase into the dilute one gains enthalpy, and the energy for that comes out of its surroundings. It is the same idea as evaporation, with the dilute phase in the role of the vapour. The difference, and it is the decisive one, is that ³He stays about 6.6 % soluble in ⁴He all the way down to absolute zero. Ordinary evaporative cooling dies as the vapour pressure falls; this 'vapour' never thins out.",
    mathematics:
      "Q̇ = ṅ₃(95 T_mix² − 11 T_in²) watts, with ṅ₃ in mol/s and temperatures in kelvin; in the ideal limit where the incoming ³He arrives at T_mix this is 84·ṅ₃·T². The T² is the fact the whole design rests on: halving the temperature quarters the cooling power, so a heat leak that is irrelevant at 100 mK can be the thing that stops the machine reaching 10 mK.",
    conceptualNote:
      "Drawn cut open. The real pot is a sealed copper vessel, and the boundary inside it is not visible from outside by any means whatsoever. It is located in practice by reading thermometers, not by looking.",
  },
  "mxc-cold-finger": {
    tagline: "Every milliwatt the processor makes comes up this path.",
    summary:
      "The thermal link between the mixing chamber and the hardware it is cooling. Everything the refrigerator is for is bolted to the far end of it.",
    engineering:
      "Made of high-purity annealed copper and bolted with gold-plated faces, because at these temperatures the resistance of a mechanical joint can easily exceed the resistance of the metal either side of it. Its conductance sets how much colder the mixing chamber is than the thing it is actually cooling.",
  },

  // ------------------------------------ mixing-chamber stage: the boundary
  "concentrated-phase": {
    tagline: "Nearly pure ³He, floating on top.",
    summary:
      "The upper layer in the mixing chamber: ³He with almost no ⁴He in it. Incoming helium joins it from above and works its way down to the boundary.",
    engineering:
      "It floats because it is the lighter of the two, which is worth being explicit about: it is not on top because it is warmer. Both phases are at the same temperature, and that temperature is the lowest in the machine.",
    physics:
      "As the temperature falls this phase approaches pure ³He; near the tricritical point at 867 mK it is only about 67 % ³He, and the two phases become progressively more alike until they merge. Down at 10 mK the separation is essentially complete.",
  },
  "phase-boundary": {
    tagline: "A ³He atom crossing this surface takes heat with it.",
    summary:
      "The surface between the two phases. It is the only place in a quantum computer where cooling is actually produced, and it is a few centimetres across. Everything else in the machine exists either to keep this surface cold or to keep helium crossing it.",
    engineering:
      "Its height is set by how much ³He is in the machine, not by how fast it is circulating, which is why it sits still while helium pours through it. Operators locate it by thermometry and by knowing the charge; it cannot be seen, and if it drifts out of the chamber the machine stops cooling.",
    physics:
      "³He in the dilute phase has a higher enthalpy than ³He in the concentrated phase, so an atom crossing downward must absorb energy, and it takes that energy from its surroundings. This is evaporation with a twist: the dilute phase plays the role of the vapour, and because ³He remains about 6.6 % soluble in ⁴He even at absolute zero, the 'vapour' never runs out. That is what distinguishes this from every other evaporative method, all of which fail as the temperature approaches zero.",
    mathematics:
      "Cooling power is Q̇ = ṅ₃(95 T_mix² − 11 T_in²) W, or 84·ṅ₃·T² in the ideal limit. Separation requires T < 867 mK; above that the miscibility gap closes, the composition on both sides becomes 67 % ³He, and there is no boundary for an atom to cross.",
    conceptualNote:
      "The atoms are illustrative markers, not a depiction of helium atoms or of their wavefunctions. Their relative numbers are honest (the dilute side really is drawn about fifteen times sparser), but a real chamber holds on the order of 10²² of them.",
  },
  "dilute-phase": {
    tagline: "6.6 % ³He in superfluid ⁴He, and it stays 6.6 % at absolute zero.",
    summary:
      "The lower layer: a small amount of ³He dissolved in a great deal of superfluid ⁴He. Sparse, and that sparseness is exactly what makes crossing into it absorb heat.",
    engineering:
      "This is the stream that leaves the chamber and climbs to the still. It is drawn from below the boundary, so what leaves has already crossed and already done its work.",
    physics:
      "The ⁴He here is superfluid: it has no viscosity, carries no entropy, and takes no part in the cooling. It behaves as a mechanical vacuum, and the ³He dissolved in it moves almost as a gas of quasiparticles would. That is why ³He can flow through it for metres, upward, with nothing pushing it but a concentration gradient.",
    mathematics:
      "The solubility limit is finite at T = 0 because a ³He atom is more strongly bound in dilute solution in ⁴He than in pure ³He, up to a filling of about 6.6 %. Beyond that the Fermi energy of the dissolved ³He exceeds the binding advantage, and no more will dissolve.",
  },
  "mxc-inlet": {
    tagline: "Concentrated ³He arriving above the boundary.",
    summary:
      "Where the incoming stream discharges into the chamber. It enters the concentrated phase, joining the layer it is already part of, and makes its way down toward the surface.",
    engineering:
      "It arrives having been cooled by the outgoing stream in the counterflow exchangers. How well that worked is the single biggest factor in the base temperature this chamber reaches.",
  },
  "mxc-outlet": {
    tagline: "Drawn from below the boundary, so it has already done its work.",
    summary:
      "The dilute stream leaving for the still. Its intake sits low in the dilute phase, well beneath the surface.",
    engineering:
      "Placing it below the boundary is what closes the cycle properly. Take the return from above and the ³He never changes phase, the chamber produces no cooling, and the machine circulates helium to no effect.",
  },

  // ------------------------------------------- still stage: the driving end
  "still-liquid": {
    tagline: "About 99 % ⁴He, and the pump above it barely touches it.",
    summary:
      "The liquid in the still, arriving from the dilute phase and therefore mostly ⁴He. Look at the colours here and then at the vapour above: the proportions are almost exactly reversed.",
    engineering:
      "The still is not a boiler in the ordinary sense. It is a separator, and the liquid sitting in it is largely a reservoir that the ³He passes through on its way out.",
    physics:
      "The ⁴He is superfluid at this temperature. It conducts heat so effectively, and flows with so little resistance, that the pot behaves as a single isothermal body rather than developing the temperature gradients an ordinary boiling liquid would.",
  },
  "still-surface": {
    tagline: "One species leaves; the other stays behind.",
    summary:
      "The liquid surface in the still, and the place where the whole machine's driving force is generated. Atoms of both kinds reach it; overwhelmingly, it is the ³He that leaves.",
    engineering:
      "Nothing here is selective by design. There is no membrane and no filter. The selection is a straightforward consequence of the two species having very different vapour pressures at this temperature.",
    physics:
      "At 0.7 K the vapour pressure of ³He is somewhere between a hundred and a thousand times that of ⁴He. So although the liquid is around 99 % ⁴He, the vapour in equilibrium above it is over 90 % ³He. Pumping that vapour removes ³He and leaves ⁴He behind, which keeps the returning dilute stream unsaturated and, through osmotic pressure, keeps ³He crossing the boundary in the mixing chamber far below.",
  },
  "still-vapour": {
    tagline: "Over 90 % ³He, above a liquid that is 99 % ⁴He.",
    summary:
      "The vapour space. Almost everything in it is ³He, which is the exact inverse of the liquid it came from, and that inversion is what the still is for.",
    engineering:
      "It is pumped away continuously through a wide line. The bore is large because the vapour is thin: at this pressure, throughput is set by how much room the gas has rather than by how hard it is pushed.",
    physics:
      "The composition difference is pure thermodynamics. ³He is the lighter isotope, more weakly bound in the liquid, and so escapes far more readily; below about 0.5 K ⁴He's vapour pressure is negligible by comparison. No machinery is doing the separating.",
  },
  "still-heater": {
    tagline: "The one knob an operator actually turns.",
    summary:
      "A resistor on the still pot. Putting heat in boils off more ³He, which raises the circulation rate, and the circulation rate is what sets how much cooling power the mixing chamber can produce.",
    engineering:
      "Turned up, circulation and cooling power rise. Turned up too far, the still runs warmer, the returning stream is warmer, the exchangers fall behind, and base temperature gets worse. Every machine has an optimum setting, found by trimming it and watching the mixing chamber thermometer.",
    physics:
      "Circulation rate is roughly heater power divided by the latent heat of ³He at the still temperature, so the response is close to linear. The penalty at high flow is not a heating effect but a heat-exchange one: there is a limit to how much helium the exchangers can precool per second, and past it the incoming stream simply arrives warm.",
  },
  "film-burner": {
    tagline: "Superfluid ⁴He climbs walls. This is what stops it leaving.",
    summary:
      "A narrow orifice at the still's pumping line. Without it, superfluid ⁴He would creep up the inside of the pot, over the lip, reach the warm pumping line and evaporate there, carrying away helium the machine needs and dumping heat where it can least afford it.",
    engineering:
      "A small, cheap part that decides whether the machine works. The restriction narrows the perimeter the film can travel along, so the rate at which ⁴He escapes drops to something the still can tolerate. Some designs add a heater instead, deliberately evaporating the film at a controlled point.",
    physics:
      "Superfluid helium has no viscosity, so nothing opposes its flow along a wall. It forms a film about thirty nanometres thick on every surface it touches and creeps upward against gravity at a rate set only by the perimeter it has available, which is why the answer is to take the perimeter away.",
  },
};
