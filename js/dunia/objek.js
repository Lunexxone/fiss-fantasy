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
  // Celah di hutan untuk jalan ke wilayah baru (barat, selatan)
  const celah = ([x, z]) => (x < -33 && Math.abs(z - 4) < 5) || (z > 33 && Math.abs(x) < 5);
  spots.splice(0, spots.length, ...spots.filter(p => !celah(p)));
  const layers = [ // lebar, tinggi, posisi y, warna
    [0.55, 1.8, 0.9, 0x6b4a32],
    [2.3, 1.1, 2.1, 0x2f6b3a],
    [1.7, 1.0, 3.0, 0x3a7d44],
    [1.0, 0.9, 3.8, 0x458f4b]
  ];
  const meshes = layers.map(([w, h, , col]) => {
    const m = new THREE.InstancedMesh(getBoxGeo(w, h, w), new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.85 }), spots.length);
    m.frustumCulled = false;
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

// === Properti diorama dari referensi Hutan Bara, Reruntuhan Rune, dan Altar Bos ===

function buildPineTreeVoxel(x, z, scale = 1, tint = 0x265c4a) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(0.54, 1.9, 0.54, 0xffffff, 0, 0.95, 0, { tex: 'bark', bump: true, edges: true }));
  const canopy = new THREE.Group();
  canopy.position.set(0, 1.4, 0);
  // Lapisan pinus bertingkat seperti referensi Hutan Bara
  canopy.add(makeVoxel(2.6, 0.72, 2.6, tint, 0, 0.2, 0, { edges: true }));
  canopy.add(makeVoxel(2.1, 0.68, 2.1, tint + 0x0a120e, 0, 0.85, 0, { edges: true }));
  canopy.add(makeVoxel(1.65, 0.68, 1.65, tint + 0x101c16, 0, 1.48, 0, { edges: true }));
  canopy.add(makeVoxel(1.18, 0.65, 1.18, tint + 0x18261e, 0, 2.1, 0, { edges: true }));
  canopy.add(makeVoxel(0.72, 0.62, 0.72, tint + 0x203226, 0, 2.7, 0, { edges: true }));
  canopy.add(makeVoxel(0.36, 0.5, 0.36, tint + 0x283e30, 0, 3.22, 0, { edges: true }));
  g.add(canopy);
  g.userData = { canopy, phase: Math.random() * Math.PI * 2 };
  return g;
}

function buildAutumnTreeVoxel(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(0.58, 2.1, 0.58, 0xffffff, 0, 1.05, 0, { tex: 'bark', bump: true, edges: true }));
  const canopy = new THREE.Group();
  canopy.position.set(0, 2.1, 0);
  // Tajuk hangat hijau-keemasan / oranye seperti pohon daun di Hutan Bara
  canopy.add(makeVoxel(2.4, 0.85, 2.4, 0x7b6e32, 0, 0.25, 0, { edges: true }));
  canopy.add(makeVoxel(2.7, 0.9, 2.1, 0x9c6b2d, 0, 0.95, 0, { edges: true }));
  canopy.add(makeVoxel(2.1, 0.88, 2.5, 0xb08434, 0, 1.25, 0, { edges: true }));
  canopy.add(makeVoxel(1.7, 0.78, 1.7, 0xc2933a, 0, 1.88, 0, { edges: true }));
  g.add(canopy);
  g.userData = { canopy, phase: Math.random() * Math.PI * 2 };
  return g;
}

function buildFallenLogVoxel(x, z, rotY = 0, hollow = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.add(makeVoxel(2.3, 0.68, 0.72, 0xffffff, 0, 0.34, 0, { tex: 'bark', bump: true, edges: true }));
  if (hollow) {
    // Rongga gelap di ujung batang kayu tumbang
    g.add(makeVoxel(0.14, 0.44, 0.46, 0x1c1410, 1.12, 0.34, 0, { castShadow: false }));
    g.add(makeVoxel(0.14, 0.44, 0.46, 0x1c1410, -1.12, 0.34, 0, { castShadow: false }));
  } else {
    g.add(makeVoxel(0.1, 0.56, 0.58, 0x9c724c, 1.14, 0.34, 0, { castShadow: false }));
    g.add(makeVoxel(0.1, 0.56, 0.58, 0x9c724c, -1.14, 0.34, 0, { castShadow: false }));
  }
  // Bercak lumut tipis di atas batang
  g.add(makeVoxel(0.65, 0.08, 0.36, 0x4f7d40, -0.35, 0.71, 0.08, { castShadow: false }));
  return g;
}

