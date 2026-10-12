# Assessment and Competition Improvement Plan

> **Status: the original plan predates the current contest implementation.**
> The repository now has a distinct server-managed contest flow in
> `backend/app/routes/contests.py`, `backend/app/routes/admin_contests.py`,
> and `backend/app/services/contests.py`, with schema in migrations `0009` and
> `0011` through `0013`. Contest sessions and official scoring are handled on
> the server. The client-scored practice/challenge flows described below still
> have weaker integrity guarantees and should not be used as high-stakes exams.
> Treat the recommendations below as a historical hardening plan for those
> practice flows, not as a statement that the app has no contest system.

## Goal

Improve the current assessment flow so it is fit for both:
- learning and practice, and
- real competition use with fairness, integrity, and control.

The current system is strong for educational assessment, but it is not yet robust enough for a serious competition environment because a large part of the grading currently happens on the client side.

---

## Current Findings

### 1. Client-side grading is the main risk
The current assessment flow accepts a score from the browser before it is stored.

Relevant files:
- `frontend/src/lib/assessment/tests.js`
- `frontend/src/lib/assessment/attempts.js`
- `backend/app/routes/assessment.py`
- `supabase/migrations/0007_assessment.sql`

This is acceptable for a learning app, but risky for a competition because:
- the browser can be modified,
- score values can be tampered with,
- the answer key is not protected on the server,
- the platform cannot guarantee the submission is trustworthy.

### 2. No competition state management
The app currently supports quick assessment pages, but not a competition flow with:
- time limits,
- start/end windows,
- attempt caps,
- randomized question sets,
- locked submission behavior,
- winner ranking,
- anti-cheat protections.

### 3. No server-side verification of correctness
The current system stores attempts but does not verify the official answer against a protected server-side definition.

This means the app cannot guarantee that:
- the same question set was used across participants,
- the score was computed honestly,
- a participant is not reusing or modifying their results.

### 4. Learning mode and competition mode are mixed together
The app currently presents assessment as a general feature, but a competition needs stricter rules than a learning environment.

The recommended approach is to separate:
- Practice / Learning Assessment
- Competition / Exam Assessment

These are not the same contract and should not share the same risk model.

---

## High-priority limitations

### Priority 1: integrity and trust
The biggest limitation is trust.

The system should not accept a score from the browser as the source of truth. Instead:
- the server should generate the official question set,
- the server should validate answers,
- the server should store the computed result,
- the client should only display the result after verification.

### Priority 2: competition controls
The assessment page is missing the core features a competition requires:
- countdown timer,
- automatic lock on submission,
- one-attempt enforcement or controlled retries,
- session-based attempts,
- randomization,
- result freeze after deadline,
- ranking / leaderboard.

### Priority 3: fairness and repeatability
A competition must guarantee that all users are evaluated on the same content and rules.

This requires:
- versioned tests,
- fixed evaluation logic,
- deterministic scoring,
- controlled question pools,
- anti-replay protection.

### Priority 4: anti-abuse protections
Competition systems should include:
- session tokens,
- start and end timestamps,
- one active session per user,
- lockout after submission,
- stale-attempt rejection,
- optional monitoring for duplicate submissions or suspicious activity.

---

## Recommended Improvement Plan

### A. Split the assessment product into two modes

#### 1. Learning mode
Keep the current experience for practice and revision.

Features:
- multiple questions,
- feedback after submission,
- explanations,
- no strict time pressure,
- score is useful for learning, not competition.

#### 2. Competition mode
Add a separate route or flow for real assessment.

Requirements:
- server-validated grading,
- timer and time lock,
- secure session token,
- limited attempts,
- question randomization,
- leaderboard integration,
- no review until final submit.

---

### B. Move all grading to the server
The grading logic should live in the backend, not in the loaded frontend bundle.

Server responsibilities:
- define official answer keys,
- validate each submitted answer,
- compute final score,
- reject invalid or stale attempts,
- store only the verified result.

The frontend should submit raw user answers and the server should return the computed score.

---

### C. Add contest session objects
Create a dedicated model such as:
- `contest_sessions`
- `contest_rounds`
- `assessment_sessions`

Each session should store:
- user id,
- contest id or test id,
- started_at,
- ended_at,
- status (active, submitted, timed_out, cancelled),
- final score,
- attempt count,
- question version.

This makes the evaluation traceable and fair.

---

### D. Add versioned assessments
Every assessment should have:
- version number,
- question set hash,
- answer key hash,
- published timestamp,
- active state.

This prevents a test from being silently changed mid-competition.

---

### E. Add randomization and fairness rules
Each user should receive:
- a randomized question order or a randomized subset,
- the same time rules,
- the same scoring formula,
- the same contest timing.

If you are running competitions, fairness matters more than convenience.

---

### F. Add anti-cheat and anti-abuse controls
Recommended minimum protections:
- one active session per user,
- lock submission after timeout,
- reject duplicate sessions,
- reject stale tokens,
- log attempts and metadata,
- allow only one final submission,
- optionally use browser/session fingerprinting for trust enhancement.

---

### G. Add leaderboard and summary logic
Competition results need more than raw score.

Add:
- rank order,
- total time used,
- accuracy,
- difficulty weighting if used,
- pass/fail classification,
- filtered contest history.

---

## Suggested database model additions

### assessment_sessions
- id
- user_id
- assessment_id
- test_version
- started_at
- ended_at
- submitted_at
- status
- score
- total
- created_at

### assessment_session_answers
- id
- session_id
- question_id
- selected_answer
- is_correct
- submitted_at

### contests
- id
- name
- description
- starts_at
- ends_at
- status
- rules
- allowed_attempts

### contest_participants
- id
- contest_id
- user_id
- status
- score
- final_rank

---

## Suggested UX improvements

### For competition pages
- countdown timer on top
- “Submit now” confirmation modal
- question navigation sidebar
- answered / unanswered / flagged state
- progress percentage
- no tab switching warning
- final results summary screen

### For fairness
- all users see the same total question count,
- same time limit,
- same pass mark,
- same visible instructions.

---

## Recommended rollout order

### Phase 1: Secure the current assessment flow
- add server-side validation,
- store canonical results,
- keep a separate learning track,
- protect the answer key.

### Phase 2: Add competition sessions
- time lock,
- start/end windows,
- session tracking,
- attempt limits.

### Phase 3: Add leaderboard and fairness controls
- randomized question sets,
- stable versions,
- rank and summary pages.

### Phase 4: Anti-abuse and reporting
- duplicate attempt rejection,
- suspicious activity logs,
- admin monitoring,
- contest analytics.

---

## Final recommendation

The current assessment system is good for practice and educational evaluation, but it should not be treated as a secure competition system until the grading and session model are moved behind the server.

For a competition, the most important change is:

Server-side grading + contest session control + fair randomized question rules.

That is the minimum foundation for a trustworthy competition experience.

---

## Short summary

### Current state
- good for learning,
- not robust enough for a fair competition,
- vulnerable to client-side score tampering,
- missing contest lifecycle controls.

### Needed improvements
- server-side scoring,
- timed competition sessions,
- anti-cheat protections,
- versioned question sets,
- leaderboard and fairness rules,
- separated practice vs contest flows.

---

## Next step

The next practical step is to design the exact contest schema and API contract for:
1. test creation,
2. session start,
3. answer submission,
4. scoring,
5. final ranking.

If needed, this can be converted into a full implementation plan with files, database tables, and backend route definitions.
