import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "@lab-na/geometry/materials";
import { cable, cutaway, labelSprite, plate, rod, slab } from "@lab-na/geometry/primitives";
import { makeHalo } from "@lab-na/geometry/glow";
import { makeBeam } from "@lab-na/geometry/beams";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { VaporField } from "../../engine/VaporField";

/**
 * Inside the glass cell, cut open.
 *
 * The cell is a box of fused silica a few centimeters across, drawn about six
 * scene units wide. It is cut by a plane so the front half is clipped away
 * and the inside shows. A short metal stem on the right leads to the ion
 * pump, the getter, the ion gauge and the feedthrough that carries the
 * dispenser current, and the pressure scale stands to the left. The 4 K
 * shield, the 2D MOT and the Zeeman slower are variants that the controller
 * shows and hides by component id.
 */

const W = 6.0;
const STEM_R = 0.55;
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0);

export function VACUUM_HOME() {
  return { position: new THREE.Vector3(3.0, 1.8, 30), target: new THREE.Vector3(2.4, 0, 0) };
}

const alongX = new THREE.Vector3(1, 0, 0);
const alongY = new THREE.Vector3(0, 1, 0);

export function buildVacuum(options: { cryoLayer: boolean; loadPath: "dispenser" | "2dmot" | "zeeman" }): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "cell-body", false);
  root.add(buildBody());
  root.add(buildWindows());
  root.add(buildFeedthroughs());
  root.add(buildIonPump());
  root.add(buildGetter());
  root.add(buildGauge());
  root.add(buildDispenser());
  root.add(buildJacket());
  root.add(buildMotRegion());
  root.add(buildPressureScale());

  const cryo = buildCryo();
  cryo.visible = options.cryoLayer;
  root.add(cryo);
  const twoD = buildTwoDMot();
  twoD.visible = options.loadPath === "2dmot";
  root.add(twoD);
  const zeeman = buildZeemanSlower();
  zeeman.visible = options.loadPath === "zeeman";
  root.add(zeeman);

  const vapor = new VaporField({ origin: new THREE.Vector3(5.6, 0, 0), target: new THREE.Vector3(0, 0, 0), captureRadius: 0.6 });
  root.add(vapor.points);
  root.userData.live = new VacuumView(vapor);
  return root;
}

class VacuumView implements LiveView {
  constructor(private vapor: VaporField) {}
  apply(input: LiveInput) {
    // The vapor pressure sets how dense the flux looks.
    const p = input.state.mot.vaporPressureMbar;
    this.vapor.setRate(Math.min(2, Math.max(0.2, 0.55 + 0.45 * Math.log10(p / 1e-9))));
    this.vapor.setCapture(0.25 + (input.loadPath === "dispenser" ? 0 : 0.5));
  }
  update(delta: number) {
    return this.vapor.update(delta);
  }
  dispose() {
    this.vapor.dispose();
  }
}

function glass(opacity: number, color = 0xb7d6e8): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.04, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [CUT], envMapIntensity: 1.7 });
  m.userData.shared = false;
  return m;
}

function buildBody(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cell-body", true);
  // The glass box, clipped open, with its edges drawn.
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, W, W), glass(0.24));
  g.add(box);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x3d3428, transparent: true, opacity: 0.6, toneMapped: false, clippingPlanes: [CUT] });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, W, W)), edgeMat);
  g.add(edges);
  // The metal stem to the right, cut in half along its axis.
  const stem = rod({ radius: STEM_R, length: 5.2, material: "stainless" });
  stem.geometry.dispose();
  stem.geometry = new THREE.CylinderGeometry(STEM_R, STEM_R, 5.2, 32, 1, true);
  stem.quaternion.setFromUnitVectors(alongY, alongX);
  stem.position.set(W / 2 + 2.6, 0, 0);
  g.add(cutaway(stem, CUT, { outline: false }));
  // A tee at the end, with a flange: pump above, getter below.
  const tee = rod({ radius: STEM_R, length: 6.4, material: "stainless" });
  tee.geometry.dispose();
  tee.geometry = new THREE.CylinderGeometry(STEM_R, STEM_R, 6.4, 32, 1, true);
  tee.position.set(W / 2 + 4.6, 0, 0);
  g.add(cutaway(tee, CUT, { outline: false }));
  const endFlange = plate({ radius: STEM_R * 1.5, thickness: 0.2, material: "steel" });
  endFlange.quaternion.setFromUnitVectors(alongY, alongX);
  endFlange.position.set(W / 2 + 5.3, 0, 0);
  g.add(cutaway(endFlange, CUT, { outline: false, liner: false }));
  return g;
}

