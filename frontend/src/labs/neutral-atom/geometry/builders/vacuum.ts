import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { glowMaterial, material, type MaterialKey } from "@lab-na/geometry/materials";
import { cable, cutaway, hose, labelSprite, member, plate, rod, slab } from "@lab-na/geometry/primitives";
import { makeHalo } from "@lab-na/geometry/glow";
import { makeBeam } from "@lab-na/geometry/beams";
import { laser } from "@lab-na/data/lasers";
import { categoryColor } from "@lab-na/data/categories";
import { CELL, CELL_END_X, CELL_FLANGE_X, MOT_COILS, OBJECTIVE, PUMP, PUMP_TOP, TABLE_TOP, motDirections } from "../specs/lab.spec";
import { COIL_CAGE, VACUUM_K, biasFrames, frameCorners, toStage } from "../specs/inner.spec";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { VaporField } from "../../engine/VaporField";

/**
 * Inside the glass cell, cut open.
 *
 * This is the cell the lab stage draws, from the same spec, at twenty times
 * the scale (`VACUUM_K`), with the atoms at the origin: the fused-silica
 * cuvette lying along x with its real wall thickness, the taper and the
 * three-stage graded seal into a Kovar sleeve, the cell's flange, and the
 * pumping cross it hangs from, laid out as `PUMP.cross` lays it out: the ion
 * pump below on the table, the gauge up, the getter outboard, the
 * dispenser's feedthrough on the front arm and the angle valve on the back.
 *
 * A vertical plane through the cell's axis takes the front half of the glass
 * away (points with z > 0 are clipped), so the inside reads like a section
 * drawing, and the cut faces of the walls are drawn in. Only the cell and its
 * seal are sectioned: the steel cross, the pumps, the coils and the objective
 * are outside the glass and are drawn whole. That would hide the dispenser,
 * which sits in the cross's front arm, the one part on the clipped side, so
 * that arm alone is opened from above by its own window (y > 0 and z > 1
 * clipped together); the home view looks down into it.
 *
 * Context, untagged: the coil cage with the anti-Helmholtz pair and the six
 * bias frames, the objective over the top window, and a patch of the optical
 * table. The 4 K shield, the 2D MOT and the Zeeman slower are variants that
 * the controller shows and hides by component id.
 */

const K = VACUUM_K;
const UP = new THREE.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const S = (p: THREE.Vector3) => toStage(p, K);
/** Height of the in-scene labels. */
const LABEL = 0.42;

/** Keeps the back half of the glass: points with z > 0 are clipped. */
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
/** The window in the front arm: clipped only where y > 0 and z > 1 hold together. */
const ARM_WINDOW = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 1.0)];

// The cell, in stage units.
const L = CELL.length * K;
const W = CELL.width * K;
const WALL = CELL.wall * K;
const END_X = (CELL_END_X - CELL.centre.x) * K;
const NECK_R = CELL.neckRadius * K;
const FLANGE_R = CELL.flangeRadius * K;
const FLANGE_T = CELL.flangeThickness * K;
const FLANGE_X = (CELL_FLANGE_X - CELL.centre.x) * K;
const CF_T = 0.045 * K;

// The pumping cross.
const X = S(PUMP.cross);
const XR = PUMP.crossRadius * K;
const PUMP_TOP_Y = (PUMP_TOP - CELL.centre.y) * K;
const TABLE_Y = (TABLE_TOP - CELL.centre.y) * K;

export function VACUUM_HOME() {
  return { position: new THREE.Vector3(-1.5, 9.5, 37.5), target: new THREE.Vector3(-2, -1, -1) };
}

