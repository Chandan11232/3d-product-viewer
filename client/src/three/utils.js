import * as THREE from 'three';

/** Recursively frees GPU resources (geometries, materials, textures) held by an object tree. */
export function disposeObject(root) {
  root?.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry?.dispose();
    const materials = [
      ...toArray(node.material),
      ...toArray(node.userData.originalMaterial),
    ];
    new Set(materials).forEach(disposeMaterial);
  });
}

export function disposeMaterial(material) {
  if (!material) return;
  Object.values(material).forEach((value) => {
    if (value?.isTexture) value.dispose();
  });
  material.dispose();
}

export const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);

/** Collects quick statistics used by the "Model info" panel. */
export function collectStats(root) {
  let meshes = 0;
  let triangles = 0;
  const materials = new Set();

  root.traverse((node) => {
    if (!node.isMesh) return;
    meshes += 1;
    const { index, attributes } = node.geometry;
    triangles += (index ? index.count : attributes.position?.count ?? 0) / 3;
    toArray(node.material).forEach((m) => materials.add(m.uuid));
  });

  return { meshes, triangles: Math.round(triangles), materials: materials.size };
}

/**
 * Wraps a model in a pivot group that centres it at the origin and scales it so its
 * largest dimension equals `targetSize`. Any model, at any unit scale, frames identically,
 * which also keeps hotspot coordinates stable between sessions.
 */
export function normalizeModel(model, targetSize) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;

  model.position.sub(center);

  const pivot = new THREE.Group();
  pivot.name = 'ModelPivot';
  pivot.add(model);
  pivot.scale.setScalar(targetSize / maxDim);

  return { pivot, height: (size.y / maxDim) * targetSize };
}
