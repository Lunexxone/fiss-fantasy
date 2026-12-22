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
  const texName = opts.tex || '';
  const rep = opts.texRepeat || [1, 1];
  const bumpName = opts.bump === true ? texName : (opts.bump || '');
  const bumpScale = opts.bumpScale !== undefined ? opts.bumpScale : 0.06;
  const k = `${color}_${em}_${ei}_${rough}_${metal}_${op}_${texName}_${rep[0]}x${rep[1]}_${bumpName}_${bumpScale}`;
  if (!matCache.has(k)) {
    const matCfg = {
      color,
      emissive: em,
      emissiveIntensity: ei,
      roughness: rough,
      metalness: metal,
      flatShading: true,
      transparent: op < 1,
      opacity: op
    };
    if (texName && typeof Tekstur !== 'undefined') {
      matCfg.map = Tekstur.get(texName, rep[0], rep[1]);
    }
    if (bumpName && typeof Tekstur !== 'undefined') {
      matCfg.bumpMap = Tekstur.getBump(bumpName, rep[0], rep[1]);
      matCfg.bumpScale = bumpScale;
    }
    matCache.set(k, new THREE.MeshStandardMaterial(matCfg));
  }
  return matCache.get(k);
}

function makeVoxel(w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  let mat;
  if (opts.uniqueMat) {
    const matCfg = {
      color,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.85,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
      flatShading: true
    };
    if (opts.tex && typeof Tekstur !== 'undefined') {
      const rep = opts.texRepeat || [1, 1];
      matCfg.map = Tekstur.get(opts.tex, rep[0], rep[1]);
    }
    mat = new THREE.MeshStandardMaterial(matCfg);
  } else {
    mat = getVoxelMat(color, opts);
  }
  const mesh = new THREE.Mesh(getBoxGeo(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  if (opts.edges) {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeLineMat);
    mesh.add(edges);
  }
  return mesh;
}

function lerpAngle(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}