export function buildVacuum(options: { cryoLayer: boolean; loadPath: "dispenser" | "2dmot" | "zeeman" }): THREE.Group {
  const root = new THREE.Group();
  // The root is not tagged: `cell-body` is the glass itself, and a second tag
  // on the root would make every part of the stage its highlight scope.
  root.name = "vacuum-stage";
  const bolts = new Bolts();
  root.add(buildTable());
  root.add(buildBody(bolts));
  root.add(buildWindows());
  root.add(buildCross(bolts));
  root.add(buildIonPump(bolts));
  root.add(buildGetter(bolts));
  root.add(buildGauge(bolts));
  root.add(buildFeedthroughs());
  root.add(buildDispenser());
  root.add(buildJacket());
  root.add(buildCoils());
  root.add(buildObjective());
  root.add(buildMotRegion());
  root.add(buildPressureScale());
  root.add(bolts.mesh());

  const cryo = buildCryo();
  cryo.visible = options.cryoLayer;
  root.add(cryo);
  const twoD = buildTwoDMot();
  twoD.visible = options.loadPath === "2dmot";
  root.add(twoD);
  const zeeman = buildZeemanSlower();
  zeeman.visible = options.loadPath === "zeeman";
  root.add(zeeman);

  // Rubidium leaves the dispenser in the front arm, crosses the cross and the
  // neck, and fills the cell.
  // Atoms stop at the inside of the cell's closed end and start over at the
  // dispenser; the same plane clips any point drawn in the frame it crosses.
  const farWall = new THREE.Plane(new THREE.Vector3(1, 0, 0), L / 2 - WALL);
  const vapor = new VaporField({ origin: v(X.x, X.y, X.z + 0.08 * K), target: v(0, 0, 0), captureRadius: 0.5, stop: farWall });
  (vapor.points.material as THREE.Material).clippingPlanes = [farWall];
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

// ------------------------------------------------------------------ helpers

/** An unshared copy of a shared surface, so it can be clipped or faded on its own. */
function own(key: MaterialKey, set: (m: THREE.MeshStandardMaterial) => void = () => {}): THREE.MeshStandardMaterial {
  const m = material(key).clone();
  set(m);
  m.userData = { ...m.userData, shared: false };
  return m;
}

/** Fused silica, translucent, optionally sectioned. */
function glass(opacity: number, planes?: THREE.Plane[], key: MaterialKey = "quartz") {
  return own(key, (m) => {
    m.transparent = true;
    m.opacity = opacity;
    m.depthWrite = false;
    m.side = THREE.DoubleSide;
    if (planes) m.clippingPlanes = planes;
  });
}

/** Bolt heads round every flange, gathered into one instanced mesh. Heads on the cut-away side are left out. */
class Bolts {
  private matrices: THREE.Matrix4[] = [];
  circle(centre: THREE.Vector3, normal: THREE.Vector3, radius: number, count: number, sectioned = false) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    const a = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const b = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    for (let i = 0; i < count; i += 1) {
      const t = (i / count) * Math.PI * 2 + Math.PI / count;
      const p = centre.clone().addScaledVector(a, Math.cos(t) * radius).addScaledVector(b, Math.sin(t) * radius);
      if (sectioned && p.z > 0.05) continue;
      this.matrices.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
    }
  }
  mesh(): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012 * K, 0.012 * K, 0.026 * K, 6), material("steel"), this.matrices.length);
    this.matrices.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.instanceMatrix.needsUpdate = true;
    m.name = "bolts";
    return m;
  }
}

/** A tube with a CF flange at its far end (and optionally its near end), along `dir` from `from`, as the lab draws it. */
function nipple(from: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, flangeRadius: number, bolts: Bolts, options: { flangeAtStart?: boolean; planes?: THREE.Plane[] } = {}): THREE.Group {
  const g = new THREE.Group();
  const clip = (mesh: THREE.Mesh) => {
    if (!options.planes) return mesh;
    mesh.material = own("stainless", (m) => {
      m.clippingPlanes = options.planes!;
      m.clipIntersection = true;
      m.side = THREE.DoubleSide;
    });
    return mesh;
  };
  const tube = clip(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 32, 1, !!options.planes), material("stainless")));
  tube.quaternion.setFromUnitVectors(UP, dir);
  tube.position.copy(from).addScaledVector(dir, length / 2);
  g.add(tube);
  const ends = options.flangeAtStart ? [0, length] : [length];
  for (const d of ends) {
    const flange = clip(plate({ radius: flangeRadius, thickness: CF_T, material: "stainless" }));
    flange.quaternion.setFromUnitVectors(UP, dir);
    const inward = d === 0 ? CF_T / 2 : -CF_T / 2;
    const at = from.clone().addScaledVector(dir, d + inward);
    flange.position.copy(at);
    g.add(flange);
    bolts.circle(at.clone().addScaledVector(dir, d === 0 ? -CF_T / 2 : CF_T / 2), dir, flangeRadius * 0.78, 6);
  }
  return g;
}

// -------------------------------------------------------------------- table

/** A patch of the experiment table under the cell, its hole grid at the lab's 25 mm pitch. */
function buildTable(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "table";
  const w = 2.6 * K;
  const d = 1.5 * K;
  const thick = 0.06 * K;
  const geometry = new THREE.BoxGeometry(w, thick, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  // The lab tiles its hole texture every 0.5 lab units.
  const tile = 0.5 * K;
  for (let i = 8; i < 12; i += 1) uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (d / tile));
  const side = material("tableSide");
  const top = new THREE.Mesh(geometry, [side, side, material("tableTop"), side, side, side]);
  top.position.set(0.25 * K, TABLE_Y - thick / 2, -0.1 * K);
  g.add(top);
  return g;
}

// --------------------------------------------------------------------- cell

