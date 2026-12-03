/**
 * What the narrator is given to read for one tour step.
 *
 * A step's caption is written for the eye: "50 K", "1e-11 mbar", "F'=2",
 * "The chip · ~8 mm · ×150". Read aloud as written, a text-to-speech voice
 * spells those out or skips them, so the caption is turned into its spoken
 * form here, in one place. Both the generator (scripts/narration) and the lab
 * at run time call this: the generator to know what to say, the lab to check
 * that the clip it holds was spoken from the words now on screen. A caption
 * edited after its clip was made no longer matches, and the step is then
 * shown without a voice until `npm run narration` is run again; the voice
 * never says something the screen does not.
 *
 * Plain TypeScript with no imports, so the generator can load it in Node.
 */

/** The narrator. Changing either value makes every clip stale. */
export const VOICE = "am_michael";
export const SPEED = 1.0;

type Unit = [symbol: string, one: string, many: string];

// Longest symbols first, so "mK" is not read as "m" and "m/s" not as "m".
const UNITS: Unit[] = [
  ["mbar", "millibar", "millibar"],
  ["m/s", "meter per second", "meters per second"],
  ["GHz", "gigahertz", "gigahertz"],
  ["MHz", "megahertz", "megahertz"],
  ["kHz", "kilohertz", "kilohertz"],
  ["mK", "millikelvin", "millikelvin"],
  ["nm", "nanometer", "nanometers"],
  ["µm", "micrometer", "micrometers"],
  ["mm", "millimeter", "millimeters"],
  ["cm", "centimeter", "centimeters"],
  ["K", "kelvin", "kelvin"],
  ["m", "meter", "meters"],
  ["%", "percent", "percent"],
];

// Words that follow a measure without being described by it.
const AFTER_A_MEASURE = new Set(
  "to and or for with in on at of from by away apart deep wide long tall high thick across are is it when which so the a".split(" "),
);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const UNIT_PATTERN = new RegExp(`(\\d[\\d.]*) ?(${UNITS.map((u) => escape(u[0])).join("|")})(?![A-Za-z])`, "g");

// Formulae, said the way a lecturer would say them.
const PHRASES: [string, string][] = [
  [
    "N(t) = N_ss (1 minus exp(minus t over tau))",
    "N of t equals N steady state, times one minus e to the minus t over tau",
  ],
  ["(1 minus exp(minus 2 mu)) over 2", "one minus e to the minus 2 mu, all over 2"],
];

// Words the voice gets wrong, with how they are said (Kokoro's phoneme
// alphabet, the one the generator prints for every clip). Abbreviations that
// are said letter by letter (RF, FPGA, AOD, CZ) need no entry.
// Each pattern ends in a group for a plural or possessive ending, said "z".
const PRONOUNCE: [RegExp, string][] = [
  [/\bMOT('s|s)?(?![A-Za-z])/g, "mˈɑt"],
  [/\bHEMT('s|s)?(?![A-Za-z])/g, "hˈɛmt"],
  [/\bsCMOS()(?![A-Za-z])/g, "ˌɛs sˈimɑs"],
  [/\b[Tt]ransmon('s|s)?(?![A-Za-z])/g, "tɹˈænzmɑn"],
  [/\b[Nn]anometre(s)?(?![A-Za-z])/g, "nˈænəmˌiTəɹ"],
  [/\b[Uu]ltrastable()(?![A-Za-z])/g, "ˌʌltɹəstˈAbᵊl"],
  [/\b[Ss]uperposition(s)?(?![A-Za-z])/g, "sˌupəɹpəzˈɪʃən"],
];

function say(text: string): string {
  let out = text;
  for (const [written, spoken] of PHRASES) out = out.split(written).join(spoken);
  // "15 000 000" is one number.
  while (/\d \d{3}(?!\d)/.test(out)) out = out.replace(/(\d) (\d{3})(?!\d)/, "$1$2");
  out = out
    .replace(/1e-(\d+)/g, "ten to the minus $1")
    .replace(/(\d)→(\d)/g, "$1 to $2")
    .replace(/~(\d)/g, "about $1")
    .replace(/×(\d+)/g, "magnified $1 times")
    .replace(/T²/g, "T squared")
    .replace(/\bF'=(\d)/g, "F prime equals $1")
    .replace(/\bmF=(\d)/g, "m F equals $1")
    .replace(/\bF=(\d)/g, "F equals $1")
    .replace(/\b(\d+)S\b/g, "$1 S")
    .replace(/\bD1\b/g, "D 1")
    .replace(/\b2D\b/g, "two D")
    .replace(/\b50:50\b/g, "fifty fifty")
    .replace(/π/g, "pi")
    .replace(/\b([Hh])elium-(\d)(-?)/g, (_m, h: string, n: string, dash: string) => `${h}elium ${n}${dash ? " " : ""}`)
    .replace(UNIT_PATTERN, (match, number: string, symbol: string, offset: number, whole: string) => {
      const unit = UNITS.find((u) => u[0] === symbol)!;
      // "the 355 nm light" is said "355 nanometer light": a measure used as
      // an adjective stays singular. It is one when a plain word follows it
      // that is not a joining word ("780 nm to cool", "850 nm and ...").
      const next = /^ ([a-z]+)/.exec(whole.slice(offset + match.length))?.[1];
      const adjective = next !== undefined && !AFTER_A_MEASURE.has(next);
      return `${number} ${number === "1" || adjective ? unit[1] : unit[2]}`;
    });
  for (const [word, phonemes] of PRONOUNCE) {
    out = out.replace(word, (match: string, ending?: string) => {
      // "MOT's" after a t is said with an s, the rest with a z.
      const tail = ending ? (phonemes.endsWith("t") ? "s" : "z") : "";
      return `[${match}](/${phonemes}${tail}/)`;
    });
  }
  return out;
}

/** The caption as it is read aloud: the heading, a pause, then the body. */
export function spokenForm(title: string, body: string): string {
  const heading = say(title.split(" · ").join(", ")).trim();
  const stop = /[.!?]$/.test(heading) ? "" : ".";
  return `${heading}${stop} ${say(body).trim()}`;
}

/** The file name (without extension) of one step's clip. */
export function clipKey(sequenceId: string, stepId: string): string {
  return `${sequenceId}-${stepId}`;
}

/**
 * A short fingerprint of what was spoken and by whom (FNV-1a, 32 bit, over
 * UTF-16 code units). Not a security hash: it only has to notice an edit.
 */
export function clipHash(spoken: string): string {
  const text = `${VOICE}|${SPEED}|${spoken}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
