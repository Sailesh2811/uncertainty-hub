import * as THREE from "three";
import { material, type MaterialKey } from "./materials";
import { plateFace } from "./textures";

/**
 * Parametric building blocks.
 *
 * Almost every part of a dilution refrigerator is a body of revolution — a
 * plate, a can, a rod, a flange — which is why authoring this machine as code
 * is not a compromise. Each helper returns a mesh with its geometry already
 * positioned, so builders read as a parts list rather than as transform maths.
 */

/**
 * A stage plate: a chamfered disc whose two faces carry the machining.
 *
 * The rim is a lathe profile on the shared material; the faces are separate
 * discs with a per-radius texture of lathe rings, a tapped-hole grid and the
 * line-of-sight ports. They are children of the rim, so every transform,
 * highlight and explode offset applies to the whole plate at once.
 */
export function plate(options: {
  radius: number;
  thickness: number;
  material: MaterialKey;
  segments?: number;
}): THREE.Mesh {
  const { radius, thickness, segments = 72 } = options;
  const chamfer = Math.min(thickness * 0.35, radius * 0.02);
  const inner = radius - chamfer;

  const profile: THREE.Vector2[] = [
    new THREE.Vector2(inner, -thickness / 2),
    new THREE.Vector2(radius, -thickness / 2 + chamfer),
    new THREE.Vector2(radius, thickness / 2 - chamfer),
    new THREE.Vector2(inner, thickness / 2),
  ];
  const geometry = new THREE.LatheGeometry(profile, segments);
  geometry.computeVertexNormals();
  const rim = new THREE.Mesh(geometry, material(options.material));

  const base = material(options.material);
  const { map, roughness } = plateFace(radius);
  const faceMaterial = base.clone();
  faceMaterial.map = map;
  faceMaterial.roughnessMap = roughness;
  // The roughness map averages about 0.38; the scalar sets the ceiling.
  faceMaterial.roughness = Math.min(1, base.roughness * 2.4);
  faceMaterial.userData = { shared: false };

  for (const side of [1, -1] as const) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(inner, segments), faceMaterial);
    disc.rotation.x = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    disc.position.y = (side * thickness) / 2;
    disc.name = side === 1 ? "plate-top" : "plate-bottom";
    rim.add(disc);
  }
  return rim;
}

/**
 * A straight member between two points: a box beam (frame extrusion, cable
 * tray rail) or, with `round`, a rod or pipe.
 */
export function member(
  from: THREE.Vector3,
  to: THREE.Vector3,
  options: { size: number; material: MaterialKey; round?: boolean; depth?: number },
): THREE.Mesh {
  const length = from.distanceTo(to);
  const geometry = options.round
    ? new THREE.CylinderGeometry(options.size / 2, options.size / 2, length, 14)
    : new THREE.BoxGeometry(options.size, length, options.depth ?? options.size);
  const mesh = new THREE.Mesh(geometry, material(options.material));
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    to.clone().sub(from).normalize(),
  );
  return mesh;
}

/**
 * A flexible hose along a curve, drawn with a corrugation so it reads as the
 * braided stainless line it is rather than as a smooth pipe.
 */
export function hose(options: {
  points: THREE.Vector3[];
  radius: number;
  material?: MaterialKey;
  segments?: number;
}): THREE.Mesh {
  const { points, radius, segments = 64 } = options;
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const geometry = new THREE.TubeGeometry(curve, segments, radius, 10, false);
  // Ripple the radius along the length: a cheap corrugation that catches light.
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const ringSize = 11;
  const point = new THREE.Vector3();
  const centre = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    const ring = Math.floor(i / ringSize);
    const t = ring / segments;
    curve.getPointAt(Math.min(t, 1), centre);
    point.fromBufferAttribute(position, i);
    const ripple = 1 + 0.08 * Math.sin(ring * 2.2);
    point.sub(centre).multiplyScalar(ripple).add(centre);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material(options.material ?? "braid"));
}

