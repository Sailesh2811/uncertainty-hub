// Data for the Research "studio" workspaces. Unlike projectWorkspaces (which
// teach you to build a thing step by step), these describe a scientific question
// and drive an interactive laboratory: background, literature, live tools,
// published comparisons, a notebook and open problems.

const WORKSPACES = {
  'fault-tolerant-surface-code-lattice-surgery': {
    slug: 'fault-tolerant-surface-code-lattice-surgery',
    level: 'research',
    levelLabel: 'Research',
    tag: 'Fault Tolerance',
    title: 'Fault-Tolerant Logical Qubit via Surface Code + Lattice Surgery',
    estimate: 'Open-ended',
    tools: ['surface-code-studio', 'lattice-surgery'],

    overview:
      'The surface code is the leading route to a fault-tolerant quantum computer: a single logical qubit is spread across a 2D lattice of physical qubits, protected by repeatedly measuring local stabilizers and correcting the errors they reveal. Because every operation is 2D-nearest-neighbour, it maps cleanly onto real superconducting and neutral-atom hardware, and in 2023 Google demonstrated that scaling the code from distance 3 to 5 actually lowered the logical error rate — the first experimental sign of being below threshold. This studio lets you reproduce that physics in the browser and then perform a logical two-qubit gate the way a fault-tolerant machine would: by lattice surgery.',

    researchQuestion:
      'How does a surface code suppress logical errors as its distance grows, where is the fault-tolerance threshold, and how do you compute on the protected qubits without ever breaking the encoding?',

    background: [
      { title: 'Stabilizers & syndromes', body: 'The code space is the simultaneous +1 eigenspace of a set of commuting Pauli operators (the stabilizers). Measuring them is non-destructive: it reveals where errors happened (the "syndrome") without collapsing the logical information. A star/plaquette that flips is a defect at the end of an error chain.' },
      { title: 'Code distance d', body: 'The distance is the length of the shortest logical operator — the fewest physical errors that can corrupt the logical qubit undetected. A distance-d code corrects any ⌊(d−1)/2⌋ errors. Larger d means longer, less likely error chains are needed to cause a logical failure.' },
      { title: 'Decoding', body: 'A decoder infers the most likely physical error from the syndrome. For surface codes the workhorse is minimum-weight perfect matching (MWPM): pair up defects so the total error path is shortest. A residual error+correction loop that wraps the torus is a logical error the decoder could not see.' },
      { title: 'Threshold', body: 'Below a critical physical error rate p_th, increasing d drives the logical error rate exponentially toward zero; above it, more qubits make things worse. The crossing point of the p_L-versus-p curves for different d is the threshold — about 10% for this idealised code-capacity model, and around 1% for realistic circuit-level noise.' },
      { title: 'Lattice surgery', body: 'To entangle two logical qubits you merge their patches along a shared boundary, which measures a joint logical parity (Z⊗Z or X⊗X), then split them again. With one ancilla patch this yields a fault-tolerant logical CNOT — no physically impossible transversal gate required.' },
    ],

    keyConcepts: [
      'Stabilizer formalism', 'Syndrome extraction', 'Code distance & logical operators',
      'Minimum-weight perfect matching', 'Fault-tolerance threshold', 'Lattice surgery / logical CNOT',
    ],

    literature: [
      {
        title: 'Fault-tolerant quantum computation by anyons',
        authors: 'A. Kitaev', year: 2003, arxiv: 'quant-ph/9707021',
        contribution: 'Introduced the toric/surface code and topological error correction.',
        why: 'The origin of the whole architecture — logical information stored in global topology, protected from any local noise.',
      },
      {
        title: 'Surface codes: Towards practical large-scale quantum computation',
        authors: 'Fowler, Mariantoni, Martinis, Cleland', year: 2012, arxiv: '1208.0928',
        contribution: 'The definitive practical blueprint: stabilizer circuits, thresholds (~1%), and resource estimates.',
        why: 'The reference every hardware roadmap is built on; defines what "practical" surface-code computing requires.',
      },
      {
        title: 'Surface code quantum computing by lattice surgery',
        authors: 'Horsman, Fowler, Devitt, Van Meter', year: 2012, arxiv: '1111.4022',
        contribution: 'Showed how merge/split operations perform logical gates with only 2D-local operations.',
        why: 'The method this studio uses for the logical CNOT — and the basis of most modern FT compilation.',
      },
      {
        title: 'Suppressing quantum errors by scaling a surface code logical qubit',
        authors: 'Google Quantum AI (Acharya et al.)', year: 2023, arxiv: '2207.06431',
        contribution: 'First experimental demonstration that a larger code (d=5) beats a smaller one (d=3).',
        why: 'The milestone result: crossing below threshold on real hardware, exactly the scaling you probe here.',
      },
    ],

    experimentControls: [
      { name: 'Code distance d', options: '3, 5, 7, 9', effect: 'Sets the lattice size L×L. Larger d suppresses logical errors below threshold but costs ~d² physical qubits.' },
      { name: 'Physical error rate p', options: '0.5% – 20%', effect: 'Per-qubit probability of an error each cycle. Sweep it to find where the code helps versus hurts.' },
      { name: 'Noise model', options: 'Bit-flip · Phase-flip · Depolarizing', effect: 'Which error channel acts. Bit-flip/phase-flip are dual single sectors; depolarizing combines both.' },
      { name: 'Decoder', options: 'MWPM · Greedy', effect: 'MWPM is the exact minimum-weight matcher (high threshold); greedy is a weaker baseline for comparison.' },
    ],

    analysisNotes:
      'The headline metric is the logical error rate per cycle, p_L. Sub-threshold you should see p_L fall roughly like (p/p_th)^(d/2): every two extra units of distance square the suppression. The crossing of the curves locates the threshold. Comparing MWPM to the greedy decoder shows how much the threshold depends on decoder quality — a real research trade-off, since better decoders cost more classical runtime.',

    publishedComparison: {
      rows: [
        { metric: 'Code-capacity threshold (MWPM)', sim: '≈ 10% (this studio)', published: '≈ 10.3% (toric code, independent noise)' },
        { metric: 'Sub-threshold scaling', sim: 'p_L falls as d grows below ~10%', published: 'p_L ∝ (p/p_th)^{⌊(d+1)/2⌋}' },
        { metric: 'Circuit-level threshold', sim: 'not modelled (code capacity only)', published: '≈ 0.5–1% (Fowler 2012; Google 2023)' },
      ],
      discussion:
        'This studio uses the code-capacity model — errors on data qubits, perfect syndrome extraction — so its threshold (~10%) is far higher than a real device\'s (~1%). The gap is the cost of imperfect stabilizer measurements and finite rounds, which realistic simulators (Stim + circuit-level noise) include. The qualitative story — exponential suppression with distance below threshold — is identical.',
    },

    openProblems: [
      'Can decoders be made both faster and more accurate? Real-time decoding at MHz cycle rates is an open engineering frontier.',
      'How do you reduce the enormous qubit overhead? qLDPC codes promise far fewer physical qubits per logical qubit than the surface code.',
      'What is the true circuit-level threshold on a given hardware platform, once leakage, crosstalk and measurement error are included?',
      'How should magic-state distillation and lattice surgery be scheduled to minimise space-time volume for a real algorithm?',
      'Do biased-noise codes (e.g. XZZX) or hardware with structured noise beat the standard surface code in practice?',
    ],

    references: [
      { cite: 'Kitaev, Fault-tolerant quantum computation by anyons (2003)', arxiv: 'quant-ph/9707021' },
      { cite: 'Dennis, Kitaev, Landahl, Preskill, Topological quantum memory (2002)', arxiv: 'quant-ph/0110143' },
      { cite: 'Fowler et al., Surface codes: Towards practical large-scale quantum computation (2012)', arxiv: '1208.0928' },
      { cite: 'Horsman et al., Surface code quantum computing by lattice surgery (2012)', arxiv: '1111.4022' },
      { cite: 'Google Quantum AI, Suppressing quantum errors by scaling a surface code logical qubit (2023)', arxiv: '2207.06431' },
      { cite: 'Higgott, PyMatching: A fast MWPM decoder (2022)', arxiv: '2105.13082' },
    ],
  },
}

export function getResearchWorkspace(slug) {
  return WORKSPACES[slug] || null
}

export function isResearchWorkspace(slug) {
  return Boolean(WORKSPACES[slug])
}
