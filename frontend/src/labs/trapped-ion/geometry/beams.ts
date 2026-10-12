import * as THREE from "three";
import { laser, type LaserId } from "@lab-ti/data/lasers";
import { quality } from "@lab-ti/systems/quality";
import { beamMaterial, ribbonMaterial } from "./shaders/beam";
import { tagPart } from "@lab-ti/engine/PartRegistry";

/**
 * Beams and fields as geometry.
 *
 * A beam is a polyline of straight segments (mirrors make the corners), built
 * as one merged tube with the distance along the path stored per vertex, which
 * is what lets the shader draw continuous dashes and hatching across corners.
 */

export type BeamSpec = {
  /** Unique id within the stage. */
  id: string;
  laser: LaserId;
  points: THREE.Vector3[];
  radius?: number;
  /** Component the beam selects when clicked, if any. */
  part?: string;
  /** Initial level: 1 on, about 0.2 dim, 0 off. */
  level?: number;
};

export type BeamMeta = { id: string; laser: LaserId; level: number };

/** One merged tube along a polyline, with aDist and aAngle attributes. */
export function beamGeometry(points: THREE.Vector3[], radius: number, radial: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const dist: number[] = [];
  const angle: number[] = [];
  const index: number[] = [];
  let travelled = 0;
  const up = new THREE.Vector3(0, 1, 0);
  const alt = new THREE.Vector3(1, 0, 0);

  for (let s = 0; s < points.length - 1; s += 1) {
    const a = points[s]!.clone();
    const b = points[s + 1]!.clone();
    const dir = b.clone().sub(a);
    const length = dir.length();
    if (length < 1e-9) continue;
    dir.normalize();
    // Overlap interior corners so the joint is filled, not notched.
    if (s > 0) a.addScaledVector(dir, -radius * 0.8);
    if (s < points.length - 2) b.addScaledVector(dir, radius * 0.8);
    const n1 = new THREE.Vector3().crossVectors(dir, Math.abs(dir.dot(up)) > 0.95 ? alt : up).normalize();
    const n2 = new THREE.Vector3().crossVectors(dir, n1).normalize();
    const base = positions.length / 3;
    const startDist = travelled - (s > 0 ? radius * 0.8 : 0);
    for (let ring = 0; ring < 2; ring += 1) {
      const p = ring === 0 ? a : b;
      const d = ring === 0 ? startDist : startDist + a.distanceTo(b);
      for (let k = 0; k <= radial; k += 1) {
        const th = (k / radial) * Math.PI * 2;
        const nx = Math.cos(th);
        const ny = Math.sin(th);
        const normal = n1.clone().multiplyScalar(nx).addScaledVector(n2, ny);
        positions.push(p.x + normal.x * radius, p.y + normal.y * radius, p.z + normal.z * radius);
        normals.push(normal.x, normal.y, normal.z);
        dist.push(d);
        angle.push(th);
      }
    }
    const row = radial + 1;
    for (let k = 0; k < radial; k += 1) {
      index.push(base + k, base + k + row, base + k + 1, base + k + 1, base + k + row, base + k + row + 1);
    }
    travelled += length;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aDist", new THREE.Float32BufferAttribute(dist, 1));
  geometry.setAttribute("aAngle", new THREE.Float32BufferAttribute(angle, 1));
  geometry.setIndex(index);
  return geometry;
}

/** A flat strip along a polyline for radio and microwave fields. */
export function ribbonGeometry(points: THREE.Vector3[], width: number, step = 0.03): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.2);
  const length = curve.getLength();
  const count = Math.max(8, Math.ceil(length / step));
  const positions: number[] = [];
  const normals: number[] = [];
  const dist: number[] = [];
  const side: number[] = [];
  const index: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= count; i += 1) {
    const u = i / count;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    // The strip lies across the horizontal; the ripple displaces along up.
    const across = new THREE.Vector3().crossVectors(t, up);
    if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
    across.normalize();
    for (const s of [-1, 1]) {
      positions.push(p.x + across.x * width * s, p.y + across.y * width * s, p.z + across.z * width * s);
      normals.push(0, 1, 0);
      dist.push(u * length);
      side.push(s);
    }
  }
  for (let i = 0; i < count; i += 1) {
    const k = i * 2;
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("aDist", new THREE.Float32BufferAttribute(dist, 1));
  geometry.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  geometry.setIndex(index);
  return geometry;
}

/** Builds a beam or ribbon mesh ready to add to a stage. */
export function makeBeam(spec: BeamSpec): THREE.Mesh {
  const l = laser(spec.laser);
  const radius = spec.radius ?? 0.018;
  let mesh: THREE.Mesh;
  if (l.style === "ribbon") {
    const geometry = ribbonGeometry(spec.points, radius * 2.2);
    mesh = new THREE.Mesh(geometry, ribbonMaterial(l, 38, radius * 1.2));
  } else {
    const geometry = beamGeometry(spec.points, radius, quality().beamSegments);
    // Pattern wavelength scales with the beam so thin and fat beams look alike.
    mesh = new THREE.Mesh(geometry, beamMaterial(l, 1 / (radius * 9)));
  }
  mesh.name = `beam:${spec.id}`;
  mesh.renderOrder = 3;
  const meta: BeamMeta = { id: spec.id, laser: spec.laser, level: spec.level ?? 1 };
  mesh.userData.beam = meta;
  (mesh.material as THREE.ShaderMaterial).uniforms.uLevel!.value = meta.level;
  if (spec.part) tagPart(mesh, spec.part, true);
  return mesh;
}
