import * as THREE from "three";

/**
 * The room the machine stands in: walls, a suspended ceiling with light
 * panels, and the things every real lab has on its walls (a door with a
 * vision panel, an exit sign, an extinguisher, a whiteboard, a clock, a cable
 * ladder, hazard signage). It is drawn from the bounds of the equipment, so it
 * fits each lab without copying a single position from the lab specs.
 *
 * Three rules keep it from getting in the way:
 *
 * 1. Each wall shows only while the camera is on its inner side. Looking in
 *    from outside, the near walls (and everything hung on them) disappear, so
 *    the machine is never behind plaster; the far walls stay as the backdrop.
 *    The ceiling shows only while the camera is below it.
 * 2. Nothing here is a part. It lives in the environment group, so it is never
 *    picked, highlighted, exploded or given a marker.
 * 3. It is only on the room stage; a chip does not stand in a room.
 *
 * Every surface is a procedural canvas texture, so there is no image to ship,
 * and every colour comes from the lab's tokens through `RoomColors`.
 */

export type RoomColors = { wall: number; ceiling: number; trim: number; light: number };
export type RoomDressing = "cryogenic" | "laser";

export type RoomOptions = {
  /** The equipment's bounds, in scene units. */
  bounds: THREE.Box3;
  /** The floor height the equipment stands on. */
  floorY: number;
  metresPerUnit: number;
  colors: RoomColors;
  dressing: RoomDressing;
  /** Clear floor between the equipment and each wall, in metres. */
  marginMetres?: number;
};

type Wall = { group: THREE.Group; point: THREE.Vector3; normal: THREE.Vector3 };

export class RoomShell {
  readonly group = new THREE.Group();
  private walls: Wall[] = [];
  private ceiling = new THREE.Group();
  private ceilingY = 0;
  private disposables: { dispose(): void }[] = [];
  private wallMaterial: THREE.MeshStandardMaterial;
  private ceilingMaterial: THREE.MeshStandardMaterial;
  private trimMaterial: THREE.MeshStandardMaterial;
  private lightMaterial: THREE.MeshStandardMaterial;
  private readonly probe = new THREE.Vector3();