function buildBody(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cell-body", true);

  // The cuvette, outer and inner faces, both sectioned, with their edges drawn.
  const outer = new THREE.Mesh(new THREE.BoxGeometry(L, W, W), glass(0.2, [CUT]));
  edges(outer, 0.7);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(L - 2 * WALL, W - 2 * WALL, W - 2 * WALL), glass(0.06, [CUT]));
  edges(inner, 0.3);
  g.add(outer, inner);

  // The cut faces of the walls: where the plane passes through the glass it
  // leaves a rectangular ring as thick as the wall. Drawn denser than the
  // faces so the thickness reads.
  const cap = glass(0.55, undefined, "quartz");
  const ring = (w: number, h: number, x: number, y: number) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), cap);
    s.position.set(x, y, -0.011);
    g.add(s);
  };
  ring(L, WALL, 0, W / 2 - WALL / 2);
  ring(L, WALL, 0, -W / 2 + WALL / 2);
  ring(WALL, W - 2 * WALL, -L / 2 + WALL / 2, 0);

  // The open end narrows into the tube the cell was blown onto, then the
  // graded seal: glass, through two intermediate glasses, to a Kovar sleeve.
  const along = v(1, 0, 0);
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(NECK_R, W * 0.42, 0.08 * K, 40, 1, true), glass(0.3, [CUT]));
  taper.quaternion.setFromUnitVectors(UP, along);
  taper.position.set(END_X + 0.04 * K, 0, 0);
  g.add(taper);
  const stages: [number, number, THREE.Material][] = [
    [0.08, 0.1, glass(0.35, [CUT])],
    [0.18, 0.06, glass(0.6, [CUT], "jacket")],
    [0.24, 0.06, glass(0.8, [CUT], "oven")],
  ];
  for (const [from, len, mat] of stages) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(NECK_R, NECK_R, len * K, 40, 1, true), mat);
    s.quaternion.setFromUnitVectors(UP, along);
    s.position.set(END_X + (from + len / 2) * K, 0, 0);
    g.add(s);
  }
  const kovarLength = (CELL.neckLength - 0.3 + 0.06) * K;
  const kovar = new THREE.Mesh(new THREE.CylinderGeometry(NECK_R * 1.08, NECK_R * 1.08, kovarLength, 40, 1, true), material("steel"));
  kovar.quaternion.setFromUnitVectors(UP, along);
  kovar.position.set(END_X + (CELL.neckLength - 0.03) * K, 0, 0);
  g.add(cutaway(kovar, CUT, { outline: false }));
  const flange = plate({ radius: FLANGE_R, thickness: FLANGE_T, material: "stainless" });
  flange.quaternion.setFromUnitVectors(UP, along);
  flange.position.set(FLANGE_X - FLANGE_T / 2, 0, 0);
  g.add(cutaway(flange, CUT, { outline: false, liner: false }));
  bolts.circle(v(FLANGE_X - FLANGE_T, 0, 0), along.clone().negate(), FLANGE_R * 0.78, 6, true);
  return g;
}

/** The hard edges of a sectioned glass solid, drawn in the vacuum colour and clipped with it. */
function edges(mesh: THREE.Mesh, opacity: number) {
  const m = new THREE.LineBasicMaterial({ color: categoryColor("vacuum"), transparent: true, opacity, toneMapped: false, depthWrite: false, clippingPlanes: [CUT] });
  m.userData.shared = false;
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 24), m);
  line.name = "outline";
  line.renderOrder = 4;
  mesh.add(line);
}

/** Anti-reflection coatings, drawn as a faint tinted pane just outside each face. */
function buildWindows(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cell-windows", true);
  const tint = glass(0.32, [CUT], "acrylic");
  const out = 0.04;
  const faces: [THREE.Vector3, THREE.Euler, number, number][] = [
    // The top window, under the objective, and the bottom one.
    [v(0, W / 2 + out, 0), new THREE.Euler(-Math.PI / 2, 0, 0), L * 0.9, W * 0.86],
    [v(0, -W / 2 - out, 0), new THREE.Euler(Math.PI / 2, 0, 0), L * 0.9, W * 0.86],
    // The back face, for the diagonal MOT beams and the Rydberg light.
    [v(0, 0, -W / 2 - out), new THREE.Euler(0, 0, 0), L * 0.9, W * 0.86],
    // The closed end, for the microwave horn and the push beam.
    [v(-L / 2 - out, 0, 0), new THREE.Euler(0, -Math.PI / 2, 0), W * 0.86, W * 0.86],
  ];
  for (const [p, e, w, h] of faces) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tint);
    pane.position.copy(p);
    pane.rotation.copy(e);
    g.add(pane);
  }
  return g;
}

// -------------------------------------------------------------- the cross

/**
 * The nipple from the cell's flange, the cross body and its back arm with the
 * angle valve. None of these is in the component graph, so they are untagged.
 */