/** An open-ended cylindrical radiation shield / vacuum can. */
export function shieldCan(options: {
  radius: number;
  height: number;
  material: MaterialKey;
  segments?: number;
  closedTop?: boolean;
  opacity?: number;
}): THREE.Mesh {
  const { radius, height, segments = 56, closedTop = false } = options;
  const geometry = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    segments,
    1,
    !closedTop,
  );
  const base = material(options.material);
  // Shields must be see-through when the machine is opened up, so they get
  // their own instance rather than the shared one.
  const mat = base.clone();
  mat.side = THREE.DoubleSide;
  if (options.opacity !== undefined && options.opacity < 1) {
    mat.transparent = true;
    mat.opacity = options.opacity;
    mat.depthWrite = false;
  }
  return new THREE.Mesh(geometry, mat);
}

/** A structural support rod between two stages. */
export function rod(options: {
  radius: number;
  length: number;
  material: MaterialKey;
}): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(options.radius, options.radius, options.length, 12);
  return new THREE.Mesh(geometry, material(options.material));
}

/** Places `count` copies of `make` evenly around a circle of `radius`. */
export function ringArray(
  count: number,
  radius: number,
  make: (index: number, angle: number) => THREE.Object3D,
  phase = 0,
): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = phase + (i / count) * Math.PI * 2;
    const node = make(i, angle);
    node.position.x += Math.cos(angle) * radius;
    node.position.z += Math.sin(angle) * radius;
    out.push(node);
  }
  return out;
}

/**
 * A coaxial line drawn as a tube along a curve. Real cryogenic wiring runs in
 * bundles of semi-rigid coax with thermalisation clamps at each stage; a tube
 * along a spline is the honest conceptual stand-in.
 */
export function coaxRun(options: {
  points: THREE.Vector3[];
  radius?: number;
  material?: MaterialKey;
  segments?: number;
}): THREE.Mesh {
  const { points, radius = 0.012, segments = 48 } = options;
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4);
  const geometry = new THREE.TubeGeometry(curve, segments, radius, 7, false);
  return new THREE.Mesh(geometry, material(options.material ?? "coax"));
}

/** An inline component on a coax line — attenuator, filter, isolator. */
export function inlineBlock(options: {
  length: number;
  radius: number;
  material: MaterialKey;
}): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(options.radius, options.radius, options.length, 10);
  return new THREE.Mesh(geometry, material(options.material));
}

/** A flat rectangular slab: substrate, board, chip, enclosure wall. */
export function slab(options: {
  width: number;
  depth: number;
  height: number;
  material: MaterialKey;
}): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(options.width, options.height, options.depth);
  return new THREE.Mesh(geometry, material(options.material));
}

/**
 * A patterned film on the chip surface.
 *
 * Drawn as a thin box rather than a plane. A plane is single-sided, has no
 * edge to catch a highlight, and reads as a flat sticker; the film really does
 * have thickness, and giving it a hair of one is what makes the lithography
 * read as metal on a substrate.
 */
export function trace(options: {
  width: number;
  depth: number;
  material: MaterialKey;
  y: number;
  thickness?: number;
}): THREE.Mesh {
  const thickness = options.thickness ?? Math.min(options.width, options.depth) * 0.16;
  const geometry = new THREE.BoxGeometry(options.width, thickness, options.depth);
  const mesh = new THREE.Mesh(geometry, material(options.material));
  mesh.position.y = options.y + thickness / 2;
  return mesh;
}

/** A wirebond arc between two points. */
export function wirebond(from: THREE.Vector3, to: THREE.Vector3, rise = 0.06): THREE.Mesh {
  const mid = from.clone().lerp(to, 0.5);
  mid.y += rise;
  const curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());
  const geometry = new THREE.TubeGeometry(curve, 14, 0.004, 5, false);
  return new THREE.Mesh(geometry, material("aluminiumFilm"));
}

