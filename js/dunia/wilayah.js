'use strict';

// === Wilayah berantai, gerbang tersegel/terbuka, dan Altar Mini-Boss ===
// Terima: lf:main_quest_completed {questId, completedRegionId, unlockedRegionId}
//         lf:region_unlocked {regionId, gateId, altarRegionId}
//         lf:altar_summon_ready {regionId, altarId}
// Kirim:  lf:region_entered {regionId}, lf:gate_interact_attempt {fromRegionId, toRegionId, unlocked},
//         lf:miniboss_defeated {regionId, bossId}

// area: kotak yang bisa dipijak. spawn: titik bangkit. suasana null = ikut babak cerita.
const LF_Dunia_WILAYAH = [
  { id: 'region_1_hutan', nama: 'Lembah Balok', terbukaAwal: true,
    pusat: [0, 0], spawn: { x: 0, z: 10.2 }, suasana: null, musuh: [] },
  { id: 'region_2_reruntuhan', nama: 'Reruntuhan Jauh',
    pusat: [-62, 4], spawn: { x: -48, z: 4 }, lantai: 'ruin', hiasan: 'ruin',
    masuk: [[1, 0], [0, -1]], // sisi yang ada gerbangnya (tanpa pilar)
    suasana: { bg: 0x262d38, fog: 0x2b3340, hemiSky: 0x8fa8c2, hemiGnd: 0x3b4a33, hemiInt: 0.7,
      sunCol: 0xffe4b8, sunInt: 1.05, sunPos: [-28, 30, 22], rimCol: 0xc26eff, rimInt: 0.45, altarInt: 0 },
    musuh: [['rusher', 4], ['shooter', 2]] },
  { id: 'region_3_altar_bos', nama: 'Altar Bos Kuno',
    pusat: [-62, -62], spawn: { x: -62, z: -48 }, lantai: 'dark_stone', hiasan: 'corrupted_stone',
    masuk: [[0, 1]],
    suasana: { bg: 0x1a1226, fog: 0x211630, hemiSky: 0x7b52b8, hemiGnd: 0x181022, hemiInt: 0.65,
      sunCol: 0xc79bff, sunInt: 0.85, sunPos: [20, 34, -18], rimCol: 0xff4fa3, rimInt: 0.6, altarInt: 0 },
    musuh: [['shooter', 2]] },
  { id: 'region_4_selatan', nama: 'Pulau Selatan',
    pusat: [0, 62], spawn: { x: 0, z: 47 }, lantai: 'sand', hiasan: 'mossy_stone',
    masuk: [[0, -1]],
    suasana: { bg: 0x7fd0d4, fog: 0x86c9cf, hemiSky: 0xd8fbff, hemiGnd: 0x4e6650, hemiInt: 0.62,
      sunCol: 0xfff6da, sunInt: 1.0, sunPos: [22, 40, 26], rimCol: 0x9fe8ff, rimInt: 0.3, altarInt: 0 },
    musuh: [['rusher', 6]] }
];
LF_Dunia_WILAYAH.slice(1).forEach(w => {
  const [x, z] = w.pusat;
  w.area = { minX: x - 18, maxX: x + 18, minZ: z - 18, maxZ: z + 18 };
});

// x,z: posisi gerbang. sumbu: arah jalan. dek: ujung jembatan sepanjang sumbu.
const LF_Dunia_GERBANG = [
  { id: 'gate_hutan_reruntuhan', dari: 'region_1_hutan', ke: 'region_2_reruntuhan',
    x: -34, z: 4, jalur: { minX: -48, maxX: -29, minZ: 1, maxZ: 7 },
    ujung: { region_1_hutan: { x: -34, z: 4, luar: [-1, 0] }, region_2_reruntuhan: { x: -44.5, z: 4, luar: [1, 0] } } },
  { id: 'gate_reruntuhan_altar', dari: 'region_2_reruntuhan', ke: 'region_3_altar_bos',
    x: -62, z: -16, jalur: { minX: -65, maxX: -59, minZ: -48, maxZ: -10 },
    ujung: { region_2_reruntuhan: { x: -62, z: -14.5, luar: [0, -1] }, region_3_altar_bos: { x: -62, z: -43.5, luar: [0, 1] } } },
  { id: 'gate_hutan_selatan', dari: 'region_1_hutan', ke: 'region_4_selatan',
    x: 0, z: 34, jalur: { minX: -3, maxX: 3, minZ: 29, maxZ: 48 },
    ujung: { region_1_hutan: { x: 0, z: 34, luar: [0, 1] }, region_4_selatan: { x: 0, z: 44.5, luar: [0, -1] } } }
];
// Titik tiba: 5.5 unit ke arah dalam dari gerbang
const LF_Dunia_titikTiba = (u) => ({ x: u.x - u.luar[0] * 5.5, z: u.z - u.luar[1] * 5.5 });