  constructor(options: RoomOptions) {
    const { bounds, floorY, metresPerUnit, colors, dressing } = options;
    const m = (metres: number) => metres / metresPerUnit;
    const margin = m(options.marginMetres ?? 1.6);
    const minX = bounds.min.x - margin;
    const maxX = bounds.max.x + margin;
    const minZ = bounds.min.z - margin;
    const maxZ = bounds.max.z + margin;
    // A lab ceiling is about three metres up; a tall machine gets clearance.
    this.ceilingY = Math.max(floorY + m(3.2), bounds.max.y + m(0.5));
    const height = this.ceilingY - floorY;
    this.group.name = "room-shell";

    const plaster = this.track(plasterTexture());
    this.wallMaterial = this.track(
      // A little self-light, so a wall grazed by the warm key light stays paint
      // rather than going to mud.
      new THREE.MeshStandardMaterial({ color: colors.wall, map: plaster, roughness: 0.94, metalness: 0, emissive: colors.wall, emissiveIntensity: 0.14 }),
    );
    const tile = this.track(ceilingTexture());
    this.ceilingMaterial = this.track(
      new THREE.MeshStandardMaterial({ color: colors.ceiling, map: tile, roughness: 0.96, metalness: 0 }),
    );
    this.trimMaterial = this.track(new THREE.MeshStandardMaterial({ color: colors.trim, roughness: 0.7, metalness: 0.1 }));
    this.lightMaterial = this.track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: colors.light, emissiveIntensity: 0.9, roughness: 0.4 }),
    );

    // ---------------------------------------------------------------- walls
    const back = this.addWall(new THREE.Vector3((minX + maxX) / 2, floorY, minZ), new THREE.Vector3(0, 0, 1), maxX - minX, height, m);
    this.addWall(new THREE.Vector3((minX + maxX) / 2, floorY, maxZ), new THREE.Vector3(0, 0, -1), maxX - minX, height, m);
    const left = this.addWall(new THREE.Vector3(minX, floorY, (minZ + maxZ) / 2), new THREE.Vector3(1, 0, 0), maxZ - minZ, height, m);
    const right = this.addWall(new THREE.Vector3(maxX, floorY, (minZ + maxZ) / 2), new THREE.Vector3(-1, 0, 0), maxZ - minZ, height, m);

    // -------------------------------------------------------------- ceiling
    this.buildCeiling(minX, maxX, minZ, maxZ, m);

    // -------------------------------------------------------------- fixtures
    const leftLength = maxZ - minZ;
    // The way in: a door near the front of the left wall, with its exit sign,
    // an extinguisher, and the hazard sign every lab door carries. Along the
    // left wall, local x points toward the back, so the front end is negative.
    const doorAt = -(leftLength / 2 - m(1.4));
    this.addDoor(left, doorAt, m);
    this.addSign(left, doorAt, m(2.35), m(0.4), m(0.16), exitSignTexture(), true);
    this.addExtinguisher(left, doorAt - m(1.0), m);
    this.addSign(left, doorAt + m(0.95), m(1.55), m(0.36), m(0.5), hazardTexture(dressing), false);
    if (dressing === "cryogenic") {
      // Helium boils off into the room's air if a line fails, so a cryogenic
      // lab has an oxygen monitor by the door.
      this.addPanelBox(left, doorAt + m(1.6), m(1.5), m(0.22), m(0.28), oxygenMonitorTexture(), m);
    }

    // The working wall: a whiteboard and a clock.
    const rightLength = maxZ - minZ;
    this.addWhiteboard(right, -rightLength * 0.12, m);
    this.addClock(right, -rightLength * 0.12, m(2.45), m);

    // Services: a cable ladder high along the back wall, and for the
    // cryogenic lab the helium recovery line beside it.
    this.addCableLadder(back, maxX - minX, height - m(0.35), m);
    if (dressing === "cryogenic") this.addPipeRun(back, maxX - minX, height - m(0.75), m);
    if (dressing === "laser") this.addSign(back, -(maxX - minX) * 0.3, m(1.9), m(0.36), m(0.5), hazardTexture("laser"), false);
  }

  /** Recolours for light or dark mode. */
  applyColors(colors: RoomColors) {
    this.wallMaterial.color.setHex(colors.wall);
    this.wallMaterial.emissive.setHex(colors.wall);
    this.ceilingMaterial.color.setHex(colors.ceiling);
    this.trimMaterial.color.setHex(colors.trim);
    this.lightMaterial.emissive.setHex(colors.light);
  }

  /** Hides each wall the camera is outside of, and the ceiling from above. */
  sync(camera: THREE.Camera) {
    if (!this.group.visible) return;
    const position = camera.getWorldPosition(this.probe);
    for (const wall of this.walls) {
      const inside = position.clone().sub(wall.point).dot(wall.normal) > 0;
      wall.group.visible = inside;
    }
    this.ceiling.visible = position.y < this.ceilingY;
  }

  dispose() {
    this.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    for (const item of this.disposables) item.dispose();
    this.disposables = [];
    this.group.removeFromParent();
  }

  // ------------------------------------------------------------ builders

  private track<T extends { dispose(): void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  /**
   * A wall group whose local frame has x along the wall, y up from the floor
   * and z out of the wall into the room, so fixtures are placed in metres
   * along and up the wall without caring which wall it is.
   */
  private addWall(point: THREE.Vector3, normal: THREE.Vector3, length: number, height: number, m: (x: number) => number): Wall {
    const group = new THREE.Group();
    group.position.copy(point);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    const geometry = new THREE.PlaneGeometry(length, height);
    geometry.translate(0, height / 2, 0);
    // Plaster seams every 1.2 m: the texture is one panel wide.
    const uv = geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (length / m(1.2)), uv.getY(i) * (height / m(1.2)));
    const plane = new THREE.Mesh(geometry, this.wallMaterial);
    plane.name = "room-wall";
    group.add(plane);
    // Skirting, a hand's height of darker trim where the wall meets the floor.
    const skirting = new THREE.Mesh(new THREE.BoxGeometry(length, m(0.1), m(0.02)), this.trimMaterial);
    skirting.position.set(0, m(0.05), m(0.01));
    group.add(skirting);
    this.group.add(group);
    const wall = { group, point: point.clone(), normal: normal.clone() };
    this.walls.push(wall);
    return wall;
  }

  private buildCeiling(minX: number, maxX: number, minZ: number, maxZ: number, m: (x: number) => number) {
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const geometry = new THREE.PlaneGeometry(width, depth);
    geometry.rotateX(Math.PI / 2);
    const uv = geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (width / m(1.2)), uv.getY(i) * (depth / m(1.2)));
    const plane = new THREE.Mesh(geometry, this.ceilingMaterial);
    plane.position.set((minX + maxX) / 2, this.ceilingY, (minZ + maxZ) / 2);
    plane.name = "room-ceiling";
    this.ceiling.add(plane);

    // 600 mm LED panels in a regular grid, one tile in three, drawn as one
    // instanced mesh so the whole ceiling costs a single draw call.
    const step = m(1.8);
    const cols = Math.max(1, Math.floor(width / step));
    const rows = Math.max(1, Math.floor(depth / step));
    const panel = new THREE.PlaneGeometry(m(0.58), m(0.58));
    panel.rotateX(Math.PI / 2);
    const lights = new THREE.InstancedMesh(panel, this.lightMaterial, cols * rows);
    const matrix = new THREE.Matrix4();
    let index = 0;
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const x = minX + (width - (cols - 1) * step) / 2 + c * step;
        const z = minZ + (depth - (rows - 1) * step) / 2 + r * step;
        matrix.makeTranslation(x, this.ceilingY - m(0.005), z);
        lights.setMatrixAt(index, matrix);
        index += 1;
      }
    }
    lights.name = "room-lights";
    this.ceiling.add(lights);
    this.group.add(this.ceiling);
  }

  private box(wall: Wall, w: number, h: number, d: number, material: THREE.Material, x: number, y: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, d / 2);
    wall.group.add(mesh);
    return mesh;
  }

  private addDoor(wall: Wall, along: number, m: (x: number) => number) {
    const leaf = this.track(new THREE.MeshStandardMaterial({ color: 0x8a93a8, roughness: 0.6, metalness: 0.2 }));
    const glass = this.track(new THREE.MeshStandardMaterial({ color: 0x1b2333, roughness: 0.1, metalness: 0.4 }));
    const frame = this.trimMaterial;
    const w = m(1.0);
    const h = m(2.1);
    const t = m(0.06);
    this.box(wall, w + 2 * t, t, m(0.06), frame, along, h + t / 2);
    this.box(wall, t, h, m(0.06), frame, along - w / 2 - t / 2, h / 2);
    this.box(wall, t, h, m(0.06), frame, along + w / 2 + t / 2, h / 2);
    this.box(wall, w, h, m(0.04), leaf, along, h / 2);
    this.box(wall, m(0.22), m(0.6), m(0.045), glass, along + w * 0.18, m(1.45));
    // A lever handle at a metre.
    this.box(wall, m(0.14), m(0.025), m(0.08), frame, along - w * 0.36, m(1.02));
  }

  private addSign(wall: Wall, along: number, y: number, w: number, h: number, texture: THREE.Texture, glow: boolean) {
    this.track(texture);
    const material = this.track(
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.6,
        emissive: glow ? 0xffffff : 0x000000,
        emissiveMap: glow ? texture : null,
        emissiveIntensity: glow ? 0.8 : 0,
      }),
    );
    this.box(wall, w, h, Math.min(w, h) * 0.06, material, along, y);
  }

  private addPanelBox(wall: Wall, along: number, y: number, w: number, h: number, texture: THREE.Texture, m: (x: number) => number) {
    this.track(texture);
    const face = this.track(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }));
    const body = this.track(new THREE.MeshStandardMaterial({ color: 0xe8eaee, roughness: 0.6 }));
    const mesh = this.box(wall, w, h, m(0.08), body, along, y);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.9), face);
    front.position.set(0, 0, m(0.041));
    mesh.add(front);
  }

  private addExtinguisher(wall: Wall, along: number, m: (x: number) => number) {
    const red = this.track(new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.35, metalness: 0.1 }));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(m(0.08), m(0.08), m(0.5), 20), red);
    body.position.set(along, m(0.75), m(0.11));
    wall.group.add(body);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(m(0.03), m(0.05), m(0.08), 12), this.trimMaterial);
    head.position.set(along, m(1.04), m(0.11));
    wall.group.add(head);
    this.box(wall, m(0.1), m(0.12), m(0.02), this.trimMaterial, along, m(0.86));
  }

  private addWhiteboard(wall: Wall, along: number, m: (x: number) => number) {
    const texture = this.track(whiteboardTexture());
    const board = this.track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: texture, roughness: 0.25 }));
    this.box(wall, m(1.86), m(1.06), m(0.03), this.trimMaterial, along, m(1.5));
    const face = this.box(wall, m(1.8), m(1.0), m(0.035), board, along, m(1.5));
    face.position.z = m(0.02);
    this.box(wall, m(1.6), m(0.03), m(0.07), this.trimMaterial, along, m(0.98));
  }

  private addClock(wall: Wall, along: number, y: number, m: (x: number) => number) {
    const texture = this.track(clockTexture());
    const face = this.track(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }));
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(m(0.16), m(0.16), m(0.04), 32), this.trimMaterial);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(along, y, m(0.02));
    wall.group.add(rim);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(m(0.145), 32), face);
    dial.position.set(along, y, m(0.041));
    wall.group.add(dial);
  }

  private addCableLadder(wall: Wall, length: number, y: number, m: (x: number) => number) {
    const steel = this.track(new THREE.MeshStandardMaterial({ color: 0x9aa1ad, roughness: 0.45, metalness: 0.7 }));
    const span = length - m(0.4);
    for (const z of [m(0.12), m(0.42)]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span, m(0.06), m(0.02)), steel);
      rail.position.set(0, y, z);
      wall.group.add(rail);
    }
    const rungs = Math.floor(span / m(0.3));
    const rung = new THREE.BoxGeometry(m(0.025), m(0.02), m(0.3));
    const instanced = new THREE.InstancedMesh(rung, steel, rungs);
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < rungs; i += 1) {
      matrix.makeTranslation(-span / 2 + (i + 0.5) * (span / rungs), y - m(0.02), m(0.27));
      instanced.setMatrixAt(i, matrix);
    }
    wall.group.add(instanced);
    // A loose bundle of cable along the ladder.
    const cable = this.track(new THREE.MeshStandardMaterial({ color: 0x2b3240, roughness: 0.8 }));
    const bundle = new THREE.Mesh(new THREE.CylinderGeometry(m(0.05), m(0.05), span, 10), cable);
    bundle.rotation.z = Math.PI / 2;
    bundle.position.set(0, y + m(0.03), m(0.22));
    wall.group.add(bundle);
  }

  private addPipeRun(wall: Wall, length: number, y: number, m: (x: number) => number) {
    const steel = this.track(new THREE.MeshStandardMaterial({ color: 0xc5cbd3, roughness: 0.3, metalness: 0.85 }));
    const band = this.track(new THREE.MeshStandardMaterial({ color: 0xd9a400, roughness: 0.5 }));
    const span = length - m(0.4);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(m(0.04), m(0.04), span, 14), steel);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, y, m(0.16));
    wall.group.add(pipe);
    // Clamps every 1.5 m, and an identification band every 3 m (helium
    // recovery lines are marked so nobody vents into them).
    const count = Math.floor(span / m(1.5));
    for (let i = 0; i <= count; i += 1) {
      const x = -span / 2 + (i * span) / Math.max(count, 1);
      this.box(wall, m(0.04), m(0.12), m(0.16), steel, x, y);
      if (i % 2 === 1) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(m(0.043), m(0.043), m(0.12), 14), band);
        ring.rotation.z = Math.PI / 2;
        ring.position.set(x + m(0.4), y, m(0.16));
        wall.group.add(ring);
      }
    }
  }
}

