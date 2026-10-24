import * as THREE from "three";
import { floorTiles } from "@lab-sc/geometry/textures";
import { roomColors, sceneColors } from "../../shared/labTheme";
import { RoomShell, type RoomOptions } from "../../shared/roomShell";

/**
 * Aerial perspective. Light enough that the whole installation, seen from
 * the establishing view about twenty units out, keeps its contrast; the far
 * edge of the floor still dissolves into the page.
 */
const ROOM_FOG = 0.017;

/**
 * Lighting and environment: a bright studio, not a dark hall.
 *
 * Structurally this follows the Anatomy reference — a small hand-authored rig
 * plus one PMREM bake of a procedurally generated gradient, so there is no HDR
 * file to download and no per-frame environment cost. Every constant differs.
 *
 * The decisive point for this subject: the machine is made of metals, and a
 * metal has no diffuse response at all — everything you see on a gold plate is
 * a reflection of its surroundings. In a dark room there is nothing to
 * reflect, so the machine renders as a silhouette of near-black shapes and
 * the detail that makes it legible is simply absent. Lighting it from a bright
 * environment is what makes the plates read as plated metal, gives the steel
 * its edges, and lets the whole assembly sit as a solid object on the page.
 */
export class SceneEnvironment {
  readonly group = new THREE.Group();
  private environmentMap: THREE.Texture;
  private floorTexture: THREE.Texture | null = null;
  private floorMaterial: THREE.MeshStandardMaterial | null = null;
  private room: RoomShell | null = null;
  private roomWanted = true;
  private roomScale = true;
  private disposables: { dispose(): void }[] = [];
  /** The page colour (--scene-ground), shared by the clear colour and the fog. */
  private ground = sceneColors().ground;

  constructor(
    private scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
  ) {
    this.group.name = "environment";
    scene.add(this.group);

    this.buildLights();
    this.environmentMap = this.bakeEnvironment(renderer);
    scene.environment = this.environmentMap;
    scene.environmentIntensity = 1.0;
    // Aerial perspective toward the paper colour, so distant racks recede
    // into the page rather than ending at a hard edge.
    scene.fog = new THREE.FogExp2(this.ground, ROOM_FOG);
  }

  /**
   * Light or dark: re-reads the ground and floor tokens. The softbox the
   * metals reflect is left alone on purpose (see bakeEnvironment).
   */
  applyTheme() {
    const { ground, floor } = sceneColors();
    this.ground = ground;
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(ground);
    this.floorMaterial?.color.setHex(floor);
    this.room?.applyColors(roomColors());
  }

  private buildLights() {
    // Low ambient: in a dark hall most of the form should come from directional
    // light and the environment reflection, not from a flat lift.
    const ambient = new THREE.AmbientLight(0xbfd4ee, 0.18);
    ambient.name = "ambient";
    this.add(ambient);
    const hemisphere = new THREE.HemisphereLight(0xa8c4e8, 0x0a1018, 0.42);
    hemisphere.name = "hemisphere";
    this.add(hemisphere);

    const key = new THREE.DirectionalLight(0xeaf2ff, 1.5);
    key.name = "key";
    key.position.set(6.4, 5.2, 5.0);
    this.add(key);

    // Cool fill from the opposite side keeps the shadowed half readable
    // without washing out the specular that sells polished metal.
    const fill = new THREE.DirectionalLight(0x9ec0ea, 0.7);
    fill.name = "fill";
    fill.position.set(-6.2, 2.4, 4.1);
    this.add(fill);

    // Rim separates the machine's silhouette from the near-black background.
    const rim = new THREE.DirectionalLight(0xbcd4ff, 1.5);
    rim.name = "rim";
    rim.position.set(-3.4, 4.6, -6.8);
    this.add(rim);

    // A faint cold uplight at the base, reading as the cold end of the machine.
    const cold = new THREE.PointLight(0x5aa8f0, 0.9, 6, 2);
    cold.name = "cold-glow";
    cold.position.set(0, -2.4, 1.6);
    this.add(cold);
  }

  /**
   * A softbox: bright overhead, warm cream at the horizon, slightly deeper
   * below. This is what the metals actually reflect, so it does more for the
   * machine's legibility than any of the lights do. One PMREM bake, then the
   * source data is released.
   */
  private bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
    const width = 16;
    const height = 64;
    const data = new Uint8Array(width * height * 4);

    const sky = new THREE.Color(0xfbfcff);
    const horizon = new THREE.Color(0xe9edf3);
    const floor = new THREE.Color(0xa7aec2);
    const mixed = new THREE.Color();

