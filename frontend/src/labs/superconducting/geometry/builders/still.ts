import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { dotSprite } from "@lab-sc/engine/route";
import { cutaway, fluidColumn, outline } from "../primitives";
import { material } from "../materials";
import { STILL_STAGE as S } from "../specs/dilution.spec";

/**
 * Inside the still.
 *
 * The mixing chamber gets the attention, but nothing happens there unless
 * something keeps pulling ³He out of the dilute phase, and this is the thing
 * that does it. The still is held near 0.7 K and pumped. At that temperature
 * the vapour pressure of ⁴He has collapsed almost to nothing while ³He's has
 * not, so what leaves is almost entirely ³He — even though what is sitting in
 * the pot is almost entirely ⁴He.
 *
 * That inversion is the whole stage, and it is drawn rather than asserted: the
 * liquid population is overwhelmingly one colour, the vapour above it is
 * overwhelmingly the other, and the two are in the same frame. Removing ³He
 * here is what leaves the dilute phase downstream unsaturated, and the osmotic
 * gradient that results is what drives ³He across the boundary two metres
 * below. No pump touches the mixing chamber.
 */
export function buildStill(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "still-assembly", false);

  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius, S.vessel.radius, S.vessel.height, 48),
    material("copper"),
  );
  cutaway(shell, plane);
  shell.name = "still-shell";
  root.add(shell);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius * 1.06, S.vessel.radius * 1.06, 0.2, 48),
    material("goldCopper"),
  );
  lid.position.y = S.vessel.height / 2 + 0.1;
  cutaway(lid, plane, { liner: false });
  lid.name = "still-lid";
  root.add(lid);

  const base = lid.clone();
  base.position.y = -S.vessel.height / 2 - 0.1;
  base.name = "still-base";
  root.add(base);

  const liquidHeight = S.vessel.height * S.liquidFraction;
  const liquidTop = -S.vessel.height / 2 + liquidHeight;

  const liquid = fluidColumn({
    radius: S.vessel.radius * 0.94,
    height: liquidHeight,
    material: "he4Superfluid",
    opacity: 0.2,
  });
  liquid.position.y = -S.vessel.height / 2 + liquidHeight / 2;
  tagPart(liquid, "still-liquid", true);
  liquid.add(
    populate({
      radius: S.vessel.radius * 0.9,
      height: liquidHeight,
      counts: [
        { colour: "#9cc6d4", count: S.liquid.he4, size: 0.13 },
        { colour: "#5d4fa8", count: S.liquid.he3, size: 0.2 },
      ],
    }),
  );
  root.add(liquid);

  // The surface. Selectable, because "which side of this line an atom is on"
  // is the question the whole stage answers.
  const surface = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius * 0.94, S.vessel.radius * 0.94, 0.05, 48),
    material("he4Superfluid"),
  );
  const surfaceMaterial = (surface.material as THREE.MeshStandardMaterial).clone();
  surfaceMaterial.transparent = true;
  surfaceMaterial.opacity = 0.55;
  surfaceMaterial.depthWrite = false;
  surfaceMaterial.side = THREE.DoubleSide;
  surfaceMaterial.userData = { shared: false };
  surface.material = surfaceMaterial;
  surface.position.y = liquidTop;
  outline(surface, { opacity: 0.5 });
  tagPart(surface, "still-surface", true);
  root.add(surface);

  const vapourHeight = S.vessel.height - liquidHeight;
  const vapour = fluidColumn({
    radius: S.vessel.radius * 0.94,
    height: vapourHeight,
    material: "he3Concentrated",
    opacity: 0.1,
  });
  vapour.position.y = liquidTop + vapourHeight / 2;
  tagPart(vapour, "still-vapour", true);
  vapour.add(
    populate({
      radius: S.vessel.radius * 0.9,
      height: vapourHeight,
      counts: [
        { colour: "#5d4fa8", count: S.vapour.he3, size: 0.2 },
        { colour: "#9cc6d4", count: S.vapour.he4, size: 0.13 },
      ],
    }),
  );
  root.add(vapour);

  root.add(buildHeater());
  root.add(buildFilmBurner(liquidTop));
  root.add(buildInlets());

  return root;
}

