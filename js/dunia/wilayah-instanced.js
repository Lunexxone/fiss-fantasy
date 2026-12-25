'use strict';

// === Helper InstancedMesh & builder diorama voxel untuk 7 wilayah ===
// Gaya visual: toy-like crisp cubes, flat shading, bayangan lembut, 2-3 variasi warna.

function LF_Dunia_hash(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function LF_Dunia_pilihWarna(palet, x, y, z) {
  const idx = Math.floor(LF_Dunia_hash(x, y, z) * palet.length) % palet.length;
  return palet[idx];
}

// Batcher InstancedMesh: menampung balok berulang (tanah/rumput/batu/pohon/daun) per wilayah.
function LF_Dunia_buatBatcher() {
  const ember = []; // { x, y, z, sx, sy, sz, ry, col }
  const tambah = (x, y, z, sx, sy, sz, col, ry = 0) => {
    ember.push({ x, y, z, sx, sy, sz, col, ry });
  };
  const tambahPalet = (x, y, z, sx, sy, sz, palet, ry = 0) => {
    tambah(x, y, z, sx, sy, sz, LF_Dunia_pilihWarna(palet, x, y, z), ry);
  };
  const commit = (opsi = {}) => {
    if (!ember.length) return null;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      flatShading: true,
      roughness: opsi.roughness !== undefined ? opsi.roughness : 0.88,
      metalness: opsi.metalness !== undefined ? opsi.metalness : 0.04,
      emissive: opsi.emissive || 0x000000,
      emissiveIntensity: opsi.emissiveIntensity || 0,
      transparent: opsi.opacity !== undefined && opsi.opacity < 1,
      opacity: opsi.opacity !== undefined ? opsi.opacity : 1
    });
    const mesh = new THREE.InstancedMesh(getBoxGeo(1, 1, 1), mat, ember.length);
    mesh.frustumCulled = false; // r128 memakai batas balok di titik nol, terrain jauh ikut hilang
    mesh.castShadow = opsi.castShadow !== false;
    mesh.receiveShadow = opsi.receiveShadow !== false;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    ember.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHex(b.col);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    return mesh;
  };
  return { tambah, tambahPalet, commit, jumlah: () => ember.length };
}

// Tambah pohon pinus voxel ke dalam batcher (ringan, InstancedMesh)
function LF_Dunia_tambahPinusBatch(bat, x, y, z, s = 1, tint = 0x265c4a) {
  bat.tambah(x, y + 0.9 * s, z, 0.5 * s, 1.8 * s, 0.5 * s, 0x5c3e28);
  const lapisan = [
    [2.3, 0.65, 1.65, 0],
    [1.85, 0.62, 2.25, 0x08100c],
    [1.4, 0.6, 2.82, 0x101a14],
    [0.95, 0.58, 3.35, 0x18241c],
    [0.52, 0.5, 3.82, 0x203024]
  ];
  lapisan.forEach(([w, h, ly, delta]) => {
    bat.tambah(x, y + ly * s, z, w * s, h * s, w * s, Math.min(0xffffff, tint + delta));
  });
}

// Tambah pohon rimbun / daun bulat voxel ke dalam batcher
function LF_Dunia_tambahPohonBulatBatch(bat, x, y, z, s = 1, paletDaun = [0x4c9487, 0x62ab9b, 0x3b7a70], warnaBatang = 0x5c3f2c) {
  bat.tambah(x, y + 1.0 * s, z, 0.52 * s, 2.0 * s, 0.52 * s, warnaBatang);
  const c0 = LF_Dunia_pilihWarna(paletDaun, x, y, z);
  const c1 = LF_Dunia_pilihWarna(paletDaun, x + 1, y, z);
  const c2 = LF_Dunia_pilihWarna(paletDaun, x, y + 1, z + 1);
  bat.tambah(x, y + 2.2 * s, z, 2.1 * s, 0.85 * s, 2.1 * s, c0);
  bat.tambah(x, y + 2.9 * s, z, 2.4 * s, 0.9 * s, 1.85 * s, c1);
  bat.tambah(x, y + 3.0 * s, z, 1.85 * s, 0.88 * s, 2.4 * s, c2);
  bat.tambah(x, y + 3.65 * s, z, 1.5 * s, 0.72 * s, 1.5 * s, c1);
}

// Pohon kering/hangus untuk Jurang Abu
function LF_Dunia_bangunPohonKering(x, y, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  g.add(makeVoxel(0.42, 2.6, 0.42, 0x2c2422, 0, 1.3, 0, { edges: true }));
  const b1 = makeVoxel(1.4, 0.22, 0.22, 0x332926, 0.65, 2.05, 0, { castShadow: true });
  b1.rotation.z = 0.52;
  const b2 = makeVoxel(1.2, 0.2, 0.2, 0x332926, -0.58, 2.25, 0.12, { castShadow: true });
  b2.rotation.z = -0.58;
  const b3 = makeVoxel(0.95, 0.18, 0.18, 0x3b2f2b, 0.15, 2.65, -0.35);
  b3.rotation.x = -0.6;
  g.add(b1, b2, b3);
  return g;
}