function buildCross(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "pumping-cross";
  const along = v(1, 0, 0);
  g.add(nipple(v(FLANGE_X, 0, 0), along, X.x - FLANGE_X - XR, 0.06 * K, FLANGE_R, bolts, { flangeAtStart: true }));
  const arm = XR * 2.6;
  const bodyX = new THREE.Mesh(new THREE.CylinderGeometry(XR, XR, arm, 32), material("stainless"));
  bodyX.rotation.z = Math.PI / 2;
  bodyX.position.copy(X);
  const bodyY = new THREE.Mesh(new THREE.CylinderGeometry(XR, XR, arm, 32), material("stainless"));
  bodyY.position.copy(X);
  // The z arm carries the front window, so it is open where the window is.
  const bodyZ = new THREE.Mesh(
    new THREE.CylinderGeometry(XR, XR, arm, 32, 1, true),
    own("stainless", (m) => {
      m.clippingPlanes = ARM_WINDOW;
      m.clipIntersection = true;
      m.side = THREE.DoubleSide;
    }),
  );
  bodyZ.rotation.x = Math.PI / 2;
  bodyZ.position.copy(X);
  g.add(bodyX, bodyY, bodyZ);
  // Front arm, the dispenser's, with the same window.
  g.add(nipple(X.clone().add(v(0, 0, XR)), v(0, 0, 1), 0.1 * K, 0.045 * K, 0.09 * K, bolts, { planes: ARM_WINDOW }));

  // Back arm: an all-metal angle valve, closed, used once at pump-down.
  const back = v(0, 0, -1);
  g.add(nipple(X.clone().add(v(0, 0, -XR)), back, 0.1 * K, 0.05 * K, 0.1 * K, bolts));
  const valveZ = X.z - XR - 0.2 * K;
  const valve = slab({ width: 0.17 * K, depth: 0.17 * K, height: 0.17 * K, material: "stainless" });
  valve.position.set(X.x, X.y, valveZ);
  const port = rod({ radius: 0.04 * K, length: 0.12 * K, material: "stainless" });
  port.rotation.z = Math.PI / 2;
  port.position.set(X.x + 0.12 * K, X.y, valveZ);
  const handle = rod({ radius: 0.022 * K, length: 0.18 * K, material: "steel" });
  handle.position.set(X.x, X.y + 0.17 * K, valveZ);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.06 * K, 0.012 * K, 8, 24), material("darkSteel"));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(X.x, X.y + 0.26 * K, valveZ);
  g.add(valve, port, handle, wheel);
  return g;
}

function buildIonPump(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-pump", true);
  g.add(nipple(X.clone().add(v(0, -XR, 0)), v(0, -1, 0), X.y - XR - PUMP_TOP_Y, 0.06 * K, 0.12 * K, bolts));
  const h = PUMP.body.height * K;
  const y = TABLE_Y + 0.05 * K + h / 2;
  const shell = slab({ width: PUMP.body.width * K, depth: PUMP.body.depth * 0.82 * K, height: h, material: "stainless" });
  shell.position.set(X.x, y, X.z);
  g.add(shell);
  // Ferrite magnets either side of the pumping cells.
  for (const s of [-1, 1]) {
    const magnet = slab({ width: PUMP.body.width * 1.08 * K, depth: 0.06 * K, height: h * 0.9, material: "cabinetDark" });
    magnet.position.set(X.x, y, X.z + s * (PUMP.body.depth * 0.41 + 0.03) * K);
    g.add(magnet);
  }
  // The high-voltage connector, and the stand.
  const hv = rod({ radius: 0.035 * K, length: 0.12 * K, material: "steel" });
  hv.rotation.z = Math.PI / 2;
  hv.position.set(X.x + (PUMP.body.width / 2 + 0.06) * K, y - 0.08 * K, X.z);
  const stand = slab({ width: (PUMP.body.width + 0.06) * K, depth: PUMP.body.depth * K, height: 0.05 * K, material: "anodised" });
  stand.position.set(X.x, TABLE_Y + 0.025 * K, X.z);
  g.add(hv, stand);
  return g;
}

function buildGauge(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-gauge", true);
  g.add(nipple(X.clone().add(v(0, XR, 0)), UP, 0.14 * K, 0.045 * K, 0.09 * K, bolts));
  // A nude ionisation gauge: its filament and grid stand in a glass envelope.
  const base = X.y + XR + 0.14 * K;
  const envelope = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * K, 0.06 * K, 0.2 * K, 32), glass(0.4));
  envelope.position.set(X.x, base + 0.1 * K, X.z);
  const grid = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * K, 0.025 * K, 0.14 * K, 12, 4, true), own("gold", (m) => (m.wireframe = true)));
  grid.position.copy(envelope.position);
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.03 * K, 0.004 * K, 6, 24), material("gold"));
  filament.rotation.x = Math.PI / 2;
  filament.position.set(X.x, base + 0.1 * K, X.z);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * K, 0.065 * K, 0.05 * K, 32), material("cabinetDark"));
  cap.position.set(X.x, base + 0.225 * K, X.z);
  g.add(envelope, grid, filament, cap);
  return g;
}