// ------------------------------------------------------------- textures

function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g) draw(g);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A seeded generator, so the plaster looks the same on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Painted plaster: near white, faint mottling, and one panel seam. */
function plasterTexture() {
  return canvasTexture(
    256,
    256,
    (g) => {
      const random = seeded(7);
      g.fillStyle = "rgb(246,246,246)";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i += 1) {
        const shade = 228 + Math.floor(random() * 26);
        g.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
        g.fillRect(random() * 256, random() * 256, 1 + random() * 3, 1 + random() * 3);
      }
      g.fillStyle = "rgba(0,0,0,0.07)";
      g.fillRect(0, 0, 2, 256);
    },
    true,
  );
}

/** A 600 mm suspended ceiling tile in its grid, two by two per texture. */
function ceilingTexture() {
  return canvasTexture(
    256,
    256,
    (g) => {
      const random = seeded(11);
      g.fillStyle = "rgb(244,244,242)";
      g.fillRect(0, 0, 256, 256);
      // Fissured mineral fibre.
      for (let i = 0; i < 1800; i += 1) {
        g.fillStyle = "rgba(0,0,0,0.05)";
        g.fillRect(random() * 256, random() * 256, 1, 1 + random() * 2);
      }
      g.fillStyle = "rgba(120,124,132,0.55)";
      for (const p of [0, 128]) {
        g.fillRect(p, 0, 3, 256);
        g.fillRect(0, p, 256, 3);
      }
    },
    true,
  );
}

function signTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  return canvasTexture(width, height, (g) => {
    g.textAlign = "center";
    g.textBaseline = "middle";
    draw(g);
  });
}

function exitSignTexture() {
  return signTexture(256, 100, (g) => {
    g.fillStyle = "rgb(0,135,72)";
    g.fillRect(0, 0, 256, 100);
    g.fillStyle = "white";
    g.font = "bold 46px sans-serif";
    g.fillText("EXIT", 150, 52);
    // The running figure, reduced to a door and an arrow.
    g.fillRect(28, 26, 30, 50);
    g.fillStyle = "rgb(0,135,72)";
    g.fillRect(34, 32, 18, 44);
    g.fillStyle = "white";
    g.beginPath();
    g.moveTo(70, 40);
    g.lineTo(92, 51);
    g.lineTo(70, 62);
    g.fill();
  });
}

function hazardTexture(kind: RoomDressing) {
  return signTexture(180, 250, (g) => {
    g.fillStyle = "white";
    g.fillRect(0, 0, 180, 250);
    g.fillStyle = "rgb(250,204,21)";
    g.beginPath();
    g.moveTo(90, 18);
    g.lineTo(166, 150);
    g.lineTo(14, 150);
    g.closePath();
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "rgb(20,20,20)";
    g.stroke();
    g.fillStyle = "rgb(20,20,20)";
    if (kind === "laser") {
      // The laser starburst.
      g.beginPath();
      g.arc(90, 104, 10, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 4;
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(90 + Math.cos(a) * 16, 104 + Math.sin(a) * 16);
        g.lineTo(90 + Math.cos(a) * 30, 104 + Math.sin(a) * 30);
        g.stroke();
      }
      g.fillRect(90, 101, 70, 6);
    } else {
      // A snowflake: extreme cold.
      g.lineWidth = 6;
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI;
        g.beginPath();
        g.moveTo(90 - Math.cos(a) * 32, 106 - Math.sin(a) * 32);
        g.lineTo(90 + Math.cos(a) * 32, 106 + Math.sin(a) * 32);
        g.stroke();
      }
    }
    const lines = kind === "laser" ? ["LASER", "CONTROLLED AREA"] : ["CRYOGENIC", "OXYGEN DEPLETION"];
    g.font = "bold 20px sans-serif";
    g.fillText(lines[0], 90, 182);
    g.font = "bold 14px sans-serif";
    g.fillText(lines[1], 90, 210);
  });
}