// Jembatan kayu pendek dengan pagar (untuk Lembah Kabut & Hutan Kristal)
function LF_Dunia_bangunJembatanKayu(x, y, z, rotY = 0, panjang = 4.6, lebar = 2.6) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const papan = Math.max(4, Math.round(panjang / 0.72));
  for (let i = 0; i < papan; i++) {
    const pz = -panjang / 2 + (i + 0.5) * (panjang / papan);
    const warna = i % 2 === 0 ? 0x8f6644 : 0x7d5638;
    g.add(makeVoxel(lebar, 0.22, panjang / papan - 0.08, warna, 0, 0.11, pz, { edges: true }));
  }
  [-lebar / 2 + 0.12, lebar / 2 - 0.12].forEach(px => {
    g.add(makeVoxel(0.22, 0.22, panjang, 0x614129, px, 0.02, 0));
    [-panjang / 2 + 0.2, 0, panjang / 2 - 0.2].forEach(pz => {
      g.add(makeVoxel(0.2, 0.85, 0.2, 0x6b482e, px, 0.45, pz, { edges: true }));
    });
    g.add(makeVoxel(0.16, 0.16, panjang - 0.2, 0x7d5638, px, 0.76, 0));
  });
  return g;
}

// Tiang lentera hangat bergaya voxel (untuk Lembah Kabut & Hutan Kristal)
function LF_Dunia_bangunTiangLentera(x, y, z, warnaApi = 0xffbe5c, warnaKayu = 0x5c3f28) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(makeVoxel(0.22, 2.35, 0.22, warnaKayu, 0, 1.175, 0, { edges: true }));
  g.add(makeVoxel(0.72, 0.16, 0.18, warnaKayu, 0.28, 2.25, 0));
  g.add(makeVoxel(0.36, 0.42, 0.36, warnaApi, 0.56, 1.9, 0, { emissive: warnaApi, emissiveIntensity: 1.5, castShadow: false }));
  g.add(makeVoxel(0.46, 0.12, 0.46, 0x3b3533, 0.56, 2.15, 0));
  g.add(makeVoxel(0.46, 0.1, 0.46, 0x3b3533, 0.56, 1.65, 0));
  return g;
}

// Gazebo batu berlumut kecil di puncak Lembah Kabut
function LF_Dunia_bangunGazebo(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(makeVoxel(5.6, 0.4, 5.6, 0x7d8580, 0, 0.2, 0, { edges: true }));
  g.add(makeVoxel(4.8, 0.3, 4.8, 0x8f9691, 0, 0.55, 0, { edges: true }));
  [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]].forEach(([px, pz]) => {
    g.add(makeVoxel(0.68, 3.0, 0.68, 0x7e8780, px, 2.15, pz, { edges: true }));
    g.add(makeVoxel(0.86, 0.3, 0.86, 0x657068, px, 3.7, pz, { edges: true }));
  });
  // Atap piramida voxel bertingkat + lumut
  [
    [5.2, 0.45, 3.95, 0x707875],
    [4.1, 0.45, 4.4, 0x7a857f],
    [2.9, 0.45, 4.85, 0x667d67],
    [1.6, 0.45, 5.3, 0x5c755e],
    [0.7, 0.4, 5.7, 0x838c87]
  ].forEach(([w, h, ly, col]) => {
    g.add(makeVoxel(w, h, w, col, 0, ly, 0, { edges: true }));
  });
  return g;
}

// Gugus kristal raksasa untuk landmark utama Hutan Kristal
function LF_Dunia_bangunKristalRaksasa(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  // Altar batu rendah
  g.add(makeVoxel(5.6, 0.45, 5.6, 0x585c6b, 0, 0.22, 0, { edges: true }));
  g.add(makeVoxel(4.2, 0.38, 4.2, 0x686d80, 0, 0.62, 0, { edges: true }));
  const pilar = [
    [0, 2.6, 0, 1.45, 4.6, 1.45, 0x99d6ff, 0x8f4dff, 0, 0],
    [-1.4, 1.8, 0.4, 0.9, 3.2, 0.9, 0xc77dff, 0xaa3dff, 0, 0.32],
    [1.45, 1.9, 0.3, 0.95, 3.4, 0.95, 0xff7ae5, 0xd43dff, 0, -0.34],
    [-0.7, 1.5, -1.25, 0.8, 2.6, 0.8, 0x5ce6ff, 0x2cb8ff, -0.26, 0.16],
    [0.95, 1.35, -1.1, 0.72, 2.3, 0.72, 0xd48fff, 0x9c3dff, -0.24, -0.22],
    [0.2, 1.15, 1.35, 0.68, 1.9, 0.68, 0x7df5ff, 0x45c4ff, 0.34, 0.08]
  ];
  pilar.forEach(([px, py, pz, w, h, d, col, em, rx, rz]) => {
    const m = makeVoxel(w, h, d, col, px, py, pz, { emissive: em, emissiveIntensity: 0.92, edges: true, castShadow: false });
    m.rotation.set(rx, 0, rz);
    g.add(m);
  });
  return g;
}