// Satu-satunya titik summon mini-boss
const LF_Dunia_ALTAR = {
  id: 'altar_miniboss', regionId: 'region_3_altar_bos', x: -62, z: -66,
  boss: { id: 'miniboss_altar', nama: 'PENJAGA ALTAR', hp: 420, dmg: 20, skala: 0.85 }
};

const LF_Dunia_KUNCI_KALAH = 'lf_dunia_miniboss_v1';
const LF_Dunia_terbuka = new Set(LF_Dunia_WILAYAH.filter(w => w.terbukaAwal).map(w => w.id));
const LF_Dunia_siapSummon = new Set();
const LF_Dunia_kalah = new Set();
try { JSON.parse(localStorage.getItem(LF_Dunia_KUNCI_KALAH) || '[]').forEach(id => LF_Dunia_kalah.add(id)); } catch (_) {}
let LF_Dunia_wilayahKini = null;
const LF_Dunia_dekatGerbang = new Set();

const LF_Dunia_kirim = (nama, detail) => window.dispatchEvent(new CustomEvent(nama, { detail }));
const LF_Dunia_cari = (id) => LF_Dunia_WILAYAH.find(w => w.id === id);
const LF_Dunia_didalam = (k, x, z, r = 0) => x >= k.minX + r && x <= k.maxX - r && z >= k.minZ + r && z <= k.maxZ - r;
const LF_Dunia_gerbangBuka = (g) => LF_Dunia_terbuka.has(g.dari) && LF_Dunia_terbuka.has(g.ke);
// Hanya untuk posisi dari save lama: menebak wilayah dari koordinat
function LF_Dunia_wilayahDari(x, z) {
  const pulau = LF_Dunia_WILAYAH.find(w => w.area && LF_Dunia_didalam(w.area, x, z));
  if (pulau) return pulau;
  const lembah = Math.abs(x) <= WORLD_HALF && Math.abs(z) <= WORLD_HALF;
  return (!lembah && LF_Dunia_cari(LF_Dunia_wilayahKini)) || LF_Dunia_WILAYAH[0];
}
const LF_Dunia_aktif = () => (gameState === 'title' ? null : LF_Dunia_cari(LF_Dunia_wilayahKini));

// Dipakai js/dunia/peta.js: suasana dan pusat bayangan matahari
const LF_Dunia_suasana = () => (LF_Dunia_aktif() || {}).suasana || null;
const LF_Dunia_pusatCahaya = () => (LF_Dunia_aktif() || LF_Dunia_WILAYAH[0]).pusat;

// Batas jalan: hanya wilayah aktif + mulut gerbangnya yang terbuka (dipakai resolveCollisions)
function LF_Dunia_jagaBatas(ent, radius) {
  if (!LF_Dunia_wilayahKini && gameState === 'playing') return; // posisi save belum dipetakan ke wilayah
  const w = LF_Dunia_cari(LF_Dunia_wilayahKini) || LF_Dunia_WILAYAH[0];
  const tepi = WORLD_HALF - 1;
  const kotak = [w.area || { minX: -tepi, maxX: tepi, minZ: -tepi, maxZ: tepi }];
  LF_Dunia_GERBANG.forEach(g => {
    const u = g.ujung[w.id];
    if (!u || !LF_Dunia_gerbangBuka(g)) return;
    const t = LF_Dunia_titikTiba(u), ax = u.luar[0] !== 0;
    const ux = u.x + u.luar[0], uz = u.z + u.luar[1];
    kotak.push({ minX: ax ? Math.min(t.x, ux) : u.x - 3, maxX: ax ? Math.max(t.x, ux) : u.x + 3,
      minZ: ax ? u.z - 3 : Math.min(t.z, uz), maxZ: ax ? u.z + 3 : Math.max(t.z, uz) });
  });
  if (kotak.some(k => LF_Dunia_didalam(k, ent.x, ent.z, radius))) return;
  let dekat = null, jarak = Infinity;
  kotak.forEach(k => {
    const x = Math.max(k.minX + radius, Math.min(k.maxX - radius, ent.x));
    const z = Math.max(k.minZ + radius, Math.min(k.maxZ - radius, ent.z));
    const d = Math.hypot(x - ent.x, z - ent.z);
    if (d < jarak) { jarak = d; dekat = [x, z]; }
  });
  [ent.x, ent.z] = dekat;
}