function buildWindows(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cell-windows", true);
  const tint = new THREE.MeshStandardMaterial({ color: 0x7a5cc9, metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.5, clippingPlanes: [CUT], side: THREE.DoubleSide });
  tint.userData.shared = false;
  // Anti-reflection coatings show as a faint tinted pane just inside each face.
  const faces: [THREE.Vector3, THREE.Euler][] = [
    [new THREE.Vector3(0, W / 2 + 0.01, 0), new THREE.Euler(-Math.PI / 2, 0, 0)],
    [new THREE.Vector3(0, -W / 2 - 0.01, 0), new THREE.Euler(Math.PI / 2, 0, 0)],
    [new THREE.Vector3(-W / 2 - 0.01, 0, 0), new THREE.Euler(0, -Math.PI / 2, 0)],
    [new THREE.Vector3(0, 0, -W / 2 - 0.01), new THREE.Euler(0, 0, 0)],
  ];
  for (const [p, e] of faces) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, W * 0.86), tint);
    pane.position.copy(p);
    pane.rotation.copy(e);
    g.add(pane);
  }
  // The top window is thin and the objective looks through it.
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 36), glass(0.55, 0xa9c9e0));
  top.position.set(0, W / 2 + 0.12, 0);
  g.add(top);
  return g;
}

function buildFeedthroughs(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "feedthroughs", true);
  const x = W / 2 + 5.45;
  const disc = plate({ radius: STEM_R * 1.2, thickness: 0.25, material: "ceramic" });
  disc.quaternion.setFromUnitVectors(alongY, alongX);
  disc.position.set(x, 0, 0);
  g.add(disc);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const pin = rod({ radius: 0.05, length: 0.9, material: "gold" });
    pin.quaternion.setFromUnitVectors(alongY, alongX);
    pin.position.set(x + 0.35, Math.cos(a) * 0.3, Math.sin(a) * 0.3);
    g.add(pin);
  }
  g.add(cable({ points: [new THREE.Vector3(x + 0.8, 0, 0), new THREE.Vector3(x + 2.0, 0.6, 0.6), new THREE.Vector3(x + 3.2, 1.6, 0.8)], radius: 0.07, material: "cable" }));
  return g;
}

function buildIonPump(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-pump", true);
  const x = W / 2 + 4.6;
  const arm = rod({ radius: STEM_R, length: 1.6, material: "stainless" });
  arm.position.set(x, 3.9, 0);
  const body = slab({ width: 1.9, height: 2.2, depth: 1.5, material: "anodised" });
  body.position.set(x, 5.7, 0);
  const magnet = slab({ width: 2.2, height: 0.7, depth: 1.8, material: "darkSteel" });
  magnet.position.set(x, 7.1, 0);
  g.add(arm, body, magnet);
  return g;
}

function buildGetter(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "getter-pump", true);
  const x = W / 2 + 4.6;
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 28), material("stainless"));
  can.position.set(x, -4.6, 0);
  const cap = plate({ radius: 0.72, thickness: 0.16, material: "steel" });
  cap.position.set(x, -5.8, 0);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.4), material("gold"));
  strip.position.set(x, -4.6, 0);
  g.add(can, cap, strip);
  return g;
}

function buildGauge(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-gauge", true);
  const x = W / 2 + 2.6;
  const stem = rod({ radius: 0.3, length: 1.4, material: "stainless" });
  stem.position.set(x, 1.5, 0);
  const envelope = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.7, 24), new THREE.MeshStandardMaterial({ color: 0xbcd6e4, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55 }));
  envelope.userData.shared = false;
  (envelope.material as THREE.Material).userData.shared = false;
  envelope.position.set(x, 3.0, 0);
  const grid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.9, 12, 3, true), material("gold").clone());
  (grid.material as THREE.MeshStandardMaterial).wireframe = true;
  grid.userData.shared = false;
  (grid.material as THREE.Material).userData.shared = false;
  grid.position.copy(envelope.position);
  g.add(stem, envelope, grid);
  return g;
}

function buildDispenser(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "alkali-dispenser", true);
  // A boat inside the stem, glowing dull orange, with two wires to the feedthrough.
  const boat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.2, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xa7897a, metalness: 0.8, roughness: 0.45, emissive: 0xc2410c, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  boat.userData.shared = false;
  (boat.material as THREE.Material).userData.shared = false;
  boat.rotation.z = Math.PI / 2;
  boat.position.set(W / 2 + 3.6, -0.15, 0);
  g.add(boat);
  g.add(cable({ points: [new THREE.Vector3(W / 2 + 4.2, -0.1, 0.12), new THREE.Vector3(W / 2 + 4.8, -0.1, 0.12), new THREE.Vector3(W / 2 + 5.5, 0, 0.1)], radius: 0.04, material: "gold" }));
  g.add(cable({ points: [new THREE.Vector3(W / 2 + 4.2, -0.2, -0.12), new THREE.Vector3(W / 2 + 4.8, -0.2, -0.12), new THREE.Vector3(W / 2 + 5.5, 0, -0.1)], radius: 0.04, material: "gold" }));
  g.add(makeHalo(0xc2410c, 1.4, 0.35).translateX(W / 2 + 3.6));
  return g;
}

