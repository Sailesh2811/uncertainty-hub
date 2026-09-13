// Grading for the 'explain' question type: free-text answers checked against
// a set of concepts the answer should touch on, not against one exact string.
//
// Each concept carries a few regex patterns (any synonym phrasing counts) so a
// correct explanation in the student's own words is not marked wrong for not
// using the textbook's exact words. This is intentionally coarse — it cannot
// tell a well-reasoned sentence from a lucky keyword — so it is used to check
// coverage of ideas, not to grade prose quality. Shared between grading.js
// (the pass/fail verdict) and ExplainQuestion.jsx (the live checklist a
// student sees while typing, before they submit anything).

export function matchedConcepts(item, text) {
  const normalized = String(text || '').toLowerCase()
  const matched = new Set()
  for (const concept of item.concepts || []) {
    const hit = (concept.patterns || []).some(p => new RegExp(p, 'i').test(normalized))
    if (hit) matched.add(concept.id)
  }
  return matched
}

/** `{ matched, matchedCount, total, min, answered, passed }` for one explain answer. */
export function gradeExplain(item, text) {
  const matched = matchedConcepts(item, text)
  const total = (item.concepts || []).length
  const min = item.minConcepts ?? Math.max(1, Math.ceil(total * 0.6))
  const wordCount = String(text || '').trim() ? String(text).trim().split(/\s+/).length : 0
  // A handful of words is not an attempt at an explanation — this keeps a
  // stray keyword from counting as "answered" the way a blank mcq would not.
  const answered = wordCount >= 8
  return { matched, matchedCount: matched.size, total, min, answered, passed: answered && matched.size >= min }
}