// --- Pulau Reruntuhan Rune (referensi RERUNTUKAN_RUN.jpeg) ---
function LF_Dunia_bangunReruntuhan(w) {
  const [x, z] = w.pusat;
  // Lapisan pulau melayang: rumput lumut, tebing tanah, batu bawah
  scene.add(makeVoxel(36, 0.9, 36, 0xffffff, x, -0.45, z, { tex: 'grass', texRepeat: [9, 9], castShadow: false }));
  scene.add(makeVoxel(36.6, 3.2, 36.6, 0xffffff, x, -2.5, z, { tex: 'dirt', texRepeat: [9, 1], castShadow: false }));
  scene.add(makeVoxel(31, 4.4, 31, 0xffffff, x, -6.3, z, { tex: 'stone', texRepeat: [6, 1], castShadow: false }));

  // Pelataran batu reruntuhan & jalan setapak ke gerbang timur/utara
  scene.add(makeVoxel(18, 0.1, 18, 0xffffff, x, 0.04, z, { tex: 'ruin', texRepeat: [6, 6], castShadow: false, edges: true }));
  scene.add(makeVoxel(10, 0.08, 5, 0xffffff, x + 13, 0.03, z, { tex: 'path', texRepeat: [3, 2], castShadow: false }));
  scene.add(makeVoxel(5, 0.08, 10, 0xffffff, x, 0.03, z - 12, { tex: 'path', texRepeat: [2, 3], castShadow: false }));

  // Pelataran Rune Tengah 3x3 menyala (sian & ungu) seperti referensi
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      const isPurple = (gx + gz) % 2 !== 0;
      const tileTex = isPurple ? 'rune_tile_purple' : 'rune_tile';
      const glow = isPurple ? 0xb44cff : 0x58e6ff;
      scene.add(makeVoxel(2.2, 0.12, 2.2, 0xffffff, x + gx * 2.35, 0.1, z + gz * 2.35,
        { tex: tileTex, emissive: glow, emissiveIntensity: 0.42, castShadow: false, edges: true }));
    }
  }
  // 2 Pilar Rune mengapit pusat
  [[-4.2, -2.2, 0x58e6ff], [4.2, -2.2, 0xb44cff]].forEach(([dx, dz, col]) => {
    scene.add(makeVoxel(1.15, 3.6, 1.15, 0xffffff, x + dx, 1.8, z + dz, { tex: 'mossy_stone', bump: true, edges: true }));
    scene.add(makeVoxel(1.22, 0.35, 1.22, col, x + dx, 2.3, z + dz, { emissive: col, emissiveIntensity: 1.35, castShadow: false }));
    scene.add(makeVoxel(1.4, 0.32, 1.4, 0xffffff, x + dx, 3.76, z + dz, { tex: 'ruin', edges: true }));
    addBoxCollider(x + dx, z + dz, 1.2, 1.2);
  });
  // Batu Rune Melayang di tengah pelataran (beranimasi)
  [[0, 0, 1.9, 0x58e6ff], [-1.5, 0.8, 1.5, 0x68f2ff], [1.6, -0.7, 1.65, 0xc77dff]].forEach(([dx, dz, ry, col]) => {
    const rs = buildFloatingRuneStone(x + dx, z + dz, ry, col);
    scene.add(rs);
    if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(rs);
  });

  // 4 Menara pengawas bergerigi di sudut-sudut pulau
  [[-13.5, -13.5, 0.92], [13.5, -13.5, 0.95], [-13.5, 13.5, 0.9], [13.5, 13.5, 0.86]].forEach(([dx, dz, s]) => {
    scene.add(buildRuneTowerVoxel(x + dx, z + dz, s));
    addBoxCollider(x + dx, z + dz, 3.4 * s, 3.4 * s);
  });

  // Gapura batu berlumut (utuh & pecah) di sisi barat & selatan
  scene.add(buildStoneArchVoxel(x - 10.5, z + 1.5, Math.PI / 2, 4.8, 3.8, true));
  scene.add(buildStoneArchVoxel(x - 9.5, z - 5.2, Math.PI / 2, 4.4, 3.5, false));
  scene.add(buildStoneArchVoxel(x, z + 10.8, 0, 4.6, 3.6, false));
  [[-10.5, 4.0], [-10.5, -1.0], [-9.5, -3.0], [-9.5, -7.4], [-2.3, 10.8], [2.3, 10.8]].forEach(([dx, dz]) => {
    addBoxCollider(x + dx, z + dz, 1.3, 1.3);
  });

  // Gerbang Besar Utara menuju Altar Bos: diapit 2 Patung Penjaga & Retakan Dimensi merah muda!
  scene.add(buildGuardianStatueVoxel(x - 4.2, z - 12.6, 0));
  scene.add(buildGuardianStatueVoxel(x + 4.2, z - 12.6, 0));
  addBoxCollider(x - 4.2, z - 12.6, 1.4, 1.4);
  addBoxCollider(x + 4.2, z - 12.6, 1.4, 1.4);
  // Blok batu ungu terkontaminasi & retakan dimensi di belakang gerbang utara
  scene.add(makeVoxel(2.2, 1.4, 1.8, 0x5c367a, x - 6.8, 0.7, z - 15.8, { tex: 'corrupted_stone', edges: true }));
  scene.add(makeVoxel(2.6, 1.8, 2.0, 0x4b2a66, x + 6.8, 0.9, z - 15.8, { tex: 'corrupted_stone', edges: true }));
  const rift = buildDimensionalRiftVoxel(x + 6.8, z - 16.0, 4.4, 0.95, 0xff4fa3);
  scene.add(rift);
  if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(rift);

  // Tembok rendah reruntuhan, pakis, jamur hutan & batu berlumut
  [[-6.8, 12.5, 3.2, 1.2, 1.1], [6.8, 12.5, 3.2, 1.1, 1.1], [-14.2, 6.2, 1.2, 1.4, 3.4]].forEach(([dx, dz, bw, bh, bd]) => {
    scene.add(makeVoxel(bw, bh, bd, 0xffffff, x + dx, bh / 2, z + dz, { tex: 'ruin', bump: true, edges: true }));
    addBoxCollider(x + dx, z + dz, bw, bd);
  });
  [[-8.2, 8.2], [8.5, 8.5], [-11.5, -9.8], [10.2, -9.2], [8.8, 5.2], [-7.5, -8.5]].forEach(([dx, dz]) => {
    scene.add(buildFernCluster(x + dx, z + dz, 1.05));
    scene.add(buildMushroomCluster(x + dx + 0.9, z + dz - 0.6, false));
  });
  [[10.8, 9.2], [-12.2, 9.6], [-8.8, -12.2], [9.5, -12.0]].forEach(([dx, dz]) => {
    scene.add(buildBushVoxel(x + dx, z + dz, 1.0, 0x3f7537));
  });

  // Kunang-kunang emas & sian melayang di atas reruntuhan
  for (let i = 0; i < 20; i++) {
    const col = i % 3 === 0 ? 0x68f2ff : 0xffe484;
    const f = makeVoxel(0.14, 0.14, 0.14, col, 0, 0, 0, { emissive: col, emissiveIntensity: 1.5, castShadow: false, receiveShadow: false });
    const baseX = x + (Math.random() - 0.5) * 30;
    const baseZ = z + (Math.random() - 0.5) * 30;
    const baseY = 0.8 + Math.random() * 3.0;
    f.position.set(baseX, baseY, baseZ);
    scene.add(f);
    fireflies.push({ mesh: f, baseX, baseY, baseZ, phase: Math.random() * Math.PI * 2, spd: 0.6 + Math.random() * 0.8 });
  }
}

