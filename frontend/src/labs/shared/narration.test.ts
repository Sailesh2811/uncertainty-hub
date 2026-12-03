import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Narrator, type Manifest } from "./narration";
import { clipHash, clipKey, spokenForm, VOICE } from "./narrationText";
import { SEQUENCES as SC } from "../superconducting/data/sequences";
import { SEQUENCES as TI } from "../trapped-ion/data/sequences";
import { SEQUENCES as NA } from "../neutral-atom/data/sequences";

const here = dirname(fileURLToPath(import.meta.url));
const LABS = { superconducting: SC, "trapped-ion": TI, "neutral-atom": NA } as const;

describe("the spoken form of a caption", () => {
  const body = (text: string) => spokenForm("Title", text).slice("Title. ".length);

  it("reads units as words, singular when the measure describes a noun", () => {
    expect(body("held at about 50 K and 4 K.")).toBe("held at about 50 kelvin and 4 kelvin.");
    expect(body("down to 10 mK, at 1e-11 mbar.")).toBe("down to 10 millikelvin, at ten to the minus 11 millibar.");
    expect(body("780 nm to cool, and the 355 nm light.")).toBe("780 nanometers to cool, and the 355 nanometer light.");
    expect(body("fast, 240 m/s on average, 99.9% of the time.")).toBe(
      "fast, 240 meters per second on average, 99.9 percent of the time.",
    );
  });

  it("reads notation the way it is said", () => {
    expect(body("resonant with 0→1 but not 1→2.")).toBe("resonant with 0 to 1 but not 1 to 2.");
    expect(body("from F=2 to F'=2, into mF=0.")).toBe("from F equals 2 to F prime equals 2, into m F equals 0.");
    expect(body("the T² law, a π pulse, the 70S level.")).toBe("the T squared law, a pi pulse, the 70 S level.");
    expect(body("Helium-3 in helium-4, the helium-3-poor end.")).toBe("Helium 3 in helium 4, the helium 3 poor end.");
  });

  it("turns a scale heading into a sentence", () => {
    expect(spokenForm("The junction · ~100 nm · ×15 000 000", "Thin.")).toBe(
      "The junction, about 100 nanometers, magnified 15000000 times. Thin.",
    );
    expect(spokenForm("Why it works at all?", "Because.")).toBe("Why it works at all? Because.");
  });

  it("spells out how the words the voice gets wrong are said", () => {
    expect(body("A MOT, the MOT's field and two transmons.")).toBe(
      "A [MOT](/mˈɑt/), the [MOT's](/mˈɑts/) field and two [transmons](/tɹˈænzmɑnz/).",
    );
  });

  it("leaves no symbol behind that the voice would skip or spell", () => {
    for (const [lab, sequences] of Object.entries(LABS)) {
      for (const seq of Object.values(sequences)) {
        for (const step of seq.steps) {
          const said = spokenForm(step.title, step.body).replace(/\[[^\]]+\]\(\/[^)]+\/\)/g, "word");
          expect(said, `${lab} ${seq.id} ${step.id}`).not.toMatch(/[~×→·²³µπ=_%]|\d[eE]-\d|\d ?(nm|mK|K|mbar|[GMk]Hz|mm|cm|m)(?![A-Za-z])|\w\(/);
        }
      }
    }
  });

  it("fingerprints the words and the voice", () => {
    expect(clipHash("one")).toMatch(/^[0-9a-f]{8}$/);
    expect(clipHash("one")).toBe(clipHash("one"));
    expect(clipHash("one")).not.toBe(clipHash("two"));
  });
});

// The clips are binary files beside a manifest; this holds the two together.
// Whether a clip is still current for its caption is not held here, because a
// caption can be edited on a machine with no voice installed: the lab plays
// only clips whose fingerprint matches, and `npm run narration -- --check`
// lists the steps that have fallen silent.
describe.each(Object.entries(LABS))("the %s lab's clips", (lab, sequences) => {
  const dir = join(here, "..", lab, "narration");
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf-8")) as Manifest;
  const stepKeys = Object.values(sequences).flatMap((seq) => seq.steps.map((step) => clipKey(seq.id, step.id)));

  it("names every clip after one step, once", () => {
    expect(new Set(stepKeys).size).toBe(stepKeys.length);
    for (const key of Object.keys(manifest.clips)) expect(stepKeys, key).toContain(key);
  });

  it("has a file for every manifest entry and no file without one", () => {
    const files = readdirSync(dir).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4));
    expect(files.sort()).toEqual(Object.keys(manifest.clips).sort());
    for (const key of Object.keys(manifest.clips)) expect(existsSync(join(dir, `${key}.mp3`))).toBe(true);
  });

  it("records a plausible length and the voice that spoke", () => {
    expect(manifest.voice).toBe(VOICE);
    for (const [key, clip] of Object.entries(manifest.clips)) {
      expect(clip.hash, key).toMatch(/^[0-9a-f]{8}$/);
      expect(clip.ms, key).toBeGreaterThan(1500);
      expect(clip.ms, key).toBeLessThan(45000);
    }
  });
});

describe("the narrator", () => {
  const step = { id: "01", title: "Meet the machine", body: "It is cold." };
  const fresh = clipHash(spokenForm(step.title, step.body));
  const files = { "../narration/tour-01.mp3": "/assets/tour-01.abc.mp3" };
  const manifest = (hash: string): Manifest => ({ voice: VOICE, speed: 1, clips: { "tour-01": { hash, ms: 4000 } } });

  class FakeAudio {
    static made: FakeAudio[] = [];
    paused = true;
    ended = false;
    preload = "";
    constructor(public src: string) {
      FakeAudio.made.push(this);
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {}
  }
  const install = () => {
    FakeAudio.made = [];
    vi.stubGlobal("Audio", FakeAudio);
  };
  afterEach(() => vi.unstubAllGlobals());

  it("reads a step whose clip was spoken from the caption on screen", () => {
    install();
    const narrator = new Narrator(manifest(fresh), files);
    expect(narrator.has("tour", [step])).toBe(true);
    expect(narrator.duration("tour", step)).toBe(4000);
    narrator.speak("tour", step);
    expect(FakeAudio.made.map((a) => a.src)).toEqual(["/assets/tour-01.abc.mp3"]);
    expect(FakeAudio.made[0].paused).toBe(false);
  });

  it("stays silent when the caption has changed since the clip was made", () => {
    install();
    const narrator = new Narrator(manifest("00000000"), files);
    expect(narrator.has("tour", [step])).toBe(false);
    expect(narrator.duration("tour", step)).toBe(0);
    narrator.speak("tour", step);
    expect(FakeAudio.made).toHaveLength(0);
  });

  it("carries on with a paused clip instead of starting it again", () => {
    install();
    const narrator = new Narrator(manifest(fresh), files);
    narrator.speak("tour", step);
    narrator.pause();
    expect(FakeAudio.made[0].paused).toBe(true);
    narrator.speak("tour", step);
    expect(FakeAudio.made).toHaveLength(1);
    expect(FakeAudio.made[0].paused).toBe(false);
  });

  it("can be switched off, which stops the reading and the longer dwell", () => {
    install();
    const narrator = new Narrator(manifest(fresh), files);
    const heard = vi.fn();
    narrator.subscribe(heard);
    narrator.speak("tour", step);
    narrator.setOn(false);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(FakeAudio.made[0].paused).toBe(true);
    expect(narrator.duration("tour", step)).toBe(0);
    narrator.speak("tour", step);
    expect(FakeAudio.made).toHaveLength(1);
  });
});
