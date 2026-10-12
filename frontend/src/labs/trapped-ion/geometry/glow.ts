import * as THREE from "three";

let halo: THREE.Texture | null = null;

/** A soft radial falloff, shared. Used for ion halos and the lit points of fluorescence. */
export function haloTexture(): THREE.Texture {
  if (halo) return halo;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.85)");
  g.addColorStop(0.5, "rgba(255,255,255,0.22)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  halo = new THREE.CanvasTexture(canvas);
  halo.colorSpace = THREE.SRGBColorSpace;
  halo.userData.shared = true;
  return halo;
}

/**
 * A sprite halo in a colour. Normal blending with a saturated colour, not
 * additive: additive glow vanishes on the cream ground.
 */
export function makeHalo(color: THREE.ColorRepresentation, size: number, opacity = 0.9): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloTexture(), color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  sprite.scale.set(size, size, 1);
  return sprite;
}