/**
 * Adds a drawn edge to a mesh.
 *
 * A translucent solid on a dark ground keeps its silhouette from the
 * background; on paper it does not, and the form dissolves. Outlining the
 * hard edges restores it — and reads as technical illustration rather than
 * as a rendering trick, which is what this subject wants.
 *
 * The line is parented to the mesh, so it inherits every transform, fade and
 * exploded-view offset for free.
 */
export function outline(
  mesh: THREE.Mesh,
  options: { colour?: THREE.ColorRepresentation; opacity?: number; threshold?: number } = {},
): THREE.Mesh {
  const edges = new THREE.EdgesGeometry(mesh.geometry, options.threshold ?? 24);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({
      color: options.colour ?? 0x3d3428,
      transparent: true,
      opacity: options.opacity ?? 0.5,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  line.name = "outline";
  line.renderOrder = 4;
  mesh.add(line);
  return mesh;
}

/** Disposes every geometry under a subtree without touching shared materials. */
export function disposeGeometries(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as Partial<THREE.Mesh>;
    mesh.geometry?.dispose();
  });
}

/**
 * Cuts a solid open along a plane so its interior can be seen.
 *
 * Everything that matters inside a dilution refrigerator happens inside a
 * sealed metal pot, which leaves three options: draw the pot and hide the
 * physics, draw the physics and omit the pot, or cut the pot in half. Technical
 * illustration has always taken the third, and the renderer already has local
 * clipping enabled for it.
 *
 * The material is cloned first. The shared cache is one instance per surface,
 * so setting `clippingPlanes` on it would section every copper object in the
 * scene — including ones in stages that have not been built yet. The clone is
 * flagged unshared so stage teardown frees it.
 */
export function cutaway(
  mesh: THREE.Mesh,
  plane: THREE.Plane,
  options: { outline?: boolean; liner?: boolean } = {},
): THREE.Mesh {
  const source = mesh.material as THREE.Material;
  const clone = source.clone();
  clone.clippingPlanes = [plane];
  clone.side = THREE.DoubleSide;
  clone.userData = { ...clone.userData, shared: false };
  mesh.material = clone;

  // A lining, and it is not decoration.
  //
  // These vessels are copper, and a metal has no diffuse response — everything
  // you see on one is a reflection of its surroundings. The inside of a can has
  // no surroundings, so the far wall of a cut-open pot renders as very nearly
  // black, and the contents the cut was made to reveal are lost against it. A
  // pale, matte inner surface is what cutaway illustration has always drawn,
  // and it is also physically reasonable: the inside of a machined pot is not
  // polished.
  if (options.liner !== false) {
    const geometry = mesh.geometry.clone();
    const lining = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0xd9cdb9,
        metalness: 0.05,
        roughness: 0.85,
        side: THREE.BackSide,
        clippingPlanes: [plane],
        userData: { shared: false },
      }),
    );
    lining.scale.setScalar(0.995);
    lining.name = "liner";
    mesh.add(lining);
  }

  // A clipped solid has no cap: you see straight through the cut face to the
  // inside of the far wall. Double-siding is what makes that wall read as a
  // wall, and the drawn edge is what keeps the cut itself legible on paper.
  if (options.outline !== false) outline(mesh, { opacity: 0.42 });
  return mesh;
}

/**
 * A body of fluid: a translucent cylinder standing in a vessel.
 *
 * `depthWrite` stays off so one fluid seen through another does not punch a
 * hole in it — two phases in the same pot have to be visible at once for the
 * boundary between them to mean anything.
 */
export function fluidColumn(options: {
  radius: number;
  height: number;
  material: MaterialKey;
  opacity?: number;
  segments?: number;
}): THREE.Mesh {
  const { radius, height, segments = 40 } = options;
  const geometry = new THREE.CylinderGeometry(radius, radius, height, segments, 1, true);
  const mat = material(options.material).clone();
  mat.transparent = true;
  mat.opacity = options.opacity ?? 0.28;
  mat.depthWrite = false;
  mat.side = THREE.DoubleSide;
  mat.metalness = 0.05;
  mat.roughness = 0.2;
  mat.userData = { shared: false };
  return new THREE.Mesh(geometry, mat);
}