function buildGetter(bolts: Bolts): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "getter-pump", true);
  const along = v(1, 0, 0);
  g.add(nipple(X.clone().add(v(XR, 0, 0)), along, 0.12 * K, 0.05 * K, 0.1 * K, bolts));
  // The non-evaporable getter cartridge reaches back into the arm; its
  // current connector sits on the blank flange.
  const cartridge = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * K, 0.035 * K, 0.1 * K, 20), material("darkSteel"));
  cartridge.rotation.z = Math.PI / 2;
  cartridge.position.set(X.x + XR + 0.12 * K + 0.07 * K, X.y, X.z);
  g.add(cartridge);
  return g;
}

/** The dispenser's current feedthrough on the front arm, and its cable away to the coil rack. */
function buildFeedthroughs(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "feedthroughs", true);
  const face = X.z + XR + 0.1 * K;
  const ceramic = plate({ radius: 0.06 * K, thickness: 0.035 * K, material: "ceramic" });
  ceramic.rotation.x = Math.PI / 2;
  ceramic.position.set(X.x, X.y, face + 0.018 * K);
  g.add(ceramic);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pin = rod({ radius: 0.006 * K, length: 0.05 * K, material: "gold" });
    pin.rotation.x = Math.PI / 2;
    pin.position.set(X.x + Math.cos(a) * 0.03 * K, X.y + Math.sin(a) * 0.03 * K, face + 0.06 * K);
    g.add(pin);
  }
  const plug = new THREE.Vector3(X.x, X.y, face + 0.09 * K);
  g.add(cable({ points: [plug, plug.clone().add(v(0, -0.03 * K, 0.08 * K)), v(X.x - 0.075 * K, TABLE_Y + 0.025 * K, plug.z + 0.16 * K), v(X.x - 0.3 * K, TABLE_Y + 0.0125 * K, plug.z + 0.2 * K)], radius: 0.011 * K, material: "cableJacket" }));
  return g;
}

/**
 * The dispenser: a strip of rubidium chromate on two of the feedthrough's
 * pins, inside the front arm, glowing dull orange while current runs.
 */
function buildDispenser(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "alkali-dispenser", true);
  const face = X.z + XR + 0.1 * K;
  const hot = own("oven", (m) => {
    m.emissive = new THREE.Color(categoryColor("rf"));
    m.emissiveIntensity = 0.45;
  });
  const pin = 0.03 * K * Math.SQRT1_2;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2 * pin + 0.004 * K, 0.009 * K, 0.11 * K), hot);
  strip.position.set(X.x, X.y - 0.01 * K, face - 0.075 * K);
  g.add(strip);
  // Its two legs are welded to the lower pins of the feedthrough.
  for (const sx of [-1, 1]) {
    g.add(cable({ points: [v(X.x + sx * pin, X.y - 0.01 * K, face - 0.02 * K), v(X.x + sx * pin, X.y - 0.015 * K, face - 0.005 * K), v(X.x + sx * pin, X.y - pin, face + 0.01 * K)], radius: 0.003 * K, material: "gold", segments: 10 }));
  }
  const halo = makeHalo(categoryColor("rf"), 0.12 * K, 0.4);
  halo.position.copy(strip.position);
  g.add(halo);
  return g;
}

/**
 * The bakeout jacket: heater tape and foil round the steel between the
 * cell and the cross, where the vacuum's water comes off. The cell itself is
 * baked in an oven box, not drawn.
 */
function buildJacket(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "bakeout-jacket", true);
  const from = FLANGE_X + CF_T;
  const to = X.x - XR - CF_T;
  const r = 0.066 * K;
  const foil = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, to - from, 32, 1, true),
    own("jacket", (m) => {
      m.transparent = true;
      m.opacity = 0.35;
      m.side = THREE.DoubleSide;
      m.depthWrite = false;
    }),
  );
  foil.rotation.z = Math.PI / 2;
  foil.position.set((from + to) / 2, 0, 0);
  g.add(foil);
  for (let x = from + 0.015 * K; x < to - 0.005 * K; x += 0.035 * K) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(r + 0.003 * K, 0.004 * K, 6, 32), material("copper"));
    band.rotation.y = Math.PI / 2;
    band.position.set(x, 0, 0);
    g.add(band);
  }
  return g;
}

// --------------------------------------------------------- coils and optics

