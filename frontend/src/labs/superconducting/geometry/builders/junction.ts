import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { dotSprite } from "@lab-sc/engine/route";
import { material } from "../materials";
import { outline, slab } from "../primitives";
import { JUNCTION_SPEC as S } from "../specs/quantum.spec";

/**
 * The Josephson junction, magnified until the tunnel barrier is a visible
 * layer: superconductor / insulator / superconductor.
 *
 * The barrier's *drawn* thickness is exaggerated by a large factor. At true
 * proportion — a nanometre or two of oxide between electrodes hundreds of
 * nanometres across — it would be a sub-pixel line, and the one thing the user
 * came here to see would be invisible. The UI labels this exaggeration
 * explicitly rather than letting the picture imply a false geometry.
 */
export function buildJunction(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "junction-assembly", false);

  const halfBarrier = S.barrier.height / 2;
  const electrodeY = halfBarrier + S.electrode.height / 2;

  for (const [sign, id] of [
    [1, "junction-electrode-top"],
    [-1, "junction-electrode-bottom"],
  ] as const) {
    const electrode = slab({ ...S.electrode, material: "aluminiumFilm" });
    // A deliberate cutaway. Opaque electrodes would hide the condensate, which
    // is the thing this view exists to show; a pure mirror finish also renders
    // near-black with no room to reflect. Both are relaxed here, and the panel
    // labels the view as conceptual.
    const shell = (electrode.material as THREE.MeshStandardMaterial).clone();
    shell.transparent = true;
    shell.opacity = 0.34;
    shell.depthWrite = false;
    shell.metalness = 0.55;
    shell.roughness = 0.4;
    // Darker than the plain film: against paper a bright metal at low opacity
    // reads as nothing at all.
    shell.color = new THREE.Color(0x6b7686);
    shell.userData = { shared: false };
    electrode.material = shell;
    electrode.renderOrder = 3;
    electrode.position.y = sign * electrodeY;
    outline(electrode, { colour: 0x39414d, opacity: 0.65 });
    tagPart(electrode, id, true);
    root.add(electrode);

    // Cooper pairs shown as a condensate: paired points drifting inside the
    // superconductor. They are illustrative of pairing, not a literal
    // depiction of the wavefunction.
    root.add(cooperPairs(sign * electrodeY, id));
  }

  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(S.electrode.width * 0.98, S.barrier.height, S.electrode.depth * 0.98),
    (() => {
      const mat = material("oxide").clone();
      mat.transparent = true;
      mat.opacity = 0.5;
      mat.roughness = 0.9;
      mat.metalness = 0.05;
      mat.color = new THREE.Color(0x7d6ba0);
      // An amorphous insulator between two mirrors: it should read as a
      // hazy gap, not as the only solid in the frame.
      mat.emissive = new THREE.Color(0x1c1430);
      mat.emissiveIntensity = 0.25;
      return mat;
    })(),
  );
  tagPart(barrier, "tunnel-barrier", true);
  outline(barrier, { colour: 0x4b3d63, opacity: 0.55 });
  root.add(barrier);

  return root;
}

/**
 * Paired points inside an electrode.
 *
 * Two electrons bound into a Cooper pair are drawn adjacent and share a
 * colour, which is enough to carry the idea that charge moves in pairs — the
 * fact that makes the junction's supercurrent possible.
 */
function cooperPairs(y: number, owner: string): THREE.Points {
  const count = S.latticePoints;
  const positions = new Float32Array(count * 3);
  const colours = new Float32Array(count * 3);
  const warm = new THREE.Color("#1d5fa8");
  const cool = new THREE.Color("#5b3fae");
  const scratch = new THREE.Color();

  for (let i = 0; i < count; i += 2) {
    const x = (Math.random() - 0.5) * S.electrode.width * 0.9;
    const z = (Math.random() - 0.5) * S.electrode.depth * 0.9;
    const py = y + (Math.random() - 0.5) * S.electrode.height * 0.7;
    // Partner sits a short distance away — a pair, not a lone carrier.
    const dx = (Math.random() - 0.5) * 0.34;
    const dz = (Math.random() - 0.5) * 0.34;

    positions.set([x, py, z], i * 3);
    positions.set([x + dx, py, z + dz], (i + 1) * 3);

    scratch.copy(warm).lerp(cool, Math.random());
    colours.set([scratch.r, scratch.g, scratch.b], i * 3);
    colours.set([scratch.r, scratch.g, scratch.b], (i + 1) * 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.15,
      // Without a sprite, points render as hard squares — which read as
      // pixels rather than as particles.
      map: dotSprite(),
      alphaTest: 0.25,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  points.name = `${owner}-condensate`;
  return points;
}

export function JUNCTION_HOME() {
  return {
    position: new THREE.Vector3(7.4, 3.6, 10.4),
    target: new THREE.Vector3(0, 0, 0),
  };
}
