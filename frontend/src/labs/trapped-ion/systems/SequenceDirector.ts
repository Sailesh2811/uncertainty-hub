import { exploration } from "./ExplorationStore";
import { narrator } from "./narration";
import { sequence as findSequence, type Sequence, type Step } from "@lab-ti/data/sequences";
import { graph } from "./graph";
import type { MachineController } from "./MachineController";
import type { StageId } from "@lab-ti/data/schema";
import { stageRoute } from "@lab-ti/data/stages";

/**
 * Plays a guided sequence.
 *
 * The guided tour, "follow a gate" and the scale descent are all the same
 * shape (an ordered list of: be in this stage, frame this component, isolate
 * it, say this), so they share one player rather than each getting bespoke
 * code. Adding a new guided experience is a data file.
 *
 * The director is responsible for one subtle thing: a step may name a stage
 * the user is not currently in, and getting there must happen through the
 * normal descend/ascend transitions so the continuity is preserved. It never
 * jumps stages directly.
 */
export class SequenceDirector {
  private active: Sequence | null = null;
  private index = 0;
  private running = false;
  /** Incremented on every navigation so a slow transition cannot land late. */
  private token = 0;

  // Autoplay. The dwell clock runs only once a step has arrived (stage
  // reached, camera landed), so a long descent never eats a step's reading
  // time, and it pauses with its remaining time intact.
  private playing = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dwellStarted = 0;
  private dwellRemaining = 0;

  constructor(private controller: MachineController) {
    // Grabbing the model is taking the wheel: the tour waits for you.
    controller.viewer.controls.addEventListener("start", this.onUserGrab);
  }

  private onUserGrab = () => {
    if (this.playing) this.pause();
  };

  get isPlaying() {
    return this.playing;
  }

  /** Starts advancing on its own from the current step. */
  play() {
    if (!this.active) return;
    if (this.index >= this.active.steps.length - 1 && !this.running && this.dwellRemaining <= 0) {
      // At the end: play from the top.
      this.playing = true;
      exploration.set({ autoplay: true });
      void this.goTo(0);
      return;
    }
    this.playing = true;
    exploration.set({ autoplay: true });
    if (this.running) return; // apply() will start the dwell when it lands
    if (this.dwellRemaining > 0) this.resumeDwell();
    else this.beginDwell();
  }

  pause() {
    this.playing = false;
    narrator.pause();
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
      this.dwellRemaining = Math.max(0, this.dwellRemaining - (performance.now() - this.dwellStarted));
    }
    this.controller.viewer.setDrift(false);
    exploration.set({ autoplay: false, dwelling: false });
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  /** How long a step stays on screen: time to read it, plus the camera move. */
  private dwellFor(step: Step): number {
    // A step that is read aloud stays for as long as the reading takes,
    // with a breath after the last word.
    const spoken = this.active ? narrator.duration(this.active.id, step) : 0;
    if (spoken) return Math.max(spoken + 900, step.dwellMs ?? 0);
    if (step.dwellMs) return step.dwellMs;
    const words = `${step.title} ${step.body}`.split(/\s+/).length;
    return Math.min(17000, Math.max(7500, 2600 + words * 270));
  }