/** A winding on a bobbin, as the lab draws it. */
function coil(innerRadius: number, outerRadius: number, width: number): THREE.Group {
  const g = new THREE.Group();
  const profile = [
    new THREE.Vector2(innerRadius, -width / 2),
    new THREE.Vector2(outerRadius, -width / 2),
    new THREE.Vector2(outerRadius, width / 2),
    new THREE.Vector2(innerRadius, width / 2),
    new THREE.Vector2(innerRadius, -width / 2),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 64), material("copper")));
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.RingGeometry(innerRadius - 0.01 * K, outerRadius + 0.02 * K, 64), own("anodised", (m) => (m.side = THREE.DoubleSide)));
    cheek.rotation.x = -Math.PI / 2;
    cheek.position.y = (s * width) / 2 + s * 0.004 * K;
    g.add(cheek);
  }
  return g;
}

/**
 * Context: the coil cage with the anti-Helmholtz pair above and below the
 * cell and the six rectangular bias frames, from the same numbers as the lab.
 * The coils have their own stage (MOT); here they are not tagged.
 */
function buildCoils(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "coil-cage-context";
  const cx = COIL_CAGE.x * K;
  const cz = COIL_CAGE.z * K;
  const top = COIL_CAGE.top * K;
  const corners: [number, number][] = [
    [-cx, -cz],
    [cx, -cz],
    [cx, cz],
    [-cx, cz],
  ];
  for (const [x, z] of corners) {
    g.add(member(v(x, TABLE_Y, z), v(x, top, z), { size: 0.045 * K, material: "extrusion" }));
  }
  for (let i = 0; i < 4; i += 1) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) % 4]!;
    g.add(member(v(ax, top, az), v(bx, top, bz), { size: 0.04 * K, material: "extrusion" }));
  }
  for (const s of [1, -1]) {
    const y = s * MOT_COILS.gap * K;
    const c = coil(MOT_COILS.inner * K, MOT_COILS.outer * K, MOT_COILS.thickness * K);
    c.position.set(0, y, 0);
    g.add(c);
    for (const [dx, dz] of corners) {
      const a = Math.atan2(dz, dx);
      g.add(member(v(dx, y, dz), v(Math.cos(a) * (MOT_COILS.outer - 0.01) * K, y, Math.sin(a) * (MOT_COILS.outer - 0.01) * K), { size: 0.03 * K, material: "extrusion" }));
    }
    // Water in and out, to the manifold under the table edge.
    for (const dz of [-0.04, 0.04]) {
      const lab = [
        [-MOT_COILS.outer + 0.02, null, -0.2 + dz],
        [-MOT_COILS.outer - 0.12, null, -COIL_CAGE.z - 0.05 + dz],
        [-COIL_CAGE.x - 0.2, TABLE_TOP + 0.08, -COIL_CAGE.z - 0.25 + dz],
        [-COIL_CAGE.x - 0.25, TABLE_TOP + 0.02, -0.75 + dz],
      ] as const;
      g.add(
        hose({
          points: lab.map(([x, ly, z]) => v(x * K, ly === null ? y : (ly - CELL.centre.y) * K, z * K)),
          radius: 0.012 * K,
          material: "rubber",
          segments: 40,
        }),
      );
    }
  }
  for (const f of biasFrames()) {
    const pts = frameCorners(f, K);
    for (let i = 0; i < 4; i += 1) g.add(member(pts[i]!, pts[(i + 1) % 4]!, { size: 0.026 * K, material: "copper" }));
    // The z frames are narrower than the cage and hang from it on short struts.
    if (f.axis === "z") for (const p of pts) g.add(member(p, v(Math.sign(p.x) * cx, p.y, p.z), { size: 0.022 * K, material: "extrusion" }));
  }
  const label = labelSprite("coil cage: MOT pair and bias frames", { height: LABEL, color: categoryColor("support"), align: "left" });
  label.position.set(cx + 0.03 * K, top + 0.04 * K, -cz);
  g.add(label);
  // The cage stands round the cell on every side, so it is sectioned with the
  // glass: the front uprights, the front bias frame and the near half of each
  // coil would otherwise stand between the camera and the atoms.
  section(g);
  return g;
}

/** Clips every mesh under `root` with the cut, sharing one clipped copy per surface. */
function section<T extends THREE.Object3D>(root: T): T {
  const copies = new Map<THREE.Material, THREE.Material>();
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const clip = (source: THREE.Material) => {
      let copy = copies.get(source);
      if (!copy) {
        copy = source.clone();
        copy.clippingPlanes = [CUT];
        copy.side = THREE.DoubleSide;
        copy.userData = { ...copy.userData, shared: false };
        copies.set(source, copy);
      }
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(clip) : clip(mesh.material);
  });
  return root;
}

/**
 * Context: the objective over the top window, outside the vacuum, through
 * the top coil's bore. It belongs to the lab stage; here it shows how close
 * the optics come to the atoms.
 */