function buildJacket(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "bakeout-jacket", true);
  const mat = new THREE.MeshStandardMaterial({ color: 0xc9b99a, roughness: 0.9, metalness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [CUT] });
  mat.userData.shared = false;
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, W + 0.5, W + 0.5), mat);
  g.add(sleeve);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(STEM_R + 0.3, STEM_R + 0.3, 5.2, 24, 1, true), mat);
  tube.rotation.z = Math.PI / 2;
  tube.position.set(W / 2 + 2.6, 0, 0);
  g.add(tube);
  // Heater tape: bands round the stem.
  for (let i = 0; i < 6; i += 1) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(STEM_R + 0.32, 0.05, 6, 36), new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.6, clippingPlanes: [CUT] }));
    (band.material as THREE.Material).userData.shared = false;
    band.rotation.y = Math.PI / 2;
    band.position.set(W / 2 + 0.7 + i * 0.8, 0, 0);
    g.add(band);
  }
  return g;
}

function buildMotRegion(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "mot-region", true);
  // A glowing ball at the centre, with six short stubs for the MOT beams.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), new THREE.MeshBasicMaterial({ color: 0xb3141d, transparent: true, opacity: 0.55, toneMapped: false }));
  ball.userData.shared = false;
  (ball.material as THREE.Material).userData.shared = false;
  g.add(ball);
  g.add(makeHalo(0xb3141d, 2.6, 0.55));
  const mark = labelSprite("MOT region", { height: 0.42, color: "#4a4338" });
  mark.position.set(0, -1.0, 0.1);
  g.add(mark);
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as const) {
    g.add(makeBeam({ id: `mot-stub-${dx}${dy}${dz}`, laser: "cool-780", points: [new THREE.Vector3(dx * 2.4, dy * 2.4, dz * 2.4), new THREE.Vector3(0, 0, 0)], radius: 0.05, part: "mot-region", level: 0.6 }));
  }
  return g;
}

/** Pressure (mbar) to a height on the scale. */
export const pressureToY = (mbar: number) => 3.4 - ((3 - Math.log10(Math.max(mbar, 1e-14))) / 17) * 6.8;

function buildPressureScale(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "pressure-scale", true);
  const X = -6.4;
  const bands: [number, number, string, string][] = [
    [3, 0, "#d9c9a5", "Atmosphere"],
    [0, -3, "#c6d3dc", "Rough vacuum"],
    [-3, -9, "#a9c3d4", "High vacuum"],
    [-9, -14, "#6f9bbd", "Ultra-high vacuum"],
  ];
  for (const [hi, lo, color, label] of bands) {
    const yHi = pressureToY(10 ** hi);
    const yLo = pressureToY(10 ** lo);
    const band = slab({ width: 0.5, height: yHi - yLo, depth: 0.2, material: "ceramic" });
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05 });
    mat.userData.shared = false;
    band.material = mat;
    band.position.set(X, (yHi + yLo) / 2, 0);
    g.add(band);
    const text = labelSprite(label, { color: "#4a4338", height: 0.38, align: "right" });
    text.position.set(X - 0.4, (yHi + yLo) / 2, 0.1);
    g.add(text);
  }
  for (const e of [3, 0, -3, -6, -9, -11, -13]) {
    const y = pressureToY(10 ** e);
    const tick = slab({ width: 0.8, height: 0.04, depth: 0.22, material: "darkSteel" });
    tick.position.set(X + 0.55, y, 0.02);
    g.add(tick);
    const text = labelSprite(e === 3 ? "1000 mbar" : e === 0 ? "1 mbar" : `1e${e < 0 ? "-" : ""}${Math.abs(e)} mbar`, { color: "#0b0f2a", height: 0.4, align: "left" });
    text.position.set(X + 1.05, y, 0.1);
    g.add(text);
  }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 3), new THREE.MeshBasicMaterial({ color: 0xc2410c, toneMapped: false }));
  marker.name = "pressure-marker";
  marker.rotation.z = Math.PI / 2;
  marker.position.set(X - 0.55, pressureToY(1e-11), 0.15);
  g.add(marker);
  return g;
}