// Jamur bercahaya warna-warni (ungu/sian/oranye)
function LF_Dunia_bangunJamurWarna(x, y, z, warnaTudung = 0x5ef0ff) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  [[0, 0, 1.0], [0.42, 0.22, 0.68], [-0.32, 0.26, 0.56]].forEach(([ox, oz, s]) => {
    g.add(makeVoxel(0.16 * s, 0.36 * s, 0.16 * s, 0xe8e1f0, ox, 0.18 * s, oz, { castShadow: false }));
    g.add(makeVoxel(0.5 * s, 0.22 * s, 0.5 * s, warnaTudung, ox, 0.42 * s, oz,
      { emissive: warnaTudung, emissiveIntensity: 1.05, castShadow: false }));
  });
  return g;
}

// Pilar soket rune untuk Gerbang Sumpah (biru, emas, ungu)
function LF_Dunia_bangunPilarSoket(x, y, z, warnaRune, menyala = true) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(makeVoxel(1.7, 0.55, 1.7, 0x767a75, 0, 0.275, 0, { edges: true }));
  g.add(makeVoxel(1.3, 3.6, 1.3, 0x8d918b, 0, 2.35, 0, { edges: true }));
  g.add(makeVoxel(1.5, 0.42, 1.5, 0x7b7f79, 0, 4.35, 0, { edges: true }));
  // Cekungan simbol rune di depan & belakang pilar
  const em = menyala ? warnaRune : 0x22222a;
  const ei = menyala ? 1.7 : 0.15;
  g.add(makeVoxel(0.52, 1.65, 1.36, warnaRune, 0, 2.4, 0, { emissive: em, emissiveIntensity: ei, castShadow: false }));
  g.add(makeVoxel(0.88, 0.5, 1.4, 0xffffff, 0, 2.4, 0, { emissive: em, emissiveIntensity: ei * 0.9, castShadow: false }));
  return g;
}

// Gerbang kuno raksasa melengkung (Gerbang Sumpah & Reruntuhan Rune)
function LF_Dunia_bangunGerbangSumpahModel(x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Dua pilar utama tebal
  g.add(makeVoxel(2.2, 6.4, 2.1, 0x8a8c87, -3.1, 3.2, 0, { edges: true }));
  g.add(makeVoxel(2.2, 6.4, 2.1, 0x8a8c87, 3.1, 3.2, 0, { edges: true }));
  // Pintu batu kuno berukir tertutup
  g.add(makeVoxel(4.0, 5.9, 1.1, 0x737670, 0, 2.95, -0.25, { tex: 'carved_stone', texRepeat: [2, 3], edges: true }));
  g.add(makeVoxel(0.24, 5.8, 1.22, 0x4b4d4a, 0, 2.9, -0.2, { castShadow: false }));
  // Lengkung atas voxel
  for (let i = -3; i <= 3; i++) {
    const a = (i / 3.4) * (Math.PI / 2);
    const ax = Math.sin(a) * 3.1;
    const ay = 5.9 + Math.cos(a) * 2.5;
    g.add(makeVoxel(1.75, 1.25, 2.2, i % 2 ? 0x858882 : 0x979a94, ax, ay, 0, { edges: true }));
  }
  // Batu kunci puncak
  g.add(makeVoxel(1.9, 1.7, 2.4, 0x9ea19b, 0, 8.5, 0, { edges: true }));
  // Sulur lumut tipis
  g.add(makeVoxel(0.65, 1.7, 0.28, 0x4f753d, -2.5, 4.9, 1.12, { castShadow: false }));
  g.add(makeVoxel(0.55, 1.2, 0.28, 0x5d8748, 2.7, 3.4, 1.12, { castShadow: false }));
  return g;
}

// Lengkungan gapura batu runtuh untuk Reruntuhan Rune
function LF_Dunia_bangunLengkunganRuntuh(x, y, z, rotY = 0, span = 5.2, tinggi = 4.8) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const h = span / 2;
  g.add(makeVoxel(1.25, tinggi, 1.25, 0x8a8e87, -h, tinggi / 2, 0, { edges: true }));
  g.add(makeVoxel(1.25, tinggi, 1.25, 0x7d817a, h, tinggi / 2, 0, { edges: true }));
  for (let i = -3; i <= 3; i++) {
    const a = (i / 3.2) * (Math.PI / 2);
    const ax = Math.sin(a) * h;
    const ay = tinggi + Math.cos(a) * (h * 0.72);
    g.add(makeVoxel(1.25, 0.92, 1.35, i % 2 ? 0x8f948c : 0x7b8078, ax, ay, 0, { edges: true }));
  }
  g.add(makeVoxel(0.6, 1.1, 0.26, 0x4f7d3a, -h * 0.55, tinggi + 0.35, 0.72, { castShadow: false }));
  return g;
}