// --- Pulau Altar Bos Kuno (referensi ALTAR_BOS.jpeg) ---
function LF_Dunia_bangunAltarBos(w) {
  const [x, z] = w.pusat;
  // Dasar pulau batu gelap melayang berjurang
  scene.add(makeVoxel(36, 1.0, 36, 0xffffff, x, -0.5, z, { tex: 'dark_stone', texRepeat: [9, 9], castShadow: false }));
  scene.add(makeVoxel(36.8, 3.6, 36.8, 0xffffff, x, -2.8, z, { tex: 'dark_stone', texRepeat: [8, 2], castShadow: false }));
  scene.add(makeVoxel(29, 5.0, 29, 0x2b2336, x, -7.0, z, { tex: 'stone', texRepeat: [6, 2], castShadow: false }));
  scene.add(makeVoxel(18, 3.2, 18, 0x221b2b, x, -11.0, z, { tex: 'stone', texRepeat: [4, 1], castShadow: false }));

  // Lantai batu kuno arena tengah
  scene.add(makeVoxel(22, 0.08, 22, 0xffffff, x, 0.03, z - 2, { tex: 'carved_stone', texRepeat: [6, 6], castShadow: false, edges: true }));

  // Altar Konsentris Berundak di LF_Dunia_ALTAR
  const ax = LF_Dunia_ALTAR.x, az = LF_Dunia_ALTAR.z;
  scene.add(makeVoxel(12.2, 0.42, 12.2, 0xffffff, ax, 0.21, az, { tex: 'carved_stone', texRepeat: [4, 4], castShadow: false, edges: true }));
  scene.add(makeVoxel(9.2, 0.45, 9.2, 0xffffff, ax, 0.62, az, { tex: 'dark_stone', texRepeat: [3, 3], castShadow: false, edges: true }));
  scene.add(makeVoxel(6.2, 0.36, 6.2, 0xffffff, ax, 1.0, az, { tex: 'carved_stone', texRepeat: [2, 2], castShadow: false, edges: true }));
  // Inti rune ungu menyala di tengah altar
  scene.add(makeVoxel(3.6, 0.14, 3.6, 0xd470ff, ax, 1.2, az, { tex: 'rune_tile_purple', emissive: 0x9b30ff, emissiveIntensity: 1.0, castShadow: false }));
  // 4 Tangga batu utama (Utara, Selatan, Timur, Barat)
  [[0, 6.8, 3.2, 2.2], [0, -6.8, 3.2, 2.2], [6.8, 0, 2.2, 3.2], [-6.8, 0, 2.2, 3.2]].forEach(([dx, dz, sw, sd]) => {
    scene.add(makeVoxel(sw, 0.28, sd, 0xffffff, ax + dx, 0.14, az + dz, { tex: 'stone', edges: true }));
  });

  // 6 Pilar Retak Bercahaya Ungu mengelilingi altar (dengan bongkahan melayang!)
  const pillarRing = [
    [-9.5, -9.5, 5.8], [9.5, -9.5, 5.8],
    [-11.2, -1.5, 5.2], [11.2, -1.5, 5.2],
    [-8.5, 6.8, 4.6], [8.5, 6.8, 4.6]
  ];
  pillarRing.forEach(([dx, dz, h]) => {
    const pil = buildFracturedPillarVoxel(ax + dx, az + dz, h, 0xd44dff);
    scene.add(pil);
    if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(pil);
    addBoxCollider(ax + dx, az + dz, 1.6, 1.6);
  });

  // Anglo api ungu (brazier) di sudut-sudut altar
  [[-6.8, -6.8], [6.8, -6.8], [-6.8, 6.8], [6.8, 6.8], [0, -10.8]].forEach(([dx, dz]) => {
    const br = buildBrazierVoxel(ax + dx, az + dz, 0xd470ff);
    scene.add(br);
    braziers.push(br);
    addBoxCollider(ax + dx, az + dz, 0.8, 0.8);
  });

  // Lentera lantai emas hangat mengapit tangga masuk selatan (kontras emas vs ungu!)
  scene.add(buildFloorLanternVoxel(x - 2.6, z + 13.8));
  scene.add(buildFloorLanternVoxel(x + 2.6, z + 13.8));
  addBoxCollider(x - 2.6, z + 13.8, 0.8, 0.8);
  addBoxCollider(x + 2.6, z + 13.8, 0.8, 0.8);

  // Dinding batu hancur di sudut kiri/kanan + akar gelap melilit
  scene.add(makeVoxel(4.6, 2.2, 1.2, 0xffffff, x - 14.5, 1.1, z + 8.5, { tex: 'dark_stone', edges: true }));
  scene.add(makeVoxel(1.2, 1.9, 4.2, 0xffffff, x - 16.2, 0.95, z + 6.5, { tex: 'dark_stone', edges: true }));
  scene.add(makeVoxel(4.6, 2.1, 1.2, 0xffffff, x + 14.5, 1.05, z + 8.5, { tex: 'dark_stone', edges: true }));
  scene.add(makeVoxel(1.2, 1.8, 4.2, 0xffffff, x + 16.2, 0.9, z + 6.5, { tex: 'dark_stone', edges: true }));
  scene.add(buildTwistedRootVoxel(x - 12.2, z + 5.8, 0.4));
  scene.add(buildTwistedRootVoxel(x + 12.2, z + 5.8, -0.5));
  scene.add(buildTwistedRootVoxel(x - 13.5, z - 8.5, 1.2));

  // Gugusan Kristal Ungu menyala
  [[-12.8, -5.2, 0xc77dff], [12.8, -5.2, 0xe08aff], [11.5, 7.5, 0xb565ff], [-11.5, 8.8, 0xc77dff]].forEach(([dx, dz, col]) => {
    const cr = buildCrystalCluster(x + dx, z + dz, col);
    scene.add(cr);
    crystals.push(cr);
  });

  // Retakan Dimensi Raksasa di langit utara + awan badai ungu gelap
  const skyRift = buildDimensionalRiftVoxel(x, z - 22.5, 11.5, 2.6, 0xff4fa3);
  scene.add(skyRift);
  if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(skyRift);

  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.add(makeVoxel(7.2, 1.3, 3.2, 0x2c203d, 0, 0, 0, { castShadow: false, opacity: 0.78 }));
    c.add(makeVoxel(4.2, 1.1, 2.6, 0x3b284f, -0.8, 0.9, 0, { castShadow: false, opacity: 0.78 }));
    c.position.set(x - 30 + i * 12, 11.5 + (i % 2) * 3.0, z - 24 + (i % 3) * 4);
    scene.add(c);
    clouds.push({ mesh: c, speed: 0.25 + (i % 3) * 0.1 });
  }

  // Bara ungu & merah muda melayang di arena altar
  for (let i = 0; i < 26; i++) {
    const col = i % 2 === 0 ? 0xd470ff : 0xff6bb5;
    const f = makeVoxel(0.15, 0.15, 0.15, col, 0, 0, 0, { emissive: col, emissiveIntensity: 1.6, castShadow: false, receiveShadow: false });
    const baseX = x + (Math.random() - 0.5) * 32;
    const baseZ = z + (Math.random() - 0.5) * 32;
    const baseY = 0.8 + Math.random() * 4.5;
    f.position.set(baseX, baseY, baseZ);
    scene.add(f);
    fireflies.push({ mesh: f, baseX, baseY, baseZ, phase: Math.random() * Math.PI * 2, spd: 0.5 + Math.random() * 0.9 });
  }
}

