# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mixed audience, designed beginner-first. The absolute beginner (a curious school student, a self-taught developer with no physics) must be able to start without help; university students and working engineers must be able to move fast past what they already know. Everyone arrives to learn quantum computing properly: the maths, the physics, and how to run it.

The primary usage scene is a laptop in a focused session. Labs, the circuit sandbox, the compiler and projects need a real screen. The phone is secondary but must still read and review cleanly.

## Product Purpose

Quantum Codebook teaches quantum computing from the first qubit to reproducing published research, pairing every idea with a live simulator the learner can take apart.

Success for a learner, all four confirmed:
1. **Retains it long-term**: still knows it weeks later (Daily Five spaced review, the mastery certificate).
2. **Builds real things**: guided projects, real Qiskit code, runs on real IBM hardware.
3. **Finishes a course**: completes a course path through its capstone project.
4. **Competes**: weekly contests, leaderboards, credits.

## Positioning

Quantum is a physical subject, so it is taught like a lab: every concept has a purpose-built simulator, guided experiments ask for a prediction before the controls, projects reproduce real papers and compare against the published numbers, and a circuit can leave the simulator for a real IBM device. The certificate is for still knowing the course, not for finishing it.

## Operating Context

- 31 lessons in 7 courses (a course is a view over lesson ids; `level` underneath: beginner, intermediate, hardware, advance, research). Research lessons have open questions instead of a quiz.
- A lesson: read (long lessons use the multi-page chapter format), use the lab, pass the knowledge check at 70% to complete. Research completes on reading to the end.
- Daily Five: server-graded spaced review of completed lessons' quiz questions on a fixed interval ladder.
- Projects (24, four levels), Tools (Circuit Sandbox, Compiler, Research Notebook), Assessment (practice tests, challenges, contests), Credits, Certificate, Sindhu the Socratic tutor, admin portal.
- Every lesson is currently free; the compiler requires sign-in.

## Capabilities and Constraints

- React/Vite frontend, FastAPI backend, Supabase auth and Postgres with RLS.
- Eager payload budget: 160 kB JS / 30 kB CSS gzipped (`check:bundle`); route CSS lives with its route.
- CSP is served from `staticwebapp.config.json`; no inline scripts without a hash.
- Content voice: plain, terms defined before use, no em dash or en dash in any reader-facing text (enforced by tests).
- Colour means difficulty/meaning, never category (see `GATE_COLORS` rationale); a course does not get its own hue.
- Undecided: phone usage share (no analytics recorded).

## Brand Commitments

- Company brand **Qaulium AI** (this spelling is intended); product name **Uncertainty Hub**; tagline "Master The Uncertainty". Logo at `frontend/src/assets/Qualium-AI-Logo.png`.
- The tutor is named Sindhu.

## Evidence on Hand

- Real lesson content in `backend/content/`, chapters in `frontend/src/components/chapters/`, papers linked from projects and studios.
- No testimonials, user counts, or outcome statistics exist; do not invent them.

## Product Principles

1. **Retrieval over reading.** What a learner can recall next week matters more than what they scrolled past today; review and prediction come before decoration.
2. **Touch it, then name it.** Every concept is something to manipulate; the lab is part of the lesson, not an appendix.
3. **Beginner-first, never beginner-only.** The first step is obvious to a novice; the fast path is visible to an expert.
4. **One truth per fact.** One curriculum model, one progress number, one source per derived value; the UI never shows two answers to the same question.
5. **Honest about the machine.** Snapshots, noise models and real hardware runs are labelled as what they are.

## Accessibility & Inclusion

WCAG 2.2 AA as the working standard: keyboard-complete labs and quizzes, visible focus, text alternatives for figures, no meaning by colour alone, reduced-motion respected. Long-form reading must stay comfortable for extended sessions.
