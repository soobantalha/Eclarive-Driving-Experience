import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Batch opaque, static siblings within one visibility cell. Keep dynamic props independent.
export function batchScenery(group: THREE.Group) {
  const batches = new Map<string, THREE.Mesh[]>();
  for (const item of group.children) {
    if (
      !(item instanceof THREE.Mesh) ||
      item.children.length ||
      Array.isArray(item.material) ||
      item.material.transparent ||
      !item.visible
    )
      continue;
    const key = [
      item.material.uuid,
      item.castShadow,
      item.receiveShadow,
      !!item.geometry.index,
      Object.keys(item.geometry.attributes).sort(),
    ].join('/');
    const list = batches.get(key) ?? [];
    list.push(item);
    batches.set(key, list);
  }
  for (const list of batches.values()) {
    if (list.length < 3) continue;
    const first = list[0];
    const geometry = mergeGeometries(
      list.map((mesh) => {
        mesh.updateMatrix();
        return mesh.geometry.clone().applyMatrix4(mesh.matrix);
      }),
    );
    if (!geometry) continue;
    const batch = new THREE.Mesh(geometry, first.material);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    group.remove(...list);
    group.add(batch);
  }
}

export function boulevardPalm(x: number, z: number, seed: number, leaf: THREE.Material) {
  const geometry = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j < 15; j++) {
    const angle = j * 2.4 + seed;
    const radius = 1.6 + 1.25 * Math.abs(Math.sin(seed + j));
    const drop = j % 3 === 0 ? 1.6 : 0.6;
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        r = t * radius,
        h = 5.78 + 3.6 * t * (1 - t) - drop * t;
      const w = 0.29 * Math.sin(t * Math.PI);
      const start = vertices.length / 3;
      for (const side of [-1, 0, 1]) {
        vertices.push(
          x + r * Math.cos(angle) - side * w * Math.sin(angle),
          h - Math.abs(side) * w * 0.57,
          z + r * Math.sin(angle) + side * w * Math.cos(angle),
        );
      }
      if (i) for (const k of [start, start + 1]) indices.push(k - 3, k - 2, k, k, k - 2, k + 1);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, leaf);
}
