import { clipHash, clipKey, spokenForm } from "./narrationText";

/**
 * The voice that reads a guided sequence aloud.
 *
 * Each step of each sequence has one pre-recorded clip (made by
 * `npm run narration`, see scripts/narration). The director asks for a step's
 * clip when the step arrives, and holds the step on screen for as long as the
 * clip runs. Nothing here is required for a tour to work: a step with no
 * clip, a clip whose words no longer match the caption, a browser that
 * refuses to play sound, and a reader who has switched the voice off all end
 * the same way, with the caption shown and timed for reading as before.
 */

export type ClipInfo = { hash: string; ms: number };
export type Manifest = { voice: string; speed: number; clips: Record<string, ClipInfo> };
type Spoken = { title: string; body: string };

const STORAGE_KEY = "qcb-lab-voice";

function readPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export class Narrator {
  private audio: HTMLAudioElement | null = null;
  private currentKey: string | null = null;
  private enabled = readPreference();
  private listeners = new Set<() => void>();
  /** Clips already checked against their caption: key -> usable. */
  private checked = new Map<string, boolean>();
  private urls: Record<string, string>;

  /**
   * @param manifest what `npm run narration` wrote beside the clips
   * @param files    the clips as the bundler resolved them: path -> URL
   */
  constructor(
    private manifest: Manifest,
    files: Record<string, string>,
  ) {
    this.urls = Object.fromEntries(
      Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1).replace(/\.mp3$/, ""), url]),
    );
  }

  /** The step's clip, if there is one and it was spoken from these words. */
  private clip(sequenceId: string, step: Spoken & { id: string }) {
    const key = clipKey(sequenceId, step.id);
    const info = this.manifest.clips[key];
    const url = this.urls[key];
    if (!info || !url) return null;
    let usable = this.checked.get(key);
    if (usable === undefined) {
      usable = info.hash === clipHash(spokenForm(step.title, step.body));
      this.checked.set(key, usable);
    }
    return usable ? { key, url, ms: info.ms } : null;
  }

  /** True when any step of the sequence can be read aloud. */
  has(sequenceId: string, steps: (Spoken & { id: string })[]): boolean {
    return steps.some((step) => this.clip(sequenceId, step));
  }

  /** How long the step takes to say, in ms; 0 when it will not be spoken. */
  duration(sequenceId: string, step: Spoken & { id: string }): number {
    if (!this.enabled) return 0;
    return this.clip(sequenceId, step)?.ms ?? 0;
  }

  /**
   * Reads the step. Asking again for the step already being read (playing or
   * paused part way) carries on from where it is.
   */
  speak(sequenceId: string, step: Spoken & { id: string }) {
    if (!this.enabled) return;
    const clip = this.clip(sequenceId, step);
    if (!clip) {
      this.stop();
      return;
    }
    if (this.audio && this.currentKey === clip.key && !this.audio.ended) {
      this.resume();
      return;
    }
    this.stop();
    const audio = new Audio(clip.url);
    audio.preload = "auto";
    this.audio = audio;
    this.currentKey = clip.key;
    this.start(audio);
  }

  private start(audio: HTMLAudioElement) {
    // A browser may refuse sound it was not asked for by a click (a tour
    // opened from a link). The caption is still there, so say nothing.
    void audio.play().catch(() => {});
  }

  pause() {
    this.audio?.pause();
  }

  resume() {
    if (!this.enabled || !this.audio || this.audio.ended || !this.audio.paused) return;
    this.start(this.audio);
  }

  stop() {
    if (!this.audio) return;
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio = null;
    this.currentKey = null;
  }

  get on() {
    return this.enabled;
  }

  setOn(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    if (!on) this.stop();
    try {
      window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
    } catch {
      // Private mode or blocked storage: the choice lasts for this visit.
    }
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}