/** The 4 K shield: a copper box around the cell with apertures, and a cold head from the top. */
function buildCryo(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cryogenic-cell", true);
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(W + 1.6, W + 1.6, W + 1.6),
    new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 1, roughness: 0.4, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [CUT] }),
  );
  (shield.material as THREE.Material).userData.shared = false;
  shield.userData.shared = false;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 3.6, 24), material("aluminium"));
  head.position.set(-1.8, W / 2 + 3.6, 0);
  const finger = rod({ radius: 0.28, length: 2.6, material: "copper" });
  finger.position.set(-1.8, W / 2 + 1.0, 0);
  const strap = cable({ points: [new THREE.Vector3(-1.8, W / 2 + 0.2, 0), new THREE.Vector3(-1.4, W / 2 - 0.3, 0), new THREE.Vector3(-0.8, W / 2 - 0.2, 0)], radius: 0.14, material: "copper" });
  g.add(shield, head, finger, strap);
  return g;
}

/** The 2D MOT chamber to the left, a push tube into the cell and the push beam. */
function buildTwoDMot(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "two-d-mot", true);
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.2), glass(0.26));
  chamber.position.set(-W / 2 - 4.8, 0, 0);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 2.2, 2.2)), new THREE.LineBasicMaterial({ color: 0x3d3428, transparent: true, opacity: 0.55, toneMapped: false, clippingPlanes: [CUT] }));
  edges.position.copy(chamber.position);
  const tube = rod({ radius: 0.2, length: 3.2, material: "stainless" });
  tube.quaternion.setFromUnitVectors(alongY, alongX);
  tube.position.set(-W / 2 - 1.8, 0, 0);
  const aperture = plate({ radius: 0.28, thickness: 0.06, material: "darkSteel" });
  aperture.quaternion.setFromUnitVectors(alongY, alongX);
  aperture.position.set(-W / 2 - 3.2, 0, 0);
  g.add(chamber, edges, tube, aperture);
  // Elongated beams of the 2D MOT across the chamber and the push beam along the tube.
  g.add(makeBeam({ id: "two-d-y", laser: "cool-780", points: [new THREE.Vector3(-W / 2 - 4.8, 2.2, 0), new THREE.Vector3(-W / 2 - 4.8, -2.2, 0)], radius: 0.07, part: "two-d-mot", level: 0.85 }));
  g.add(makeBeam({ id: "two-d-z", laser: "cool-780", points: [new THREE.Vector3(-W / 2 - 4.8, 0, 2.2), new THREE.Vector3(-W / 2 - 4.8, 0, -2.2)], radius: 0.07, part: "two-d-mot", level: 0.85 }));
  g.add(makeBeam({ id: "push", laser: "cool-780", points: [new THREE.Vector3(-W / 2 - 7.5, 0, 0), new THREE.Vector3(0, 0, 0)], radius: 0.05, part: "two-d-mot", level: 0.7 }));
  g.add(makeHalo(0xb3141d, 1.6, 0.5).translateX(-W / 2 - 4.8));
  const mark = labelSprite("2D MOT", { height: 0.42, color: "#4a4338" });
  mark.position.set(-W / 2 - 4.8, 1.8, 0.1);
  g.add(mark);
  return g;
}

/** A tapered solenoid on the left with the slowing beam through it. */
function buildZeemanSlower(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "zeeman-slower", true);
  const x0 = -W / 2 - 1.2;
  const length = 9;
  for (let i = 0; i < 16; i += 1) {
    const t = i / 15;
    const r = 1.1 - 0.5 * t;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 8, 28), material("copper"));
    coil.rotation.y = Math.PI / 2;
    coil.position.set(x0 - t * length, 0, 0);
    g.add(coil);
  }
  const tube = rod({ radius: 0.34, length, material: "stainless" });
  tube.quaternion.setFromUnitVectors(alongY, alongX);
  tube.position.set(x0 - length / 2, 0, 0);
  g.add(tube);
  g.add(makeBeam({ id: "slower", laser: "cool-780", points: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(x0 - length - 1.4, 0, 0)], radius: 0.06, part: "zeeman-slower", level: 0.8 }));
  const oven = rod({ radius: 0.6, length: 1.4, material: "oven" });
  oven.quaternion.setFromUnitVectors(alongY, alongX);
  oven.position.set(x0 - length - 1.2, 0, 0);
  g.add(oven);
  const mark = labelSprite("Zeeman slower", { height: 0.42, color: "#4a4338" });
  mark.position.set(x0 - length / 2, 1.9, 0.1);
  g.add(mark);
  return g;
}
