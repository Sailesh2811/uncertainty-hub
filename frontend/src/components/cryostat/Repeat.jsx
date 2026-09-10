import { useRef, useLayoutEffect } from 'react'
import * as THREE from 'three'

/**
 * Instanced hardware: bolts, clamps, connectors, anything repeated.
 *
 * `items` is a list of [x, y, z, yaw, pitch, roll, scale], where `scale` is
 * either a number or [sx, sy, sz]. One draw call per call site, which is what
 * makes it affordable to put a fastener at every joint in the machine — there
 * are a few thousand of them now.
 *
 * The scale channel earns its keep on parts that differ only in one dimension:
 * the thirty structural rods are one geometry at six azimuths and five
 * heights, so scaling y turns thirty draw calls into one.
 *
 * Yaw is a true rotation, not an azimuth. Use `radialYaw(a)` from ./layout to
 * convert — see the note there on why passing the raw azimuth is wrong.
 */
export default function Repeat({ items, material, children }) {
  const ref = useRef()

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new THREE.Object3D()
    items.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2])
      o.rotation.set(p[4] ?? 0, p[3] ?? 0, p[5] ?? 0)
      const s = p[6]
      if (Array.isArray(s)) o.scale.set(s[0], s[1], s[2])
      else o.scale.setScalar(s ?? 1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])

  if (!items.length) return null
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      material={material}
      castShadow
      receiveShadow
    >
      {children}
    </instancedMesh>
  )
}