function buildMushroomCluster(x, z, glowing = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const items = [
    [0, 0, 1.0],
    [0.36, 0.24, 0.68],
    [-0.28, 0.3, 0.55]
  ];
  items.forEach(([ox, oz, s]) => {
    g.add(makeVoxel(0.14 * s, 0.28 * s, 0.14 * s, 0xe8dec8, ox, 0.14 * s, oz, { castShadow: false }));
    const capOpts = glowing
      ? { emissive: 0xff9a2e, emissiveIntensity: 1.15, castShadow: false }
      : { castShadow: false };
    g.add(makeVoxel(0.36 * s, 0.18 * s, 0.36 * s, glowing ? 0xffb84d : 0xb84333, ox, 0.32 * s, oz, capOpts));
    if (!glowing) {
      g.add(makeVoxel(0.08 * s, 0.06 * s, 0.08 * s, 0xf2ebd9, ox + 0.07 * s, 0.41 * s, oz - 0.05 * s, { castShadow: false }));
    }
  });
  return g;
}

function buildFernCluster(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4].forEach((ang, i) => {
    const leaf = makeVoxel(0.18, 0.08, 0.78, i % 2 ? 0x3b7a38 : 0x529947, 0, 0.22 + (i % 2) * 0.08, 0, { castShadow: false });
    leaf.rotation.y = ang;
    leaf.rotation.x = -0.35;
    leaf.position.set(Math.sin(ang) * 0.28, 0.2 + (i % 2) * 0.08, Math.cos(ang) * 0.28);
    g.add(leaf);
  });
  return g;
}

function buildBushVoxel(x, z, scale = 1, tint = 0x3d6e35) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(0.95, 0.62, 0.95, tint, 0, 0.31, 0, { edges: true }));
  g.add(makeVoxel(0.68, 0.42, 0.68, tint + 0x0e180a, 0.14, 0.7, -0.1, { edges: true }));
  return g;
}

function buildAncientGateVoxel(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  // Undakan tangga batu
  g.add(makeVoxel(4.4, 0.24, 1.8, 0xffffff, 0, 0.12, 1.35, { tex: 'stone', edges: true }));
  g.add(makeVoxel(4.0, 0.48, 1.1, 0xffffff, 0, 0.24, 0.85, { tex: 'stone', edges: true }));
  // Dinding gerbang berukir spiral (seperti referensi Hutan Bara)
  g.add(makeVoxel(1.7, 5.4, 1.4, 0xffffff, -2.15, 2.7, 0, { tex: 'carved_stone', bump: true, edges: true }));
  g.add(makeVoxel(1.7, 5.4, 1.4, 0xffffff, 2.15, 2.7, 0, { tex: 'carved_stone', bump: true, edges: true }));
  // Lintel atas monumental
  g.add(makeVoxel(6.2, 1.4, 1.65, 0xffffff, 0, 5.65, 0, { tex: 'carved_stone', bump: true, edges: true }));
  g.add(makeVoxel(5.6, 0.55, 1.35, 0xffffff, 0, 6.55, 0, { tex: 'mossy_stone', edges: true }));
  // Pintu batu berukir tertutup di dalam
  g.add(makeVoxel(2.6, 4.6, 0.7, 0xd4d6dc, 0, 2.55, -0.22, { tex: 'carved_stone', texRepeat: [2, 3], bump: true, edges: true }));
  // Bahu batu reruntuhan kiri/kanan
  g.add(makeVoxel(1.1, 2.2, 1.1, 0xffffff, -3.45, 1.1, 0.15, { tex: 'mossy_stone', edges: true }));
  g.add(makeVoxel(1.1, 1.9, 1.1, 0xffffff, 3.45, 0.95, 0.15, { tex: 'mossy_stone', edges: true }));
  // Sulur lumut menjuntai
  g.add(makeVoxel(0.45, 2.1, 0.25, 0x4f7d3a, -1.7, 4.8, 0.85, { castShadow: false }));
  g.add(makeVoxel(0.38, 1.4, 0.25, 0x5c8f42, 1.5, 5.1, 0.85, { castShadow: false }));
  g.add(makeVoxel(0.55, 0.95, 0.25, 0x4b7537, 2.6, 3.2, 0.78, { castShadow: false }));
  return g;
}