  private clearDwell() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.dwellRemaining = 0;
    narrator.stop();
    this.controller.viewer.setDrift(false);
    exploration.set({ dwelling: false });
  }

  private beginDwell() {
    const step = this.step;
    if (!step || !this.playing) return;
    const dwell = this.dwellFor(step);
    this.dwellRemaining = dwell;
    exploration.set({ dwellMs: dwell, dwellEpoch: exploration.get().dwellEpoch + 1 });
    if (this.active) narrator.speak(this.active.id, step);
    this.resumeDwell();
  }

  private resumeDwell() {
    this.dwellStarted = performance.now();
    narrator.resume();
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.advance(), this.dwellRemaining);
    this.controller.viewer.setDrift(true);
    exploration.set({ dwelling: true });
  }

  private async advance() {
    this.timer = null;
    this.dwellRemaining = 0;
    if (!this.active || !this.playing) return;
    if (this.index >= this.active.steps.length - 1) {
      // The end of the journey: stop, and leave the last step on screen.
      this.pause();
      return;
    }
    await this.next();
  }

  get current(): Sequence | null {
    return this.active;
  }

  get step(): Step | null {
    return this.active?.steps[this.index] ?? null;
  }

  get position() {
    return { index: this.index, total: this.active?.steps.length ?? 0 };
  }

  async start(id: string, options: { autoplay?: boolean } = {}) {
    const found = findSequence(id);
    if (!found) return false;
    this.clearDwell();
    this.active = found;
    this.index = 0;
    this.playing = Boolean(options.autoplay);
    exploration.set({ autoplay: this.playing });
    exploration.set({ sequenceId: found.id, sequenceStep: 0 });
    await this.apply();
    return true;
  }

  stop() {
    this.token += 1;
    this.pause();
    this.clearDwell();
    this.active = null;
    this.running = false;
    this.index = 0;
    exploration.set({ sequenceId: null, sequenceStep: 0 });
    this.controller.showSignal(null);
    this.controller.lightLasers(null);
    exploration.set({ simTab: null });
    this.controller.clearSelection();
  }

  async next() {
    if (!this.active) return false;
    if (this.index >= this.active.steps.length - 1) return false;
    this.index += 1;
    return this.apply();
  }

  async previous() {
    if (!this.active || this.index === 0) return false;
    this.index -= 1;
    return this.apply();
  }

  async goTo(index: number) {
    if (!this.active) return false;
    const clamped = Math.max(0, Math.min(index, this.active.steps.length - 1));
    if (clamped === this.index) return false;
    this.index = clamped;
    return this.apply();
  }

  /** Applies the current step: reach its stage, then frame and isolate. */
  private async apply(): Promise<boolean> {
    const step = this.step;
    if (!step) return false;
    const token = ++this.token;
    this.running = true;
    this.clearDwell();
    exploration.set({ sequenceStep: this.index });

    if (step.stage) {
      const reached = await this.reachStage(step.stage, token);
      if (!reached || token !== this.token) return false;
    }

    if (step.trapForm && step.trapForm !== exploration.get().trapForm) await this.controller.setTrapForm(step.trapForm);
    // The text and the computation share the screen: a step may open a
    // simulation tab and light the beams it is about.
    exploration.set({ simTab: step.sim ?? null });
    this.controller.lightLasers(step.beams ?? null);
    if (step.explode !== undefined) this.controller.setExplode(step.explode);

    // The route is resolved against the parts currently mounted, so it has to
    // be raised after any stage change, not before.
    const routeShown = this.controller.showSignal(step.signalSegment ?? null);

    if (step.component && graph.byId.has(step.component)) {
      // With a route on screen, select the component for its panel and its
      // highlight, but let the camera frame the journey rather than the part.
      // A step with a named view frames that instead.
      this.controller.select(step.component, { fly: !routeShown && !step.view, duration: 1.5 });
      if (step.isolate?.length) this.controller.isolateOnly(step.isolate);
    } else {
      this.controller.clearSelection();
    }
    if (step.view && !routeShown) this.controller.flyToView(step.view);
    else if (routeShown) this.controller.frameSignal();

    this.running = false;
    // Let the camera land before the reading time starts.
    if (this.playing) {
      this.timer = setTimeout(() => {
        if (token === this.token) this.beginDwell();
      }, 1500);
    } else if (this.active) {
      // Stepping by hand: the step is read as soon as it is on screen.
      narrator.speak(this.active.id, step);
    }
    return true;
  }

  dispose() {
    this.stop();
    this.controller.viewer.controls.removeEventListener("start", this.onUserGrab);
  }

  /**
   * Walks the scale ladder to `target`, one rung at a time in whichever
   * direction is needed. Stage changes clear the selection, which is why the
   * step's framing is applied only after arrival.
   */
  private async reachStage(target: StageId, token: number): Promise<boolean> {
    let guard = 0;
    // Room for the longest crossing on the tree: out of the atom, up to the
    // lab and back down into the multi-zone chip is eight rungs.
    while (this.controller.stages.current !== target && guard < 14) {
      guard += 1;
      if (token !== this.token) return false;
      // The ladder branches, so "further down the list" is not a direction.
      // Climb to the rung the two journeys have in common, then descend the
      // target's own chain — one rung at a time, so every match cut plays.
      const route = stageRoute(this.controller.stages.current ?? "lab", target);
      const next = route.ascend > 0 ? null : route.descend[0];
      const ok =
        route.ascend > 0
          ? await this.controller.stages.ascend()
          : next
            ? await this.controller.stages.descend(next)
            : false;
      if (!ok) return false;
    }
    return this.controller.stages.current === target;
  }

  get isBusy() {
    return this.running;
  }
}