function buildObjective(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "objective-context";
  const bottom = (OBJECTIVE.bottom - CELL.centre.y) * K;
  const length = OBJECTIVE.length * K;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius * 0.85 * K, OBJECTIVE.noseRadius * K, 0.08 * K, 40), material("darkSteel"));
  nose.position.set(0, bottom + 0.04 * K, 0);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius * K, OBJECTIVE.radius * K, length - 0.08 * K, 40), material("anodised"));
  barrel.position.set(0, bottom + 0.08 * K + (length - 0.08 * K) / 2, 0);
  const front = new THREE.Mesh(new THREE.CircleGeometry(OBJECTIVE.noseRadius * 0.8 * K, 32), glass(0.7));
  front.rotation.x = Math.PI / 2;
  front.position.set(0, bottom - 0.02, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry((OBJECTIVE.radius + 0.002) * K, 0.01 * K, 8, 40), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, bottom + 0.2 * K, 0);
  g.add(nose, barrel, front, ring);
  const label = labelSprite("objective, in air", { height: LABEL, color: categoryColor("support"), align: "left" });
  label.position.set((OBJECTIVE.radius + 0.04) * K, bottom + length - 0.03 * K, 0);
  g.add(label);
  return g;
}

// ------------------------------------------------------------------- atoms

/**
 * Where the atoms are trapped: a glow at the cell's centre and the six MOT
 * beams' directions from the spec, drawn short. The beams are untagged; the
 * group carries the id, once.
 */
function buildMotRegion(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "mot-region", true);
  const red = laser("cool-780").color;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), glowMaterial(red, 0.55));
  ball.userData.shared = false;
  g.add(ball);
  g.add(makeHalo(red, 1.9, 0.55));
  const mark = labelSprite("MOT region", { height: LABEL, color: categoryColor("atom") });
  mark.position.set(0, -0.75, 0.1);
  g.add(mark);
  motDirections().forEach((d, k) => {
    g.add(makeBeam({ id: `mot-stub-${k}`, laser: "cool-780", points: [d.clone().multiplyScalar(W * 0.62), v(0, 0, 0)], radius: 0.05, level: 0.6 }));
  });
  return g;
}

// ------------------------------------------------------------ pressure scale

/** The scale stands left of the coil cage, its labels in two columns to the right of the bar. */
const SCALE_X = -1.3 * K;
const SCALE_Z = 0;
/** Where the band names start: past the tick labels. */
const BAND_X = SCALE_X + 3.6;
const SCALE_TOP = 0.7 * K;
const SCALE_HEIGHT = 0.56 * K;

/** Pressure (mbar) to a height on the scale. */
export const pressureToY = (mbar: number) => SCALE_TOP - ((3 - Math.log10(Math.max(mbar, 1e-14))) / 17) * SCALE_HEIGHT;

function buildPressureScale(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "pressure-scale", true);
  const tone = categoryColor("vacuum");
  const bands: [number, number, number, string][] = [
    [3, 0, 0.2, "Atmosphere"],
    [0, -3, 0.4, "Rough vacuum"],
    [-3, -9, 0.65, "High vacuum"],
    [-9, -14, 0.95, "Ultra-high vacuum"],
  ];
  for (const [hi, lo, density, label] of bands) {
    const yHi = pressureToY(10 ** hi);
    const yLo = pressureToY(10 ** lo);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, yHi - yLo, 0.2),
      own("ceramic", (m) => {
        m.color = new THREE.Color(tone);
        m.transparent = true;
        m.opacity = density;
      }),
    );
    band.position.set(SCALE_X, (yHi + yLo) / 2, SCALE_Z);
    g.add(band);
    const text = labelSprite(label, { color: categoryColor("support"), height: LABEL, align: "left" });
    text.position.set(BAND_X, (yHi + yLo) / 2, SCALE_Z + 0.1);
    g.add(text);
  }
  for (const e of [3, 0, -3, -6, -9, -11, -13]) {
    const y = pressureToY(10 ** e);
    const tick = slab({ width: 0.7, height: 0.04, depth: 0.22, material: "darkSteel" });
    tick.position.set(SCALE_X + 0.45, y, SCALE_Z + 0.02);
    g.add(tick);
    const text = labelSprite(e === 3 ? "1000 mbar" : e === 0 ? "1 mbar" : `1e${e < 0 ? "-" : ""}${Math.abs(e)} mbar`, { height: LABEL, align: "left" });
    text.position.set(SCALE_X + 0.9, y, SCALE_Z + 0.1);
    g.add(text);
  }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 3), glowMaterial(categoryColor("rf")));
  marker.name = "pressure-marker";
  marker.rotation.z = Math.PI / 2;
  marker.position.set(SCALE_X - 0.45, pressureToY(1e-11), SCALE_Z + 0.15);
  g.add(marker);
  return g;
}

// ----------------------------------------------------------------- variants