function oxygenMonitorTexture() {
  return signTexture(160, 200, (g) => {
    g.fillStyle = "rgb(236,238,242)";
    g.fillRect(0, 0, 160, 200);
    g.fillStyle = "rgb(18,26,40)";
    g.fillRect(20, 24, 120, 64);
    g.fillStyle = "rgb(94,234,212)";
    g.font = "bold 34px monospace";
    g.fillText("20.9", 80, 58);
    g.fillStyle = "rgb(40,40,40)";
    g.font = "bold 16px sans-serif";
    g.fillText("O2 %", 80, 112);
    g.fillStyle = "rgb(22,163,74)";
    g.beginPath();
    g.arc(56, 156, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgb(200,200,200)";
    g.beginPath();
    g.arc(104, 156, 10, 0, Math.PI * 2);
    g.fill();
  });
}

/** A whiteboard with yesterday's working left on it. */
function whiteboardTexture() {
  return canvasTexture(512, 284, (g) => {
    g.fillStyle = "rgb(250,251,252)";
    g.fillRect(0, 0, 512, 284);
    g.lineCap = "round";
    g.strokeStyle = "rgba(37,64,170,0.75)";
    g.lineWidth = 3;
    // A ket, a Bloch circle and a decay curve, drawn rather than written.
    g.beginPath();
    g.arc(110, 140, 62, 0, Math.PI * 2);
    g.moveTo(48, 140);
    g.lineTo(172, 140);
    g.moveTo(110, 78);
    g.lineTo(110, 202);
    g.moveTo(110, 140);
    g.lineTo(150, 96);
    g.stroke();
    g.strokeStyle = "rgba(190,40,40,0.7)";
    g.beginPath();
    g.moveTo(240, 70);
    g.lineTo(240, 220);
    g.lineTo(470, 220);
    g.moveTo(244, 80);
    for (let x = 0; x <= 220; x += 6) g.lineTo(244 + x, 80 + 136 * (1 - Math.exp(-x / 60)));
    g.stroke();
    g.fillStyle = "rgba(37,64,170,0.75)";
    g.font = "italic 26px serif";
    g.textAlign = "left";
    g.fillText("T1", 420, 120);
    g.fillText("|0>  |1>", 40, 250);
  });
}

function clockTexture() {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = "white";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgb(30,30,30)";
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      g.lineWidth = i % 3 === 0 ? 5 : 2;
      g.beginPath();
      g.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
      g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58);
      g.stroke();
    }
    // Ten past ten, the clockmaker's time.
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(64 + Math.cos(-2.6) * 30, 64 + Math.sin(-2.6) * 30);
    g.moveTo(64, 64);
    g.lineTo(64 + Math.cos(-0.55) * 44, 64 + Math.sin(-0.55) * 44);
    g.stroke();
  });
}
