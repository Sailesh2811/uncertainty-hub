import * as THREE from "three";
import { material, type MaterialKey } from "./materials";

/**
 * Parametric building blocks.
 *
 * Most of a vacuum system and an optical table is bodies of revolution and
 * boxes (flanges, tubes, mounts, breadboards), which is why authoring this
 * machine as code is not a compromise. Each helper returns a mesh with its
 * geometry already positioned, so builders read as a parts list rather than as
 * transform maths.
 */

/** A flange or plate: a disc with a chamfered edge. */
export function plate(options: {
  radius: number;
  thickness: number;
  material: MaterialKey;
  segments?: number;
}): THREE.Mesh {
  const { radius, thickness, segments = 64 } = options;
  const chamfer = Math.min(thickness * 0.35, radius * 0.02);

  // A lathe profile gives the chamfer for the same cost as a plain cylinder.
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0, -thickness / 2),
    new THREE.Vector2(radius - chamfer, -thickness / 2),
    new THREE.Vector2(radius, -thickness / 2 + chamfer),
    new THREE.Vector2(radius, thickness / 2 - chamfer),
    new THREE.Vector2(radius - chamfer, thickness / 2),
    new THREE.Vector2(0, thickness / 2),
  ];
  const geometry = new THREE.LatheGeometry(profile, segments);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material(options.material));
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

/** An open-ended cylindrical shell: a shield, a tube, a can. */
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
  // Shells must be see-through when the machine is opened up, so they get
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

/** A rod or post. */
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
 * A cable or fibre drawn as a tube along a smooth curve through `points`. A
 * tube along a spline is the honest conceptual stand-in for a bundle.
 */
export function cable(options: {
  points: THREE.Vector3[];
  radius?: number;
  material?: MaterialKey;
  segments?: number;
}): THREE.Mesh {
  const { points, radius = 0.012, segments = 48 } = options;
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4);
  const geometry = new THREE.TubeGeometry(curve, segments, radius, 7, false);
  return new THREE.Mesh(geometry, material(options.material ?? "cable"));
}

/** A flat rectangular slab: board, chip, housing, enclosure wall. */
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
 * The inside of a vacuum chamber is the point of the vacuum stage, which
 * leaves three options: draw the chamber and hide the trap, draw the trap and
 * omit the chamber, or cut the chamber in half. Technical illustration has
 * always taken the third, and the renderer already has local clipping enabled
 * for it.
 *
 * The material is cloned first. The shared cache is one instance per surface,
 * so setting `clippingPlanes` on it would section every steel object in the
 * scene, including ones in stages that have not been built yet. The clone is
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

  // A lining, and it is not decoration. A polished metal has no diffuse
  // response: everything you see on one is a reflection of its surroundings.
  // The inside of a chamber has no surroundings, so the far wall of a cut-open
  // chamber renders very nearly black, and the trap the cut was made to reveal
  // is lost against it. A pale, matte inner surface is what cutaway
  // illustration has always drawn.
  if (options.liner !== false) {
    const geometry = mesh.geometry.clone();
    const lining = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        // Electropolished steel seen from inside: pale, cool and soft.
        color: 0xc8cdd4,
        metalness: 0.2,
        roughness: 0.6,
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
  // wall, and the drawn edge keeps the cut itself legible on paper.
  if (options.outline !== false) outline(mesh, { opacity: 0.42 });
  return mesh;
}

/**
 * A text label as a sprite, for scales and annotations that live in the scene.
 * The canvas texture is owned by the sprite and freed with it.
 */
export function labelSprite(
  text: string,
  options: { color?: string; height?: number; align?: "left" | "center" | "right" } = {},
): THREE.Sprite {
  const height = options.height ?? 0.4;
  const canvas = document.createElement("canvas");
  const scale = 3;
  const ctx0 = canvas.getContext("2d")!;
  ctx0.font = `600 ${28 * scale}px ui-sans-serif, system-ui, sans-serif`;
  const width = Math.ceil(ctx0.measureText(text).width) + 16 * scale;
  canvas.width = width;
  canvas.height = 40 * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.font = `600 ${28 * scale}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = options.color ?? "#0b0f2a";
  ctx.textBaseline = "middle";
  const align = options.align ?? "center";
  ctx.textAlign = align;
  ctx.fillText(text, align === "left" ? 8 * scale : align === "right" ? width - 8 * scale : width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  );
  sprite.scale.set((canvas.width / canvas.height) * height, height, 1);
  sprite.center.set(align === "left" ? 0 : align === "right" ? 1 : 0.5, 0.5);
  return sprite;
}