function buildRuneTowerVoxel(x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  // Bukit rumput & tanah di bawah menara
  g.add(makeVoxel(4.4, 1.2, 4.4, 0xffffff, 0, 0.6, 0, { tex: 'dirt', edges: true }));
  g.add(makeVoxel(4.5, 0.35, 4.5, 0xffffff, 0, 1.35, 0, { tex: 'grass', edges: true }));
  // Menara batu berlumut dengan benteng bergerigi (crenellation)
  g.add(makeVoxel(3.1, 4.2, 3.1, 0xffffff, 0, 3.6, 0, { tex: 'mossy_stone', bump: true, edges: true }));
  g.add(makeVoxel(0.75, 1.1, 0.4, 0x1a1d24, 0, 4.1, 1.45, { castShadow: false }));
  g.add(makeVoxel(0.75, 1.1, 0.4, 0x1a1d24, 0, 4.1, -1.45, { castShadow: false }));
  // Pagar atas bergerigi
  [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2], [0, -1.2], [0, 1.2], [-1.2, 0], [1.2, 0]].forEach(([bx, bz], i) => {
    const h = i < 4 ? 0.95 : 0.6;
    g.add(makeVoxel(0.78, h, 0.78, 0xffffff, bx, 5.7 + h / 2, bz, { tex: i % 2 ? 'ruin' : 'mossy_stone', edges: true }));
  });
  // Semak & lumut sudut
  g.add(makeVoxel(0.85, 0.65, 0.85, 0x457d3b, 1.5, 1.8, 1.3, { edges: true }));
  return g;
}

function buildStoneArchVoxel(x, z, rotY = 0, span = 4.4, height = 3.8, broken = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const half = span / 2;
  g.add(makeVoxel(1.15, height, 1.15, 0xffffff, -half, height / 2, 0, { tex: 'mossy_stone', bump: true, edges: true }));
  g.add(makeVoxel(1.15, broken ? height * 0.72 : height, 1.15, 0xffffff, half, broken ? height * 0.36 : height / 2, 0, { tex: 'ruin', bump: true, edges: true }));
  g.add(makeVoxel(1.35, 0.4, 1.35, 0xffffff, -half, 0.2, 0, { tex: 'stone', edges: true }));
  g.add(makeVoxel(1.35, 0.4, 1.35, 0xffffff, half, 0.2, 0, { tex: 'stone', edges: true }));
  if (!broken) {
    g.add(makeVoxel(span + 1.4, 0.82, 1.25, 0xffffff, 0, height + 0.38, 0, { tex: 'ruin', bump: true, edges: true }));
    g.add(makeVoxel(span * 0.55, 0.46, 1.1, 0xffffff, 0, height + 0.98, 0, { tex: 'mossy_stone', edges: true }));
    g.add(makeVoxel(0.55, 0.9, 0.25, 0x4e853c, -half * 0.45, height - 0.1, 0.68, { castShadow: false }));
  } else {
    g.add(makeVoxel(span * 0.48, 0.78, 1.2, 0xffffff, -half + 0.7, height + 0.34, 0, { tex: 'mossy_stone', edges: true }));
  }
  return g;
}

function buildGuardianStatueVoxel(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.add(makeVoxel(1.35, 0.6, 1.35, 0xffffff, 0, 0.3, 0, { tex: 'stone', edges: true }));
  g.add(makeVoxel(0.88, 1.1, 0.64, 0xb8bcc4, 0, 1.15, 0, { tex: 'mossy_stone', edges: true }));
  g.add(makeVoxel(1.05, 0.95, 0.72, 0xc2c6cf, 0, 2.15, 0, { tex: 'stone', edges: true }));
  g.add(makeVoxel(0.68, 0.68, 0.68, 0xd0d4dc, 0, 2.95, 0, { tex: 'stone', edges: true }));
  // Pedang batu di depan patung
  g.add(makeVoxel(0.18, 1.65, 0.14, 0x9aa0ad, 0, 1.45, 0.46, { edges: true }));
  g.add(makeVoxel(0.58, 0.14, 0.16, 0x7c8291, 0, 2.18, 0.46, { edges: true }));
  return g;
}

function buildFloatingRuneStone(x, z, y = 1.6, color = 0x58e6ff) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(makeVoxel(0.7, 1.35, 0.24, 0x454e61, 0, 0, 0, { tex: 'rune_tile', edges: true }));
  g.add(makeVoxel(0.32, 0.65, 0.28, color, 0, 0, 0, { emissive: color, emissiveIntensity: 1.5, castShadow: false }));
  g.userData = { baseY: y, phase: Math.random() * Math.PI * 2, isFloatRune: true };
  return g;
}

