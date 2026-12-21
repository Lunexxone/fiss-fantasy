'use strict';

// === 3. Builder Voxel (Karakter / Dunia / Musuh) ===
const boxGeoCache = new Map();
const matCache = new Map();
const edgeLineMat = new THREE.LineBasicMaterial({ color: 0x161922, transparent: true, opacity: 0.28 });

function getBoxGeo(w, h, d) {
  const k = `${w}_${h}_${d}`;
  if (!boxGeoCache.has(k)) boxGeoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return boxGeoCache.get(k);
}

function getVoxelMat(color, opts = {}) {
  const em = opts.emissive || 0x000000;
  const ei = opts.emissiveIntensity || 0;
  const rough = opts.roughness !== undefined ? opts.roughness : 0.88;
  const metal = opts.metalness !== undefined ? opts.metalness : 0.04;
  const op = opts.opacity !== undefined ? opts.opacity : 1;
  const k = `${color}_${em}_${ei}_${rough}_${metal}_${op}`;
  if (!matCache.has(k)) {
    matCache.set(k, new THREE.MeshStandardMaterial({
      color,
      emissive: em,
      emissiveIntensity: ei,
      roughness: rough,
      metalness: metal,
      flatShading: true,
      transparent: op < 1,
      opacity: op
    }));
  }
  return matCache.get(k);
}

function makeVoxel(w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(getBoxGeo(w, h, d), opts.uniqueMat
    ? new THREE.MeshStandardMaterial({
        color,
        emissive: opts.emissive || 0x000000,
        emissiveIntensity: opts.emissiveIntensity || 0,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.85,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
        flatShading: true
      })
    : getVoxelMat(color, opts)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  if (opts.edges) {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeLineMat);
    mesh.add(edges);
  }
  return mesh;
}