// --- Pulau dan altar (dipanggil loader, satu wilayah saja) ---
function LF_Dunia_bangunPulau(wil) {
  if (wil.id === 'region_2_reruntuhan') { LF_Dunia_bangunReruntuhan(wil); return; }
  if (wil.id === 'region_3_altar_bos') { LF_Dunia_bangunAltarBos(wil); return; }

  // Pulau lain (mis. Pulau Selatan)
  [wil].forEach(w => {
    const [x, z] = w.pusat;
    scene.add(makeVoxel(36, 0.9, 36, 0xffffff, x, -0.45, z, { tex: 'grass', texRepeat: [9, 9], castShadow: false }));
    scene.add(makeVoxel(36.4, 3, 36.4, 0xffffff, x, -2.4, z, { tex: 'dirt', texRepeat: [9, 1], castShadow: false }));
    scene.add(makeVoxel(30, 4, 30, 0xffffff, x, -5.9, z, { tex: 'stone', texRepeat: [6, 1], castShadow: false }));
    scene.add(makeVoxel(16, 0.08, 16, 0xffffff, x, 0.03, z, { tex: w.lantai, texRepeat: [5, 5], castShadow: false, edges: true }));
    [[-13, -13], [13, -13], [-13, 13], [13, 13], [-14, 0], [14, 0], [0, -14], [0, 14]].forEach(([dx, dz], i) => {
      if (w.masuk.some(([mx, mz]) => dx * mx > 10 || dz * mz > 10)) return;
      const tinggi = 2 + (i % 3);
      scene.add(makeVoxel(1.4, tinggi, 1.4, 0xffffff, x + dx, tinggi / 2, z + dz, { tex: w.hiasan, edges: true }));
      addBoxCollider(x + dx, z + dz, 1.4, 1.4);
    });
  });
}

