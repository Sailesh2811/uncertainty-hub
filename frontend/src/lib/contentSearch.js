/**
 * Matching for the content filters on Learn, Projects and Assessment.
 *
 * One matcher for all three so "grover" behaves the same wherever it is
 * typed. The rules are deliberately forgiving, because a reader hunting for
 * a lesson types what they remember, not what the roster calls it:
 *
 *   - case and accents are ignored
 *   - punctuation is a separator, so "deutsch-jozsa" finds "Deutsch Jozsa"
 *     and "grovers" finds "Grover's"
 *   - words are ANDed and matched as prefixes of any word in the haystack,
 *     so "quant tele" finds "Quantum Teleportation" but "teleport bell"
 *     finds neither on its own
 *
 * Prefix rather than substring: substring matching makes short queries
 * useless ("qu" hits every lesson through "quantum"), while prefix on word
 * boundaries is what makes two or three typed letters already narrow.
 */

/** Lowercase, strip accents, reduce punctuation to spaces. */
export function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // Apostrophes are deleted rather than spaced, so "Grover's" becomes one
    // word and a reader typing "grovers" still finds it. Spacing it instead
    // splits the title into "grover" + "s", which that query never matches.
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Split a query into the words every candidate has to satisfy. */
export function tokenize(query) {
  const text = normalize(query)
  return text ? text.split(' ') : []
}

/**
 * True when every token prefixes some word of the joined fields. An empty
 * token list matches everything, so an empty box filters nothing.
 */
export function matches(tokens, ...fields) {
  if (!tokens.length) return true
  const words = normalize(fields.filter(Boolean).join(' ')).split(' ')
  return tokens.every((token) => words.some((word) => word.startsWith(token)))
}

/**
 * "3 lessons" / "1 lesson" / "Nothing found". Built here rather than at each
 * call site so the three pages cannot drift on how they count.
 */
export function resultLabel(count, singular, plural = `${singular}s`) {
  if (count === 0) return 'Nothing found'
  return `${count} ${count === 1 ? singular : plural}`
}
