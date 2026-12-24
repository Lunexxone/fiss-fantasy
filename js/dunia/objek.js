'use strict';

function buildTreeVoxel(x, z, scale = 1, tint = 0x3a7d44) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(0.56, 1.75, 0.56, 0xffffff, 0, 0.875, 0, { tex: 'bark', bump: true, bumpScale: 0.08, edges: true }));
  const canopy = new THREE.Group();
  canopy.position.set(0, 1.7, 0);
  // Tint dedaunan di atas tekstur leaves agar variasi warna hutan tetap kaya
  canopy.add(makeVoxel(2.1, 0.92, 2.1, tint + 0x555555, 0, 0.35, 0, { tex: 'leaves', texRepeat: [2, 1], bump: true, bumpScale: 0.05, edges: true }));
  canopy.add(makeVoxel(1.55, 0.86, 1.55, tint + 0x626b5e, 0, 1.1, 0, { tex: 'leaves', texRepeat: [1, 1], edges: true }));
  canopy.add(makeVoxel(0.9, 0.78, 0.9, tint + 0x707b6a, 0, 1.78, 0, { tex: 'leaves', edges: true }));
  g.add(canopy);
  g.userData = { canopy, phase: Math.random() * Math.PI * 2 };
  return g;
}

function buildCampfireVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // Lingkaran batu bertekstur
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    g.add(makeVoxel(0.34, 0.24, 0.34, i % 2 ? 0xdde3ed : 0xc0c8d6, Math.cos(ang) * 0.72, 0.12, Math.sin(ang) * 0.72, { tex: 'stone', bump: true }));
  }
  // Kayu bakar bertekstur
  const log1 = makeVoxel(0.96, 0.22, 0.24, 0xe8cfb5, 0, 0.16, 0, { tex: 'bark' });
  log1.rotation.y = Math.PI / 4;
  const log2 = makeVoxel(0.96, 0.22, 0.24, 0xd4b698, 0, 0.16, 0, { tex: 'bark' });
  log2.rotation.y = -Math.PI / 4;
  g.add(log1, log2);
  // Lidah api animasi
  const flame1 = makeVoxel(0.44, 0.68, 0.44, 0xff6b21, 0, 0.5, 0, { emissive: 0xff4500, emissiveIntensity: 1.35, castShadow: false });
  const flame2 = makeVoxel(0.28, 0.86, 0.28, 0xffcf40, 0.04, 0.58, -0.02, { emissive: 0xffaa00, emissiveIntensity: 1.5, castShadow: false });
  g.add(flame1, flame2);

  const light = new THREE.PointLight(0xff9436, 2.7, 15, 1.45);
  light.position.set(0, 1.6, 0);
  g.add(light);

  // Halo tanah hangat
  const halo = new THREE.Mesh(
    getBoxGeo(2.8, 0.03, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.16 })
  );
  halo.position.y = 0.03;
  g.add(halo);

  g.userData = { flame1, flame2, light, halo };
  return g;
}

function buildTentVoxel(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.add(makeVoxel(2.3, 0.14, 2.7, 0xd9cbb8, 0, 0.07, 0, { tex: 'bark' }));
  g.add(makeVoxel(2.05, 0.84, 2.45, 0xffffff, 0, 0.55, 0, { tex: 'tent', texRepeat: [2, 1], bump: true, bumpScale: 0.04, edges: true }));
  g.add(makeVoxel(1.45, 0.66, 2.49, 0xa84336, 0, 1.28, 0, { tex: 'fabric', edges: true }));
  g.add(makeVoxel(0.72, 0.48, 2.52, 0x8f3328, 0, 1.8, 0, { tex: 'fabric', edges: true }));
  g.add(makeVoxel(0.9, 0.86, 0.14, 0x1b1e28, 0, 0.55, 1.2));
  // Lentera kecil di depan tenda
  g.add(makeVoxel(0.2, 0.24, 0.2, 0xffd166, 1.15, 0.6, 1.1, { emissive: 0xffa500, emissiveIntensity: 0.9, castShadow: false }));
  return g;
}

function buildCrateVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.42, z);
  g.add(makeVoxel(0.84, 0.84, 0.84, 0xffffff, 0, 0, 0, { tex: 'crate', bump: true, bumpScale: 0.08, edges: true }));
  return g;
}

function buildCrystalCluster(x, z, color = 0x58e6ff) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const c1 = makeVoxel(0.44, 1.65, 0.44, color, 0, 0.75, 0, { tex: 'anomaly', emissive: color, emissiveIntensity: 0.8, edges: true });
  c1.rotation.z = 0.12;
  const c2 = makeVoxel(0.32, 1.08, 0.32, color, 0.4, 0.46, 0.18, { emissive: color, emissiveIntensity: 0.75, edges: true });
  c2.rotation.z = -0.28;
  const c3 = makeVoxel(0.28, 0.86, 0.28, color, -0.36, 0.36, -0.22, { emissive: color, emissiveIntensity: 0.75, edges: true });
  c3.rotation.x = -0.22;
  g.add(c1, c2, c3);
  return g;
}