    for (let y = 0; y < height; y += 1) {
      const v = y / (height - 1); // 0 = top
      if (v < 0.5) {
        mixed.copy(sky).lerp(horizon, Math.pow(v / 0.5, 1.6));
      } else {
        mixed.copy(horizon).lerp(floor, Math.pow((v - 0.5) / 0.5, 0.55));
      }
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        data[i] = mixed.r * 255;
        data[i + 1] = mixed.g * 255;
        data[i + 2] = mixed.b * 255;
        data[i + 3] = 255;
      }
    }

    const source = new THREE.DataTexture(data, width, height);
    source.mapping = THREE.EquirectangularReflectionMapping;
    source.colorSpace = THREE.SRGBColorSpace;
    source.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const texture = pmrem.fromEquirectangular(source).texture;
    pmrem.dispose();
    source.dispose();
    return texture;
  }

  /**
   * A large, very dark reflective floor. It exists to catch a hint of the
   * machine's reflection — that is what makes a dark scene read as a room
   * rather than as a void — and to receive the baked contact shadow.
   */
  addFloor(y: number, radius = 26) {
    const geometry = new THREE.CircleGeometry(radius, 64);
    geometry.rotateX(-Math.PI / 2);
    // A pale, almost matte floor a shade below the page, so the machine sits
    // ON something without the ground competing for attention. The contact
    // shadow does the work of anchoring it.
    // Raised-floor tiles, 600 mm square: two scene units. The texture holds
    // four by four tiles, and CircleGeometry's UVs span the diameter.
    const tiles = floorTiles(Math.round((radius * 2) / 8));
    const material = new THREE.MeshStandardMaterial({
      map: tiles,
      // A shade below the page, never above it. The floor is the largest
      // surface in frame, so if it renders brighter than the paper the canvas
      // reads as a lighter rectangle sitting on the page.
      color: sceneColors().floor,
      roughness: 0.94,
      metalness: 0.02,
      // Kept low deliberately: a floor that reflects the softbox turns into a
      // second light source and greys out the paper it is meant to be part of.
      envMapIntensity: 0.28,
    });
    this.floorMaterial = material;
    const floor = new THREE.Mesh(geometry, material);
    floor.name = "floor";
    floor.position.y = y;
    floor.receiveShadow = false;
    this.add(floor);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTexture(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        toneMapped: false,
        // Multiply, so the shadow darkens the floor instead of painting a
        // grey disc over it. Three requires premultiplied alpha for this
        // blend mode and warns on every frame otherwise.
        blending: THREE.MultiplyBlending,
        premultipliedAlpha: true,
      }),
    );
    shadow.name = "contact-shadow";
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = y + 0.004;
    shadow.renderOrder = 1;
    this.add(shadow);
    return floor;
  }

  /** Baked radial falloff. Real shadow mapping would cost a second pass over
   *  the whole machine every frame for a read this reproduces for free. */
  private contactShadowTexture(): THREE.Texture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(
      size / 2, size / 2, size * 0.05,
      size / 2, size / 2, size * 0.5,
    );
    gradient.addColorStop(0, "rgba(11, 15, 42, 0.62)");
    gradient.addColorStop(0.4, "rgba(11, 15, 42, 0.26)");
    gradient.addColorStop(1, "rgba(11, 15, 42, 0)");
    // Multiply blending needs white where nothing should change.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.floorTexture = texture;
    return texture;
  }

  private add(object: THREE.Object3D) {
    this.group.add(object);
    if ("dispose" in object && typeof object.dispose === "function") {
      this.disposables.push(object as unknown as { dispose(): void });
    }
  }

  /**
   * Lighting presets per scale.
   *
   * A room and a tunnel barrier cannot share a lighting rig. At room scale the
   * machine reads as an object in a dark hall: low ambient, hard key, long
   * falloff. At micro scale there is no room, no floor and no horizon — a
   * mirror-finish metal with nothing to reflect simply goes black. So the
   * micro preset raises ambient and fill substantially and kills the fog,
   * giving the electrodes something to be lit by.
   */
  /** Builds the room around the equipment (see shared/roomShell). Once. */
  addRoom(options: Omit<RoomOptions, "colors">) {
    if (this.room) return;
    this.room = new RoomShell({ ...options, colors: roomColors() });
    this.group.add(this.room.group);
    this.updateRoomVisibility();
  }

  /** The room belongs to the outermost stage only: a chip is not in a room. */
  setRoomVisible(visible: boolean) {
    this.roomWanted = visible;
    this.updateRoomVisibility();
  }

  /** Called before each render: hides the walls the camera is outside of. */
  syncRoom(camera: THREE.Camera) {
    this.room?.sync(camera);
  }

  private updateRoomVisibility() {
    if (this.room) this.room.group.visible = this.roomWanted && this.roomScale;
  }

  setPreset(kind: "room" | "micro") {
    const room = kind === "room";
    const set = (name: string, intensity: number) => {
      const light = this.group.getObjectByName(name) as THREE.Light | undefined;
      if (light) light.intensity = intensity;
    };
    set("ambient", room ? 0.42 : 0.5);
    set("hemisphere", room ? 0.75 : 0.7);
    set("key", room ? 1.9 : 1.45);
    set("fill", room ? 0.85 : 1.0);
    set("rim", room ? 0.8 : 0.9);
    // The decisive control at micro scale. A metal has no diffuse response, so
    // raising the lights does nothing for a mirror-finish electrode — all of
    // its colour comes from the environment. With no room to reflect, it
    // simply renders black until the probe itself is brightened.
    this.scene.environmentIntensity = room ? 1.0 : 1.3;
    this.scene.fog = room ? new THREE.FogExp2(this.ground, ROOM_FOG) : null;
    this.roomScale = room;
    this.updateRoomVisibility();
    for (const name of ["floor", "contact-shadow"]) {
      const object = this.group.getObjectByName(name);
      if (object) object.visible = room;
    }
  }

  /** Recolours the base uplight, used when the active stage changes. */
  setColdGlow(color: THREE.ColorRepresentation, intensity?: number) {
    const light = this.group.getObjectByName("cold-glow") as THREE.PointLight | undefined;
    if (!light) return;
    light.color.set(color);
    if (intensity !== undefined) light.intensity = intensity;
  }

  dispose() {
    this.scene.environment = null;
    this.scene.fog = null;
    this.environmentMap.dispose();
    this.floorTexture?.dispose();
    this.room?.dispose();
    this.room = null;
    for (const item of this.disposables) item.dispose();
    this.group.traverse((child) => {
      const mesh = child as Partial<THREE.Mesh>;
      mesh.geometry?.dispose();
      const material = mesh.material;
      if (!material) return;
      (Array.isArray(material) ? material : [material]).forEach((m) => m.dispose());
    });
    this.group.removeFromParent();
    this.group.clear();
  }
}