// --- Aura altar dan gerbang (dibangun ulang tiap wilayah dimuat, tidak digabung) ---
let LF_Dunia_aura = null;
let LF_Dunia_penanda = {};

function LF_Dunia_bangunAura() {
  const aura = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const cincin = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.5, 4), mat);
  cincin.rotation.x = -Math.PI / 2;
  cincin.position.y = 0.32;
  const sinar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), mat);
  sinar.position.y = 3.5;
  aura.add(cincin, sinar);
  aura.position.set(LF_Dunia_ALTAR.x, 0, LF_Dunia_ALTAR.z);
  aura.visible = false;
  scene.add(aura);
  LF_Dunia_aura = aura;
}

function LF_Dunia_bangunGerbang(regionId) {
  LF_Dunia_GERBANG.forEach(g => {
    const u = g.ujung[regionId];
    if (!u) return;
    const [lx, lz] = u.luar, ax = lx !== 0;
    // maju = ke arah luar wilayah, samping = geseran dari tengah jalan
    const titik = (maju, samping) => ax ? [u.x + lx * maju, u.z + samping] : [u.x + samping, u.z + lz * maju];
    const balok = (induk, panjang, tinggi, lebar, warna, maju, samping, y, opsi) => {
      const [x, z] = titik(maju, samping);
      induk.add(makeVoxel(ax ? panjang : lebar, tinggi, ax ? lebar : panjang, warna, x, y, z, opsi));
    };

    // Mulut jembatan dan portal: hanya tampil saat terbuka
    const jalan = new THREE.Group();
    balok(jalan, 7, 0.5, 6, 0xffffff, 2.5, 0, -0.22, { tex: 'path', castShadow: false, edges: true });
    [-3, 3].forEach(s => balok(jalan, 7, 0.5, 0.35, 0x8a6a4a, 2.5, s, 0.25, { tex: 'crate', castShadow: false }));
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4),
      new THREE.MeshBasicMaterial({ color: 0x47e08e, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    portal.position.set(u.x, 2.1, u.z);
    portal.rotation.y = ax ? Math.PI / 2 : 0;
    jalan.add(portal);

    // Segel: palang kayu dan bilah merah
    const segel = new THREE.Group();
    [0.5, 1.3, 2.1].forEach(y => balok(segel, 0.5, 0.45, 8, 0x8a4b32, 0, 0, y, { tex: 'crate', edges: true }));
    balok(segel, 0.2, 0.25, 8, 0xff3b4e, 0, 0, 3, { emissive: 0xff3b4e, emissiveIntensity: 1, castShadow: false });

    const matTiang = new THREE.MeshBasicMaterial();
    [-4.2, 4.2].forEach(s => {
      const [x, z] = titik(0, s);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), matTiang);
      t.position.set(x, 2.3, z);
      scene.add(t);
    });

    scene.add(jalan, segel);
    LF_Dunia_penanda[g.id] = { jalan, segel, matTiang };
  });
  LF_Dunia_segarkanGerbang();
}

function LF_Dunia_segarkanGerbang() {
  LF_Dunia_GERBANG.forEach(g => {
    const buka = LF_Dunia_gerbangBuka(g);
    const p = LF_Dunia_penanda[g.id];
    if (!p) return; // gerbang di wilayah yang tidak dimuat
    p.jalan.visible = buka;
    p.segel.visible = !buka;
    p.matTiang.color.setHex(buka ? 0x47e08e : 0xff3b4e);
  });
}
// Minimap: skala melebar setelah ada wilayah baru yang terbuka
const LF_Dunia_jangkauanPeta = () => (LF_Dunia_terbuka.size > 1 ? 82 : WORLD_HALF);