/**
 * The 4 K variant: a copper radiation shield round the cell, sectioned like
 * the glass, on a cold finger that comes up from below through the bottom
 * coil's bore, where the objective does not need the room.
 */
function buildCryo(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "cryogenic-cell", true);
  const pad = 0.05 * K;
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(L + 2 * pad, W + 2 * pad, W + 2 * pad),
    own("copper", (m) => {
      m.transparent = true;
      m.opacity = 0.3;
      m.side = THREE.DoubleSide;
      m.depthWrite = false;
      m.clippingPlanes = [CUT];
    }),
  );
  const bottom = -W / 2 - pad;
  const headTop = TABLE_Y + 0.2 * K;
  const finger = rod({ radius: 0.03 * K, length: bottom - headTop, material: "copper" });
  finger.position.set(0, (bottom + headTop) / 2, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * K, 0.105 * K, 0.2 * K, 32), material("aluminium"));
  head.position.set(0, TABLE_Y + 0.1 * K, 0);
  g.add(shield, finger, head);
  return g;
}

/** The 2D MOT: a second glass chamber off the closed end, a differential pumping tube, and the push beam. */
function buildTwoDMot(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "two-d-mot", true);
  const cx = -L / 2 - 0.45 * K;
  const half = 0.175 * K;
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(2 * half, W, W), glass(0.24, [CUT]));
  chamber.position.set(cx, 0, 0);
  edges(chamber, 0.55);
  const gapLength = 0.45 * K - half;
  const tube = rod({ radius: 0.0175 * K, length: gapLength, material: "stainless" });
  tube.quaternion.setFromUnitVectors(UP, v(1, 0, 0));
  tube.position.set(-L / 2 - gapLength / 2, 0, 0);
  g.add(chamber, tube);
  // Its own four coils round the long axis.
  const off = W / 2 + 0.03 * K;
  for (const [y, z] of [[off, 0], [-off, 0], [0, off], [0, -off]] as const) {
    const bar = slab({ width: 1.7 * half, height: y === 0 ? 0.12 * K : 0.025 * K, depth: z === 0 ? 0.12 * K : 0.025 * K, material: "copper" });
    bar.position.set(cx, y, z);
    // Sectioned with the glass, or the front coil would hide the chamber.
    g.add(section(bar));
  }
  // Elongated beams across the chamber and the push beam along the tube, untagged.
  g.add(makeBeam({ id: "two-d-y", laser: "cool-780", points: [v(cx, 0.22 * K, 0), v(cx, -0.22 * K, 0)], radius: 0.025 * K, level: 0.85 }));
  g.add(makeBeam({ id: "two-d-z", laser: "cool-780", points: [v(cx, 0, 0.25 * K), v(cx, 0, -0.25 * K)], radius: 0.025 * K, level: 0.85 }));
  g.add(makeBeam({ id: "push", laser: "cool-780", points: [v(cx - 0.3 * K, 0, 0), v(0, 0, 0)], radius: 0.006 * K, level: 0.7 }));
  g.add(makeHalo(laser("cool-780").color, 0.1 * K, 0.5).translateX(cx));
  const mark = labelSprite("2D MOT", { height: LABEL, color: categoryColor("trap") });
  mark.position.set(cx, -W / 2 - 0.08 * K, 0.1);
  g.add(mark);
  return g;
}

/** A tapered solenoid off the closed end, the oven at its far end and the slowing beam along it. */
function buildZeemanSlower(): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "zeeman-slower", true);
  const x0 = -L / 2 - 0.08 * K;
  const length = 0.7 * K;
  for (let i = 0; i < 18; i += 1) {
    const t = i / 17;
    const r = (0.09 - 0.045 * t) * K;
    const winding = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011 * K, 8, 32), material("copper"));
    winding.rotation.y = Math.PI / 2;
    winding.position.set(x0 - 0.03 * K - t * (length - 0.06 * K), 0, 0);
    g.add(winding);
  }
  const tube = rod({ radius: 0.0225 * K, length, material: "stainless" });
  tube.quaternion.setFromUnitVectors(UP, v(1, 0, 0));
  tube.position.set(x0 - length / 2, 0, 0);
  const oven = rod({ radius: 0.055 * K, length: 0.12 * K, material: "oven" });
  oven.quaternion.setFromUnitVectors(UP, v(1, 0, 0));
  oven.position.set(x0 - length - 0.06 * K, 0, 0);
  g.add(tube, oven);
  g.add(makeBeam({ id: "slower", laser: "cool-780", points: [v(0.1 * K, 0, 0), v(x0 - length - 0.01 * K, 0, 0)], radius: 0.006 * K, level: 0.8 }));
  const mark = labelSprite("Zeeman slower", { height: LABEL, color: categoryColor("trap") });
  mark.position.set(x0 - length / 2, -0.14 * K, 0.1);
  g.add(mark);
  return g;
}
