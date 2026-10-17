# Design philosophy

This is a synthesis, not a list of other products. Each reference platform
solved one part of the problem well and failed at another. Qaulium takes the
part each got right and states the rule that keeps it from going wrong here.

## Contents

1. What we took, and the rule that limits it
2. The progression, stage by stage
3. Trade-offs and how to decide them
4. Anti-patterns
5. Decision rules

---

## 1. What we took, and the rule that limits it

| Source idea | What Qaulium keeps | The limit |
|---|---|---|
| Discovery learning (Brilliant) | A question or prediction before the explanation; small steps; the next action is always visible | Only when acting teaches something. A prediction prompt on a definition is friction. |
| Manipulable models (PhET) | Abstract state made visible and draggable; every representation of one state moves together | A visual is a model of the maths, not the physics itself. Label analogies. No decorative motion in a simulator. |
| Habit (Duolingo) | A small daily goal (Daily Five), visible progress, a low-friction resume | No guilt copy, no streak loss alarms, no reward for opening a page, no confetti over content. |
| Mastery (Khan Academy) | Objectives, prerequisites, hints, retries, mastery from evidence | Mastery is never inferred from a visit. Lesson complete and concept mastered are different states with different words. |
| Structure (edX) | Courses, levels, prerequisites, stated outcomes and capstones | Structure must not block exploration. Any lesson is reachable; prerequisites advise, they do not lock (the paywall is a separate concern). |
| Work in place (Codecademy, DataCamp) | Instructions beside the editor or canvas; run, see output and error in one view | Do not hide the error. Do not auto-fix the learner's code. |
| Rigor (MIT OCW) | Full derivations, citations, problem sets, open questions | Depth is reachable from every level; it is not flattened to match a beginner aesthetic. |

## 2. The progression, stage by stage

**Understand.** State the exact idea first ("Probability is the squared
magnitude of amplitude."), then the notation, then a figure, then an analogy
if one helps. One concept per step. End the section with a literal takeaway.
*Success signal:* the learner can restate the idea in the lesson's own
symbols.

**Explore.** Give the learner the model and one question about it. The
prediction comes before the controls (`PredictPrompt`), the check comes after
the steps, and nothing scores it. Every view of the state updates on the same
frame. *Success signal:* the learner can say what a control does to the
probabilities before they move it.

**Practice.** Short checks at the point of need (`SelfCheck`, `Trap`), with
feedback that names the misconception. The knowledge check at the end is the
one scored place; passing it (70%) completes a quiz-track lesson.
*Success signal:* correct answer plus a correct reason.

**Build.** Move the idea into a circuit, code or an experiment. Start from a
working example, then a scaffolded change, then an open task. Validators
check results, not text matches. *Success signal:* a working artefact the
learner wrote.

**Master.** Retrieval spaced over days (Daily Five ladder 1, 3, 7, 14, 30,
60 days) and assessed work (challenges, contests). A certificate is derived
from evidence and recomputed, never stored. *Success signal:* correct on two
separate days.

**Investigate.** Papers, derivations, reproductions and open questions.
Research lessons complete by reading to the end and have no quiz; studios
are open exploration with honest models and verified citations.
*Success signal:* the learner can reproduce a cited result or state why the
model differs.

**Adapting the sequence.** A stage is included only if it changes what the
learner can do. Typical shapes:

- Vocabulary lesson: Understand, Practice.
- Algorithm lesson: Understand, Explore, Practice, Build.
- Hardware chapter: Understand, Explore (lab with real device numbers), Practice.
- Research lesson: Understand, Explore, Investigate.
- Project: Build, with Understand as the brief.

## 3. Trade-offs and how to decide them

| Tension | Default | Switch when |
|---|---|---|
| Guidance vs freedom | Guided path on lessons and projects | The user is in a studio, sandbox, compiler or notebook |
| Density vs calm | Calm on reading surfaces (measure 68ch, one column) | Expert workspaces and labs, where comparison needs everything visible |
| Interaction vs reading | Reading, with interaction at the point it pays off | The concept is a relationship between variables (that wants a slider) |
| Beginner clarity vs rigor | Hide steps, never falsify | Never switch: rigor is not traded |
| Motivation vs focus | Quiet progress near the content | Never put motivation inside a lab or a quiz question |
| Speed vs certainty in feedback | Immediate for direct manipulation; deferred for scored answers | A run on real hardware: show queue state honestly |

## 4. Anti-patterns

- The **LMS shelf**: a grid of identical cards with progress bars and no
  answer to "what should I do now".
- The **SaaS dashboard**: stat tiles, sparklines and KPI rows about the
  learner instead of the next action for them.
- **Decorative science**: particles, glowing orbs, rotating spheres that are
  not bound to a state.
- **Gamified noise**: points for clicks, streak shame, confetti over text.
- **False simplification**: "the qubit is both 0 and 1", "measurement
  destroys the state" without qualification.
- **Hidden failure**: a sync or save that silently does nothing; an empty
  panel that could mean "nothing due" or "request failed".
- **Fake affordance**: a button that does nothing yet, a slider bound to a
  constant, a "coming soon" tab in a primary nav.

## 5. Decision rules

Use these in order when two options both look reasonable.

1. Does it change what the learner can do or understand? If no, cut it.
2. Is the primary task on this screen obvious within three seconds? If not,
   demote everything else.
3. Is every claim and every visual correct for the physics and the code? If
   not, it does not ship, however good it looks.
4. Can it be operated by keyboard and understood without colour or motion?
5. Does it reuse an existing token, component or pattern? If it adds a new
   one, the new one must be justified in writing near its definition.
6. Is it the least loud version that still works?