function buildBrazierVoxel(x, z, color = 0xff8c2b) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(makeVoxel(0.76, 0.28, 0.76, 0xffffff, 0, 0.14, 0, { tex: 'mossy_stone', bump: true, edges: true }));
  g.add(makeVoxel(0.5, 1.1, 0.5, 0xffffff, 0, 0.8, 0, { tex: 'stone', bump: true, edges: true }));
  g.add(makeVoxel(0.72, 0.22, 0.72, 0x3b3f4f, 0, 1.42, 0, { tex: 'metal', edges: true }));
  const flame = makeVoxel(0.38, 0.52, 0.38, color, 0, 1.75, 0, { emissive: color, emissiveIntensity: 1.4, castShadow: false });
  g.add(flame);
  g.userData = { flame, phase: x * 0.7 + z * 0.5 };
  return g;
}

function buildLanternPost(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(makeVoxel(0.24, 2.2, 0.24, 0xffffff, 0, 1.1, 0, { tex: 'bark', edges: true }));
  g.add(makeVoxel(0.65, 0.16, 0.18, 0xffffff, 0.25, 2.1, 0, { tex: 'bark' }));
  g.add(makeVoxel(0.32, 0.36, 0.32, 0xffe082, 0.52, 1.82, 0, { emissive: 0xffa62b, emissiveIntensity: 1.2, castShadow: false }));
  return g;
}

function buildWatchtowerVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // 4 tiang batu bawah
  [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([px, pz]) => {
    g.add(makeVoxel(0.75, 2.8, 0.75, 0xffffff, px, 1.4, pz, { tex: 'mossy_stone', bump: true, edges: true }));
  });
  // Lantai kayu atas
  g.add(makeVoxel(3.5, 0.34, 3.5, 0xd8c3a5, 0, 2.9, 0, { tex: 'crate', texRepeat: [2, 2], edges: true }));
  // Dinding pagar sebagian (reruntuhan)
  g.add(makeVoxel(3.4, 0.7, 0.32, 0xffffff, 0, 3.4, -1.55, { tex: 'ruin', bump: true, edges: true }));
  g.add(makeVoxel(0.32, 0.7, 2.2, 0xffffff, -1.55, 3.4, -0.5, { tex: 'ruin', bump: true, edges: true }));
  // Tiang penyangga atap
  [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([px, pz]) => {
    g.add(makeVoxel(0.24, 1.7, 0.24, 0xffffff, px, 3.92, pz, { tex: 'bark', edges: true }));
  });
  // Atap
  const roof = makeVoxel(3.3, 0.28, 3.3, 0xa84336, 0, 4.9, 0, { tex: 'fabric', edges: true });
  g.add(roof);
  // Lentera puncak
  g.add(makeVoxel(0.4, 0.48, 0.4, 0xffcf5c, 1.0, 3.32, 1.0, { emissive: 0xff9f1c, emissiveIntensity: 1.1, castShadow: false }));
  return g;
}

function buildRockCluster(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(1.2, 0.85, 1.1, 0xffffff, 0, 0.42, 0, { tex: 'mossy_stone', bump: true, bumpScale: 0.08, edges: true }));
  g.add(makeVoxel(0.75, 0.55, 0.72, 0xe2e6ed, 0.58, 0.27, 0.32, { tex: 'stone', bump: true, edges: true }));
  g.add(makeVoxel(0.55, 0.4, 0.55, 0xd8dde6, -0.52, 0.2, -0.28, { tex: 'stone', edges: true }));
  return g;
}

function buildFlowerPatch(x, z, color = 0xffe066) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const offsets = [[-0.22, -0.16], [0.24, -0.12], [0.02, 0.22], [-0.14, 0.14]];
  offsets.forEach(([ox, oz], i) => {
    g.add(makeVoxel(0.12, 0.24, 0.12, 0x4b9944, ox, 0.12, oz, { castShadow: false }));
    g.add(makeVoxel(0.2, 0.16, 0.2, i % 2 ? color : 0xffffff, ox, 0.28, oz, { castShadow: false }));
  });
  return g;
}

// Hutan pembatas memakai InstancedMesh supaya tetap ringan di HP
function buildBorderForest() {
  const spots = [];
  for (const row of [33.7, 35.3]) {
    for (let i = -row; i <= row; i += 2.1) {
      spots.push([i, -row], [i, row], [-row, i], [row, i]);
    }
  }
  // Celah di hutan untuk jalan ke wilayah baru (barat, timur, selatan)
  const celah = ([x, z]) => (Math.abs(x) > 33 && Math.abs(z - 4) < 5) || (z > 33 && Math.abs(x) < 5);
  spots.splice(0, spots.length, ...spots.filter(p => !celah(p)));
  const layers = [ // lebar, tinggi, posisi y, warna
    [0.55, 1.8, 0.9, 0x6b4a32],
    [2.3, 1.1, 2.1, 0x2f6b3a],
    [1.7, 1.0, 3.0, 0x3a7d44],
    [1.0, 0.9, 3.8, 0x458f4b]
  ];
  const meshes = layers.map(([w, h, , col]) => {
    const m = new THREE.InstancedMesh(getBoxGeo(w, h, w), new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.85 }), spots.length);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const dummy = new THREE.Object3D();
  spots.forEach(([x, z], i) => {
    const s = 0.85 + Math.random() * 0.5;
    const ox = (Math.random() - 0.5) * 0.6, oz = (Math.random() - 0.5) * 0.6;
    layers.forEach(([, , y], k) => {
      dummy.position.set(x + ox, y * s, z + oz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      meshes[k].setMatrixAt(i, dummy.matrix);
    });
  });
}
