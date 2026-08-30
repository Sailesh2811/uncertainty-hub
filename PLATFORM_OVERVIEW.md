# Quantum Codebook — Platform Summary

## What it is

**Quantum Codebook** (branded *Qualium AI*) is an interactive, hands-on platform for learning quantum computing — from your very first qubit all the way to reproducing recent research papers. Instead of just explaining ideas with text, it lets you *see* and *manipulate* quantum behavior: every concept comes paired with a live simulator you can take apart, so the math actually becomes something you can watch happen on screen.

The guiding idea is that quantum computing is a *physical* subject, so the platform teaches it that way — pairing the theory and mathematics with tools that behave like a real quantum lab. Most of it is free and works without an account; a few advanced tools ask you to sign in.

---

## How the learning is structured

Learning is organized into **4 levels (26 lessons total)**, ordered so nothing depends on something you haven't met yet. Each lesson walks through the same rhythm: **intuition → the mathematics → an interactive simulation you can play with → a quiz to check it landed.**

The syllabus is not presented as a numbered list. Each level is drawn as a **concept map**: the level's core idea at the centre, its lessons in orbit, and a labelled line for every relationship between them, so you can see *why* the next lesson follows rather than just that it does. Clicking a node opens the lesson.

Longer lessons are being rewritten in a **chapter** format: numbered parts, purpose-built figures you can actually manipulate, worked examples done by hand, a "check yourself" question at the end of each part, and the lab and quiz saved for the end. It is split into short pages so a chapter is a few sittings rather than one endless scroll. *Qubits and Quantum States* is the first one; the rest follow.

### Level 1 — Beginner (5 lessons)
The foundations: qubits and states, single-qubit gates, measurement, superposition, and entanglement.

### Level 2 — Intermediate (10 lessons)
Multi-qubit systems, superdense coding, quantum teleportation, the Deutsch–Jozsa algorithm, the Quantum Fourier Transform, phase estimation, Grover's search, VQE, noise models, and quantum error correction.

### Level 3 — Advanced (5 lessons)
Shor's factoring algorithm, Hamiltonian simulation, QAOA, quantum walks, and surface codes.

### Level 4 — Research (6 studios)
Frontier topics presented as open problems, each with a research-grade studio you can actually run: variational quantum algorithms, quantum machine learning, topological quantum computing, quantum chemistry, fault-tolerant quantum computing, and quantum networking.

---

## Hands-on tools (the "lab")

Beyond the lessons, the platform ships a full set of instruments:

- **Circuit Sandbox** — Build quantum circuits by dragging and dropping gates. The state vector, measurement probabilities, and per-qubit Bloch-sphere views update instantly on every change, and you can export the equivalent real code with one click.
- **Python Compiler** — A code editor that runs *real* quantum Python (Qiskit, PennyLane, Cirq) on the server and returns genuine output, error messages, and plotted figures — just like a real installation. (Requires sign-in.)
- **Per-lesson simulators** — Every topic has its own custom-built interactive simulation designed for that concept alone (Bloch spheres, probability graphs, Grover amplitude views, and more).
- **Research Notebook** — A block-based workspace that mixes writing, math, runnable code, and circuit diagrams, so your reasoning stays attached to your experiments.
- **Circuit noise** — The sandbox can add realistic noise to any circuit and re-run it thousands of times, so you can watch an ideal circuit stop being one.
- **The papers themselves** — Every research studio and guided project links the published result it reproduces, so you can compare your numbers against the ones that got printed.

The three tools live together at **/tools**, separate from the syllabus, because you use them against whatever you happen to be working on rather than as the next thing on a list.

---

## Guided Projects — "Every one of these was a paper first"

There are **24 hands-on projects across 4 levels**, each one a guided reproduction of a real, published result. Every project opens a workspace containing an interactive lab, a step-by-step code track, the measurements, and the actual paper it reproduces — so you can compare your result against the one that got published.

### Beginner
Quantum random number generator, Bell states & the CHSH game, Grover's search, Deutsch–Jozsa / Bernstein–Vazirani oracles, quantum teleportation, BB84 quantum key distribution.

### Intermediate
QAOA for Max-Cut, VQE for molecular chemistry (H₂, LiH), quantum-kernel machine learning, Shor's algorithm & the threat to RSA, phase estimation, quantum portfolio optimization for finance.

### Advanced
Building a logical qubit with a surface code, error mitigation (ZNE & PEC), quantum GANs for finance, the HHL linear-systems algorithm, barren-plateau trainability studies, QAOA for real logistics.

### Researcher
Fault-tolerant surface codes with lattice surgery, random-circuit-sampling & quantum-advantage benchmarking, decoding quantum LDPC codes, utility-scale error mitigation, provable quantum-ML speedups, and pulse-level gate control (DRAG).

---

## Accounts & progress

Sign in with Google or email to unlock the full library, save your progress across lessons and quizzes, keep your code, circuits and notebooks, and use the compiler. Without an account you still get a generous set of free lessons in every track plus the sandbox and the notebook — enough to genuinely get started.

A lesson counts as finished when you have actually finished it: for the first three levels that means scoring 70% or better on its knowledge check, and for the research level it means reading the lesson to the end. Opening a page does not tick it off.

Signed in, the **dashboard** shows what you have completed, your quiz history, and a calendar of the days you turned up.
