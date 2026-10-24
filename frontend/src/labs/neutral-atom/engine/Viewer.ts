import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RenderScheduler } from "./RenderScheduler";
import { PartRegistry } from "./PartRegistry";
import { HotspotLayer, type HotspotSpec } from "./HotspotLayer";
import { SceneEnvironment } from "./SceneEnvironment";
import { onLabThemeChange, sceneColors } from "../../shared/labTheme";
import { ChromeRects, placeCallout, type Placement } from "../../shared/calloutPlacement";
import { ViewInsets, sideInsets, type Insets } from "../../shared/viewInsets";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { quality } from "@lab-na/systems/quality";

export type ViewerCallbacks = {
  onHover?: (id: string | null, kind: "part" | "hotspot" | null) => void;
  onSelect?: (id: string | null, kind: "part" | "hotspot" | null) => void;
  /** An instanced part was clicked: the component id and which instance (for example, which atom). */
  onInstance?: (id: string, instance: number) => void;
  /** Escape pressed with the canvas focused: clear and return to the establishing view. */
  onEscape?: () => void;
  /** Authoring probe: a point on a part's surface, in that part's local space. */
  onAuthorPoint?: (partId: string, local: [number, number, number]) => void;
};

const HOTSPOT_PIXELS = 34;
const DEFAULT_FOV = 36;

/** Anything that wants a frame tick. Returns true once it has come to rest. */
export type Animator = { update: (delta: number) => boolean };

/**
 * The scene host: renderer, camera, controls, input routing and the
 * render-on-demand loop. Everything expressive — camera choreography,
 * highlighting, exploding, stage descent — lives in its own controller and
 * talks to the viewer through `scheduler`, `registry` and `camera`.
 *
 * The loop, the visibility gating and the teardown discipline follow the
 * Anatomy reference closely; they were the strongest part of it.
 */
const ORBIT_SPEED = 0.45;
/** Slow enough to read over: about a sixth of a turn in a ten-second step. */
const DRIFT_SPEED = 0.28;

export class Viewer {
  readonly scheduler = new RenderScheduler();
  readonly registry = new PartRegistry();
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(DEFAULT_FOV, 1, 0.05, 400);
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  readonly hotspots: HotspotLayer;
  readonly environment: SceneEnvironment;

  private container: HTMLElement;
  private callbacks: ViewerCallbacks;
  private lastFrameTime = performance.now();
  private frame = 0;
  private disposed = false;
  private stopTheme: () => void = () => {};

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;
  private width = 1;
  private height = 1;
  private isVisible = true;
  private isPageVisible = true;

  /**
   * Per-frame animators, ticked here so they share the render-on-demand loop.
   *
   * Registered by the controller rather than constructed here, because the
   * viewer has no business knowing what a signal pulse or a phase boundary is.
   * Each reports whether it has settled; the loop keeps drawing while any one
   * of them has not.
   */
  private animators = new Set<Animator>();

  private selectedId: string | null = null;
  private selectedInstance: number | null = null;
  /** A slow orbit during an auto-playing tour, allowed even with a selection. */
  private driftWanted = false;
  private hoveredId: string | null = null;
  private hoverProbe: { x: number; y: number } | null = null;
  private pointerId: number | null = null;
  private pointerStart = { x: 0, y: 0 };
  private dragged = false;
  private coarsePointer = false;

  private autoRotateWanted = true;
  private interactionUntil = 0;
  private authoring = false;
  private calloutEl: HTMLElement | null = null;
  /** The panels a callout must keep clear of, read at most four times a second. */
  private chrome = new ChromeRects(
    () => this.container.closest<HTMLElement>(".app"),
    () => this.container.getBoundingClientRect(),
    () => {
      this.updateSideInsets();
      this.positionCallout();
    },
  );
  /** Where the docked panels leave the canvas free; see shared/viewInsets. */
  private insets = new ViewInsets();
  private calloutId: string | null = null;