/**
 * The heater.
 *
 * The only knob on the whole refrigerator that an operator regularly turns.
 * More heat boils off more ³He, which raises the circulation rate — up to the
 * point where the exchangers can no longer precool the returning stream and
 * base temperature gets worse instead of better.
 */
function buildHeater(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "still-heater", true);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(S.heater.radius, S.heater.radius, S.heater.height, 28),
    material("darkSteel"),
  );
  body.position.y = -S.vessel.height / 2 + S.heater.height / 2 + 0.06;
  outline(body, { opacity: 0.4 });
  group.add(body);

  // The resistive element, wound round it.
  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(S.heater.radius * 1.15, 0.045, 8, 36),
    material("steel"),
  );
  coil.rotation.x = Math.PI / 2;
  coil.position.y = body.position.y;
  group.add(coil);
  return group;
}

/**
 * The film-flow restriction.
 *
 * Superfluid ⁴He creeps up any wall it touches as a film about thirty
 * nanometres thick, and would climb out of the still, reach the warm pumping
 * line and evaporate there — carrying away ⁴He that the machine needs and
 * loading the still with heat it does not. The orifice narrows the perimeter
 * the film can travel along. It is a small part that makes the difference
 * between a working refrigerator and one that never gets cold.
 */
function buildFilmBurner(liquidTop: number): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "film-burner", true);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(S.filmBurner.radius, S.filmBurner.radius * 1.5, S.filmBurner.height, 28, 1, true),
    material("goldCopper"),
  );
  const mat = (ring.material as THREE.MeshStandardMaterial).clone();
  mat.side = THREE.DoubleSide;
  mat.userData = { shared: false };
  ring.material = mat;
  ring.position.y = liquidTop + (S.vessel.height - (liquidTop + S.vessel.height / 2)) * 0.55;
  outline(ring, { opacity: 0.45 });
  group.add(ring);
  return group;
}

/** The pumping line out of the top, and the dilute line arriving from below. */
function buildInlets(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "still-ports", false);

  const pump = new THREE.Mesh(
    new THREE.CylinderGeometry(S.pumpBore, S.pumpBore, 1.8, 26, 1, true),
    material("steel"),
  );
  const mat = (pump.material as THREE.MeshStandardMaterial).clone();
  mat.transparent = true;
  mat.opacity = 0.42;
  mat.side = THREE.DoubleSide;
  mat.userData = { shared: false };
  pump.material = mat;
  pump.position.y = S.vessel.height / 2 + 0.9;
  pump.name = "still-pump-port";
  group.add(pump);

  const diluteIn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.4, 20),
    material("he3Dilute"),
  );
  diluteIn.position.set(-S.vessel.radius * 0.55, -S.vessel.height / 2 - 0.6, 0);
  diluteIn.name = "still-dilute-inlet";
  group.add(diluteIn);

  const concentratedThrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, S.vessel.height * 1.4, 18),
    material("he3Concentrated"),
  );
  concentratedThrough.position.set(S.vessel.radius * 0.62, 0, -S.vessel.radius * 0.4);
  concentratedThrough.name = "still-concentrated-throughway";
  group.add(concentratedThrough);

  return group;
}

/**
 * Scatters two species through a cylinder at the stated proportions.
 *
 * Static: this stage is about a ratio, not about motion, and a drifting cloud
 * would invite the reader to count arrivals rather than read the mixture. The
 * proportions come from the spec and are the honest ones.
 */
function populate(options: {
  radius: number;
  height: number;
  counts: { colour: string; count: number; size: number }[];
}): THREE.Group {
  const group = new THREE.Group();
  group.name = "species";
  for (const species of options.counts) {
    const positions = new Float32Array(species.count * 3);
    for (let i = 0; i < species.count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * options.radius;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = (Math.random() - 0.5) * options.height;
      positions[i * 3 + 2] = Math.sin(angle) * r;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: new THREE.Color(species.colour),
        size: species.size,
        map: dotSprite(),
        alphaTest: 0.2,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    points.renderOrder = 11;
    group.add(points);
  }
  return group;
}

/** As with the mixing chamber: framed into the half of the view the console
 *  is not using, with the liquid surface high enough to read against it. */
export function STILL_HOME() {
  return {
    position: new THREE.Vector3(4.2, -0.6, 13.4),
    target: new THREE.Vector3(0, -2.0, 0),
  };
}