function buildDimensionalRiftVoxel(x, z, y = 3.8, scale = 1, color = 0xff4fa3) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  // Inti retakan dimensi ungu-merah muda bercahaya
  g.add(makeVoxel(0.36, 3.6, 0.2, 0xffd1eb, 0, 0, 0, { emissive: color, emissiveIntensity: 1.8, castShadow: false }));
  const branch1 = makeVoxel(0.22, 2.2, 0.16, color, -0.55, 0.9, 0.05, { emissive: color, emissiveIntensity: 1.5, castShadow: false });
  branch1.rotation.z = 0.62;
  const branch2 = makeVoxel(0.22, 2.1, 0.16, color, 0.62, 0.75, -0.05, { emissive: color, emissiveIntensity: 1.5, castShadow: false });
  branch2.rotation.z = -0.58;
  const branch3 = makeVoxel(0.18, 1.6, 0.14, 0xb44cff, -0.42, -0.85, 0.04, { emissive: 0x9b30ff, emissiveIntensity: 1.4, castShadow: false });
  branch3.rotation.z = -0.5;
  const branch4 = makeVoxel(0.18, 1.5, 0.14, 0xb44cff, 0.48, -0.7, -0.04, { emissive: 0x9b30ff, emissiveIntensity: 1.4, castShadow: false });
  branch4.rotation.z = 0.55;
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
  );
  g.add(branch1, branch2, branch3, branch4, halo);
  g.userData = { baseY: y, phase: Math.random() * Math.PI * 2, isRift: true };
  return g;
}

function buildFracturedPillarVoxel(x, z, height = 5.4, glowCol = 0xc74dff) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(makeVoxel(1.75, 0.65, 1.75, 0xffffff, 0, 0.32, 0, { tex: 'dark_stone', edges: true }));
  g.add(makeVoxel(1.25, height * 0.52, 1.25, 0xffffff, 0, 0.65 + height * 0.26, 0, { tex: 'corrupted_stone', bump: true, edges: true }));
  // Retakan energi menyala di tengah pilar
  g.add(makeVoxel(1.31, 0.28, 1.31, glowCol, 0, 0.65 + height * 0.52, 0, { emissive: glowCol, emissiveIntensity: 1.6, castShadow: false }));
  const top = makeVoxel(1.2, height * 0.3, 1.2, 0xffffff, 0, 0.65 + height * 0.72, 0, { tex: 'dark_stone', bump: true, edges: true });
  g.add(top);
  const cap = makeVoxel(1.5, 0.45, 1.5, 0xffffff, 0, 0.65 + height * 0.9, 0, { tex: 'carved_stone', edges: true });
  g.add(cap);
  // Bongkahan batu melayang di sekitar puncak pilar
  const chunk = makeVoxel(0.55, 0.55, 0.55, 0x8e7aa6, 0.95, height + 0.75, -0.35, { tex: 'dark_stone', edges: true });
  g.add(chunk);
  g.userData = { floatingChunk: chunk, baseY: height + 0.75, phase: x * 0.3 + z * 0.5 };
  return g;
}

function buildTwistedRootVoxel(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const r1 = makeVoxel(2.8, 0.32, 0.36, 0x452d24, 0, 0.16, 0, { tex: 'bark', edges: true });
  r1.rotation.y = 0.22;
  const r2 = makeVoxel(1.9, 0.24, 0.28, 0x3b251d, 0.8, 0.22, 0.45, { tex: 'bark' });
  r2.rotation.y = -0.65;
  const r3 = makeVoxel(1.4, 0.2, 0.24, 0x362119, -0.9, 0.12, -0.38, { tex: 'bark' });
  r3.rotation.y = 0.75;
  g.add(r1, r2, r3);
  return g;
}

function buildFloorLanternVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(makeVoxel(0.75, 0.22, 0.75, 0xffffff, 0, 0.11, 0, { tex: 'dark_stone', edges: true }));
  g.add(makeVoxel(0.5, 0.68, 0.5, 0xffd275, 0, 0.56, 0, { emissive: 0xff9f1c, emissiveIntensity: 1.45, castShadow: false }));
  g.add(makeVoxel(0.78, 0.2, 0.78, 0x2c2a38, 0, 1.0, 0, { tex: 'metal', edges: true }));
  return g;
}