function LF_Dunia_gambarPeta(ctx, toX, toY) {
  const kotak = (k) => ctx.fillRect(toX(k.minX), toY(k.minZ), toX(k.maxX) - toX(k.minX), toY(k.maxZ) - toY(k.minZ));
  ctx.fillStyle = '#3f6b3a';
  LF_Dunia_WILAYAH.forEach(w => { if (w.area && LF_Dunia_terbuka.has(w.id)) kotak(w.area); });
  LF_Dunia_GERBANG.forEach(g => { if (LF_Dunia_gerbangBuka(g)) kotak(g.jalur); });
  LF_Dunia_GERBANG.forEach(g => {
    ctx.fillStyle = LF_Dunia_gerbangBuka(g) ? '#47e08e' : '#ff3b4e';
    ctx.fillRect(toX(g.x) - 2, toY(g.z) - 2, 4, 4);
  });
  if (LF_Dunia_terbuka.has(LF_Dunia_ALTAR.regionId)) {
    ctx.fillStyle = '#c77dff';
    ctx.fillRect(toX(LF_Dunia_ALTAR.x) - 3, toY(LF_Dunia_ALTAR.z) - 3, 6, 6);
  }
}

// --- Event masuk ---
function LF_Dunia_buka(regionId) {
  const w = LF_Dunia_cari(regionId);
  if (!w || LF_Dunia_terbuka.has(w.id)) return;
  LF_Dunia_terbuka.add(w.id);
  LF_Dunia_segarkanGerbang();
  if (gameState === 'playing') toast(`Segel terlepas! Jalan ke ${w.nama} terbuka.`);
}

window.addEventListener('lf:main_quest_completed', (e) => LF_Dunia_buka((e.detail || {}).unlockedRegionId));

window.addEventListener('lf:region_unlocked', (e) => {
  const d = e.detail || {};
  const g = LF_Dunia_GERBANG.find(x => x.id === d.gateId);
  LF_Dunia_buka(d.regionId || (g && g.ke));
});

window.addEventListener('lf:altar_summon_ready', (e) => {
  const d = e.detail || {};
  if (d.regionId === LF_Dunia_ALTAR.regionId && d.altarId === LF_Dunia_ALTAR.id) LF_Dunia_siapSummon.add(d.altarId);
});

// --- Gerbang dan altar ---
function LF_Dunia_cobaGerbang(g) {
  const balik = LF_Dunia_wilayahKini === g.ke;
  const unlocked = LF_Dunia_gerbangBuka(g);
  LF_Dunia_kirim('lf:gate_interact_attempt', {
    fromRegionId: balik ? g.ke : g.dari, toRegionId: balik ? g.dari : g.ke, unlocked
  });
  if (!unlocked) toast(`🔒 Gerbang ke ${LF_Dunia_cari(g.ke).nama} masih tersegel. Selesaikan misi utama.`);
}

// Gerbang milik wilayah aktif yang berada dalam jarak r dari pemain
const LF_Dunia_gerbangDekat = (r) => LF_Dunia_GERBANG.find(g => {
  const u = g.ujung[LF_Dunia_wilayahKini];
  return u && Math.hypot(player.x - u.x, player.z - u.z) < r;
});
const LF_Dunia_seberang = (g) => (LF_Dunia_wilayahKini === g.ke ? g.dari : g.ke);

const LF_Dunia_bossHidup = () => enemies.some(e => e.miniboss);
const LF_Dunia_bisaPanggil = () =>
  LF_Dunia_wilayahKini === LF_Dunia_ALTAR.regionId && LF_Dunia_terbuka.has(LF_Dunia_ALTAR.regionId) &&
  LF_Dunia_siapSummon.has(LF_Dunia_ALTAR.id) && !LF_Dunia_kalah.has(LF_Dunia_ALTAR.boss.id) && !LF_Dunia_bossHidup();

function LF_Dunia_panggilBoss() {
  if (!LF_Dunia_bisaPanggil()) return;
  const { x, z, regionId, boss } = LF_Dunia_ALTAR;
  const e = spawnEnemy('boss', x, z);
  e.miniboss = { regionId, bossId: boss.id, nama: boss.nama };
  e.wilayah = regionId;
  e.aggro = true;
  e.cd = 1.5;
  e.hp = e.maxHp = boss.hp;
  e.dmg = boss.dmg;
  e.radius *= boss.skala;
  e.mesh.scale.setScalar(boss.skala);
  SFX.slam();
  toast(`${boss.nama} muncul!`);
}