  constructor(container: HTMLElement, callbacks: ViewerCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const tier = quality();

    this.renderer = new THREE.WebGLRenderer({
      antialias: tier.antialias,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });
    // Decided once, from the quality tier. The scene is light enough that
    // adapting resolution to frame time costs more stability than it buys.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.pixelRatioCap));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Khronos PBR Neutral rather than ACES. ACES is a film look: it desaturates
    // bright warm values toward white, which turned the cream ground grey and
    // pulled the gold plating toward straw. Neutral leaves in-gamut colour
    // alone and only compresses genuine highlights — which is what product
    // visualisation on a light ground actually needs.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    // Slightly under 1: the environment is already bright, and over-exposing
    // it flattens the metals into white shapes.
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.setClearColor(sceneColors().ground, 1);
    // Real shadow maps would render the whole assembly a second time each
    // frame; a baked contact shadow reads the same at this scale.
    this.renderer.shadowMap.enabled = false;
    this.renderer.localClippingEnabled = true;

    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-label", "Interactive 3D model of a neutral atom quantum computer");
    canvas.setAttribute("role", "application");
    // The App keeps a sentence about the current view and selection in this
    // element, so the canvas is described by what it shows, not only named.
    canvas.setAttribute("aria-describedby", "lab-scene-description");
    canvas.tabIndex = 0;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    container.appendChild(canvas);

    this.camera.position.set(0, 1.6, 9);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.7;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 0.4;
    this.controls.maxDistance = 40;
    this.controls.autoRotateSpeed = ORBIT_SPEED;
    this.controls.target.set(0, 0, 0);

    this.environment = new SceneEnvironment(this.scene, this.renderer);
    this.hotspots = new HotspotLayer(this.scene);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisible = entry?.isIntersecting ?? true;
        if (this.isVisible) this.scheduler.invalidate();
      },
      { rootMargin: "120px" },
    );
    this.intersectionObserver.observe(container);

    // Light or dark: the clear colour, fog and floor follow the page.
    this.stopTheme = onLabThemeChange(() => {
      this.renderer.setClearColor(sceneColors().ground, 1);
      this.environment.applyTheme();
      this.scheduler.invalidate();
    });

    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.controls.addEventListener("start", this.onControlStart);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    canvas.addEventListener("keydown", this.onKeyDown);

    this.resize();
    this.animate();
  }

  // ------------------------------------------------------------ dimensions

  get size() {
    return { width: this.width, height: this.height };
  }

  private resize = () => {
    this.width = Math.max(this.container.clientWidth, 1);
    this.chrome.invalidate();
    this.height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = this.width / this.height;
    this.applyView();
    this.updateSideInsets();
    this.renderer.setSize(this.width, this.height, false);
    this.hotspots.setPixelSize(
      this.coarsePointer ? HOTSPOT_PIXELS * 1.25 : HOTSPOT_PIXELS,
      this.height,
      this.camera.fov,
    );
    this.scheduler.invalidate();
  };

  /**
   * Keeps the model centred in the part of the canvas that a panel docked to
   * the bottom edge leaves free. The camera's projection is shifted rather than
   * the canvas resized, so picking and the markers, which both go through the
   * projection matrix, stay correct.
   */
  setBottomInset(pixels: number) {
    this.setInsets({ bottom: pixels });
  }

  /** Keeps the model centred in the canvas the panels leave free. */
  setInsets(insets: Partial<Insets>) {
    this.insets.set(insets);
    this.scheduler.invalidate();
  }

  private updateSideInsets() {
    this.chrome.start();
    this.setInsets(sideInsets(this.container.closest(".app"), this.container.getBoundingClientRect()));
  }

  private applyView() {
    this.insets.apply(this.camera, this.width, this.height);
  }

  // ----------------------------------------------------------------- loop

  private animate = () => {
    this.frame = requestAnimationFrame(this.animate);
    if (!this.isVisible || !this.isPageVisible) return;

    const now = performance.now();
    // Clamped so a long stall (a tab returning to the foreground, a stage
    // build) cannot produce one enormous animation step.
    const delta = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    const drifting = this.driftWanted && ambientMotionAllowed() && now >= this.interactionUntil;
    this.controls.autoRotate =
      drifting ||
      (this.autoRotateWanted &&
        ambientMotionAllowed() &&
        !this.selectedId &&
        now >= this.interactionUntil);
    this.controls.autoRotateSpeed = drifting ? DRIFT_SPEED : ORBIT_SPEED;

    if (this.controls.update(delta)) this.scheduler.invalidate();
    if (this.hoverProbe) this.resolveHover();

    if (this.insets.step(delta)) {
      this.insets.apply(this.camera, this.width, this.height);
      this.scheduler.invalidate();
    }
    const markersSettled = this.hotspots.update(this.camera, delta, this.selectedId, this.hoveredId);
    let animatorsSettled = true;
    for (const animator of this.animators) {
      if (!animator.update(delta)) animatorsSettled = false;
    }
    if (!this.scheduler.shouldRender(markersSettled && animatorsSettled)) return;

    this.positionCallout();
    this.environment.syncRoom(this.camera);
    this.renderer.render(this.scene, this.camera);
  };

  private onVisibilityChange = () => {
    this.isPageVisible = !document.hidden;
    if (this.isPageVisible) {
      this.lastFrameTime = performance.now();
      this.scheduler.invalidate();
    }
  };

  // ---------------------------------------------------------------- input

  private onControlStart = () => {
    this.interactionUntil = performance.now() + 3500;
    this.scheduler.invalidate();
  };

  private onPointerDown = (event: PointerEvent) => {
    this.pointerId = event.pointerId;
    this.pointerStart = { x: event.clientX, y: event.clientY };
    this.dragged = false;
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.pointerId !== null) {
      const travel = Math.hypot(
        event.clientX - this.pointerStart.x,
        event.clientY - this.pointerStart.y,
      );
      if (travel > 5) this.dragged = true;
      return;
    }
    this.hoverProbe = { x: event.offsetX, y: event.offsetY };
    this.scheduler.invalidate();
  };

  private onPointerUp = (event: PointerEvent) => {
    const wasDragging = this.dragged;
    this.pointerId = null;
    this.dragged = false;
    if (wasDragging) return;

    if (this.authoring) {
      this.captureAuthorPoint(event.offsetX, event.offsetY);
      return;
    }

    const hit = this.probe(event.offsetX, event.offsetY);
    // Clicking the same thing again clears it, so there is always a way out
    // without hunting for a close button. A different instance of an
    // instanced part (another atom of the array) is a new selection, not a repeat.
    if (hit && hit.id === this.selectedId) {
      if (hit.instance !== undefined && hit.instance !== this.selectedInstance) {
        this.selectedInstance = hit.instance;
        this.callbacks.onInstance?.(hit.id, hit.instance);
        return;
      }
      this.select(null, null);
    } else {
      this.selectedInstance = hit?.instance ?? null;
      if (hit && hit.instance !== undefined) this.callbacks.onInstance?.(hit.id, hit.instance);
      this.select(hit?.id ?? null, hit?.kind ?? null);
    }
  };

  private onPointerLeave = () => {
    this.pointerId = null;
    this.hoverProbe = null;
    if (this.hoveredId) {
      this.hoveredId = null;
      this.renderer.domElement.style.cursor = "";
      this.callbacks.onHover?.(null, null);
      this.scheduler.invalidate();
    }
  };

  /** Hotspots win over raw geometry: they are the authored way in. */
  private probe(x: number, y: number): { id: string; kind: "part" | "hotspot"; instance?: number } | null {
    const radius = this.coarsePointer ? 30 : 22;
    const hotspot = this.hotspots.pick(x, y, this.camera, this.width, this.height, radius);
    if (hotspot) return { id: hotspot.id, kind: "hotspot" };
    const part = this.registry.pick(x, y, this.camera, this.width, this.height);
    return part ? { id: part.id, kind: "part", ...(part.instanceId !== undefined ? { instance: part.instanceId } : {}) } : null;
  }

  private resolveHover() {
    const probe = this.hoverProbe;
    this.hoverProbe = null;
    if (!probe) return;
    const hit = this.probe(probe.x, probe.y);
    const id = hit?.id ?? null;
    if (id === this.hoveredId) return;
    this.hoveredId = id;
    this.renderer.domElement.style.cursor = id ? "pointer" : "";
    this.callbacks.onHover?.(id, hit?.kind ?? null);
    this.scheduler.invalidate();
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.25 : 0.08;
    let handled = true;
    switch (event.key) {
      case "ArrowLeft":
        this.orbitBy(-step, 0);
        break;
      case "ArrowRight":
        this.orbitBy(step, 0);
        break;
      case "ArrowUp":
        this.orbitBy(0, -step * 0.6);
        break;
      case "ArrowDown":
        this.orbitBy(0, step * 0.6);
        break;
      case "+":
      case "=":
        this.dolly(0.85);
        break;
      case "-":
      case "_":
        this.dolly(1.18);
        break;
      case "Escape":
        if (this.selectedId) {
          this.select(null, null);
          this.callbacks.onEscape?.();
        }
        break;
      default:
        handled = false;
    }
    if (handled) {
      event.preventDefault();
      // Stop here: Shift+Arrow also steps a guided sequence at window level,
      // and orbiting the camera must not advance the story.
      event.stopPropagation();
      this.interactionUntil = performance.now() + 3500;
      this.scheduler.invalidate();
    }
  };

  /** Orbits the camera about the current target — the camera moves, not the
   *  model, so keyboard and mouse produce the same mental model. */
  private orbitBy(azimuth: number, polar: number) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta -= azimuth;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + polar, 0.08, Math.PI - 0.08);
    this.camera.position.copy(this.controls.target).add(offset.setFromSpherical(spherical));
  }

  private dolly(factor: number) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const distance = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    this.camera.position.copy(this.controls.target).add(offset.setLength(distance));
  }

  // ------------------------------------------------------------- selection

  select(id: string | null, kind: "part" | "hotspot" | null) {
    if (this.selectedId === id) return;
    if (id === null) this.selectedInstance = null;
    this.selectedId = id;
    this.calloutId = id;
    this.scheduler.busy(0.4);
    this.callbacks.onSelect?.(id, kind);
  }

  get selection() {
    return this.selectedId;
  }

  get hovered() {
    return this.hoveredId;
  }

  setHotspots(specs: HotspotSpec[]) {
    this.hotspots.set(specs, (partId) => this.registry.object(partId));
    this.hotspots.setPixelSize(
      this.coarsePointer ? HOTSPOT_PIXELS * 1.25 : HOTSPOT_PIXELS,
      this.height,
      this.camera.fov,
    );
    this.scheduler.invalidate();
  }

  /** Turns the tour's slow drift on or off. */
  setDrift(enabled: boolean) {
    this.driftWanted = enabled;
    this.scheduler.invalidate();
  }

  /** Registers a per-frame animator. Safe to call twice with the same object. */
  addAnimator(animator: Animator) {
    this.animators.add(animator);
    this.scheduler.invalidate();
  }

  removeAnimator(animator: Animator) {
    this.animators.delete(animator);
    this.scheduler.invalidate();
  }

  setAutoRotate(enabled: boolean) {
    this.autoRotateWanted = enabled;
    if (enabled) this.interactionUntil = 0;
    this.scheduler.invalidate();
  }

  get autoRotate() {
    return this.autoRotateWanted;
  }

  setCanvasLabel(label: string) {
    this.renderer.domElement.setAttribute("aria-label", label);
  }

  // --------------------------------------------------------------- callout

  /**
   * The selected marker's callout is positioned by the viewer every frame, so
   * tracking a rotating model never costs a React render.
   */
  attachCallout(element: HTMLElement | null) {
    this.calloutEl = element;
    this.positionCallout();
    this.scheduler.invalidate();
  }

  private positionCallout() {
    const element = this.calloutEl;
    // The label follows what is hovered, falling back to the selection, so a
    // hover with nothing selected is positioned too.
    const target = this.hoveredId ?? this.calloutId;
    if (!element || !target) return;
    const point = this.hotspots.screenPosition(target, this.camera, this.width, this.height);
    if (!point) {
      element.dataset.offscreen = "true";
      return;
    }
    element.dataset.offscreen = point.behind ? "true" : "false";
    // Measured before the transform is written, so the read does not force
    // a second layout in the same frame.
    const body = element.firstElementChild as HTMLElement | null;
    const preferred: Placement = {
      side: point.x > this.width * 0.58 ? "left" : "right",
      vside: point.y > this.height * 0.62 ? "above" : "below",
    };
    const placement = body
      ? placeCallout(point.x, point.y, body.offsetWidth, body.offsetHeight, this, this.chrome.get(), preferred)
      : preferred;
    element.style.transform = `translate3d(${Math.round(point.x)}px, ${Math.round(point.y)}px, 0)`;
    // No corner clears the panels: hide the label rather than cover them.
    element.dataset.blocked = placement ? "false" : "true";
    if (placement) {
      element.dataset.side = placement.side;
      element.dataset.vside = placement.vside;
    }
    element.dataset.behind = point.opacity < 0.35 ? "true" : "false";
  }

  // -------------------------------------------------------------- authoring

  /** `?authoring=1` — samples a point on a part in that part's local space so
   *  hotspot anchors can be authored against real geometry. */
  setAuthoring(enabled: boolean) {
    this.authoring = enabled;
    this.renderer.domElement.style.cursor = enabled ? "crosshair" : "";
  }

  private captureAuthorPoint(px: number, py: number) {
    const hit = this.registry.pick(px, py, this.camera, this.width, this.height);
    if (!hit) return;
    const object = this.registry.object(hit.id);
    if (!object) return;
    const local = object.worldToLocal(hit.point.clone());
    this.callbacks.onAuthorPoint?.(hit.id, [
      +local.x.toFixed(3),
      +local.y.toFixed(3),
      +local.z.toFixed(3),
    ]);
  }

  // ---------------------------------------------------------------- teardown

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.stopTheme();

    this.controls.removeEventListener("start", this.onControlStart);
    this.controls.dispose();
    this.resizeObserver.disconnect();
    this.chrome.dispose();
    this.intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("pointerleave", this.onPointerLeave);
    canvas.removeEventListener("keydown", this.onKeyDown);

    this.hotspots.dispose();
    this.environment.dispose();
    this.registry.clear();
    this.renderer.dispose();
    canvas.remove();
  }

  get isDisposed() {
    return this.disposed;
  }
}