// Untuk tombol E / tombol interaksi layar sentuh (js/sistem/ui-input.js)
function LF_Dunia_interaksi() {
  const g = LF_Dunia_gerbangDekat(4);
  if (g) {
    const buka = LF_Dunia_gerbangBuka(g);
    const label = buka ? `[E] Menuju ${LF_Dunia_cari(LF_Dunia_seberang(g)).nama}` : '[E] Periksa segel gerbang';
    return { type: 'lf_dunia', label, aksi: () => (buka ? LF_Dunia_pindah(LF_Dunia_seberang(g), { gerbang: g }) : LF_Dunia_cobaGerbang(g)) };
  }
  const a = LF_Dunia_ALTAR;
  if (Math.hypot(player.x - a.x, player.z - a.z) >= 5 || LF_Dunia_bossHidup() || LF_Dunia_kalah.has(a.boss.id)) return null;
  return LF_Dunia_bisaPanggil()
    ? { type: 'lf_dunia', label: '[E] Panggil mini-boss', aksi: LF_Dunia_panggilBoss }
    : { type: 'lf_dunia', label: '[E] Altar masih tertidur', aksi: () => toast('Altar belum menjawab panggilanmu.') };
}

// --- Musuh wilayah ---
function LF_Dunia_hapusMusuh(syarat) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!syarat(e)) continue;
    enemies.splice(i, 1);
    scene.remove(e.mesh);
    if (e.mesh.userData.bodyMat) e.mesh.userData.bodyMat.dispose();
    e.hpEl.remove();
  }
}

// Musuh pulau dibuat baru setiap kali wilayahnya dimuat
function LF_Dunia_spawnMusuh(w) {
  if (!w.area) return;
  const [x, z] = w.pusat;
  w.musuh.forEach(([tipe, jumlah]) => {
    const sebelum = enemies.length;
    spawnGroup(tipe, jumlah, { minX: x - 11, maxX: x + 11, minZ: z - 11, maxZ: z + 11 });
    enemies.slice(sebelum).forEach(e => { e.wilayah = w.id; });
  });
}

// --- Dipanggil dari js/sistem/ui-input.js saat bangkit ---
function LF_Dunia_bangkit() {
  const w = LF_Dunia_cari(LF_Dunia_wilayahKini) || LF_Dunia_WILAYAH[0];
  LF_Dunia_hapusMusuh(e => e.wilayah || (e.minion && w.area));
  player.x = w.spawn.x;
  player.z = w.spawn.z;
  LF_Dunia_spawnMusuh(w);
  LF_Dunia_kirim('lf:region_entered', { regionId: w.id });
  return w;
}

// --- Dipanggil dari js/pertarungan/aksi.js ---
function LF_Dunia_kalahkan(e) {
  if (!e.miniboss) return; // Golem adalah bos cerita, bukan mini-boss altar
  const { regionId, bossId } = e.miniboss;
  LF_Dunia_kalah.add(bossId);
  try { localStorage.setItem(LF_Dunia_KUNCI_KALAH, JSON.stringify([...LF_Dunia_kalah])); } catch (_) {}
  LF_Dunia_kirim('lf:miniboss_defeated', { regionId, bossId });
}

// --- Dipanggil dari js/main.js ---
function LF_Dunia_updateWilayah() {
  if (LF_Dunia_aura) {
    LF_Dunia_aura.visible = LF_Dunia_siapSummon.has(LF_Dunia_ALTAR.id) && !LF_Dunia_kalah.has(LF_Dunia_ALTAR.boss.id);
    LF_Dunia_aura.rotation.y = performance.now() * 0.002;
  }
  if (gameState !== 'playing' || LF_Transisi_aktif()) return;

  // Frame pertama main: posisi dari save bisa berada di wilayah lain
  if (!LF_Dunia_wilayahKini) {
    const tujuan = LF_Dunia_wilayahDari(player.x, player.z);
    if (tujuan.id !== LF_Dunia_dimuat) { LF_Dunia_pindah(tujuan.id, { posisi: { x: player.x, z: player.z } }); return; }
    LF_Dunia_wilayahKini = tujuan.id;
    LF_Dunia_kirim('lf:region_entered', { regionId: tujuan.id });
  }

  // Melangkah masuk portal terbuka = pindah wilayah
  const pintu = LF_Dunia_gerbangDekat(2.2);
  if (pintu && LF_Dunia_gerbangBuka(pintu) && !Dialogue.active && !modalOpen()) {
    LF_Dunia_pindah(LF_Dunia_seberang(pintu), { gerbang: pintu });
    return;
  }

  // Sinyal sekali tiap kali mendekati gerbang
  LF_Dunia_GERBANG.forEach(g => {
    const u = g.ujung[LF_Dunia_wilayahKini];
    const dekat = !!u && Math.hypot(player.x - u.x, player.z - u.z) < 4;
    if (dekat && !LF_Dunia_dekatGerbang.has(g.id)) { LF_Dunia_dekatGerbang.add(g.id); LF_Dunia_cobaGerbang(g); }
    else if (!dekat) LF_Dunia_dekatGerbang.delete(g.id);
  });

  const lawan = enemies.find(e => e.miniboss);
  const golem = enemies.some(e => e.type === 'boss' && !e.miniboss);
  document.getElementById('boss-name-text').textContent = !golem && lawan ? lawan.miniboss.nama : 'GOLEM ANOMALI';
  document.getElementById('boss-bar-wrap').classList.toggle('show', golem || !!lawan);
}
