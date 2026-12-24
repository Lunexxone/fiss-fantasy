'use strict';

// === 4. World & Lighting ===
const WORLD_HALF = 34; // dunia diperbesar ~2.6x luas! walkable bounds ~ [-32.5, 32.5]
const colliders = []; // { minX, maxX, minZ, maxZ }
const breakables = []; // crates
const campfires = [];
const clouds = [];
const crystals = [];
const swayingTrees = [];
const braziers = [];
const fireflies = [];
const worldAnimProps = [];

function addBoxCollider(x, z, w, d) {
  colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
}

// Lighting objects for dynamic chapter mood shifts
const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x4f6342, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1cc, 1.15);
sunLight.position.set(28, 44, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(LF_HEMAT ? 1024 : 2048, LF_HEMAT ? 1024 : 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 135;
const sc = 44;
sunLight.shadow.camera.left = -sc;
sunLight.shadow.camera.right = sc;
sunLight.shadow.camera.top = sc;
sunLight.shadow.camera.bottom = -sc;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

const rimLight = new THREE.DirectionalLight(0x88bfff, 0.34);
rimLight.position.set(-24, 16, -26);
scene.add(rimLight);

const altarLight = new THREE.PointLight(0x45d9ff, 0, 24, 1.35);
altarLight.position.set(0, 3.8, -14.5);
scene.add(altarLight);

const LIGHTING_PRESETS = {
  1: { // Siang hangat (Babak 1)
    bg: 0x8cc9e8, fog: 0x8cc9e8,
    hemiSky: 0xd4f0ff, hemiGnd: 0x526b42, hemiInt: 0.6,
    sunCol: 0xfff2cc, sunInt: 0.98, sunPos: [26, 42, 22],
    rimCol: 0x99d0ff, rimInt: 0.28, altarInt: 0.8
  },
  2: { // Senja oranye panjang (Babak 2)
    bg: 0xd98a6c, fog: 0xd48361,
    hemiSky: 0xffb38a, hemiGnd: 0x452d36, hemiInt: 0.54,
    sunCol: 0xff914d, sunInt: 1.04, sunPos: [-36, 18, 18],
    rimCol: 0x6c80c9, rimInt: 0.42, altarInt: 1.8
  },
  3: { // Malam biru tua (Babak 3 - Boss)
    bg: 0x162038, fog: 0x1a2642,
    hemiSky: 0x4a6aa8, hemiGnd: 0x161b29, hemiInt: 0.46,
    sunCol: 0x8eb8ff, sunInt: 0.68, sunPos: [20, 32, -20],
    rimCol: 0x45d9ff, rimInt: 0.45, altarInt: 3.8
  }
};
let currentMood = 1;
let targetMood = LIGHTING_PRESETS[1];

function setChapterLighting(chapter) {
  currentMood = chapter;
  targetMood = LIGHTING_PRESETS[chapter] || LIGHTING_PRESETS[1];
}

function updateLighting(dt) {
  const k = Math.min(1, dt * 1.4);
  const m = LF_Dunia_suasana() || targetMood;
  const [px, pz] = LF_Dunia_pusatCahaya();
  scene.background.lerp(new THREE.Color(m.bg), k);
  scene.fog.color.lerp(new THREE.Color(m.fog), k);
  hemiLight.color.lerp(new THREE.Color(m.hemiSky), k);
  hemiLight.groundColor.lerp(new THREE.Color(m.hemiGnd), k);
  hemiLight.intensity += (m.hemiInt - hemiLight.intensity) * k;
  sunLight.color.lerp(new THREE.Color(m.sunCol), k);
  sunLight.intensity += (m.sunInt - sunLight.intensity) * k;
  // Matahari ikut pindah supaya bayangan tetap ada di wilayah aktif
  sunLight.target.position.set(px, 0, pz);
  sunLight.position.lerp(new THREE.Vector3(m.sunPos[0] + px, m.sunPos[1], m.sunPos[2] + pz), k);
  rimLight.color.lerp(new THREE.Color(m.rimCol), k);
  rimLight.intensity += (m.rimInt - rimLight.intensity) * k;
  altarLight.intensity += (m.altarInt - altarLight.intensity) * k;
}

function buildWorld() {
  // Diorama utama 72x72 berlapis rumput, tanah, dan batu tebing bertekstur
  scene.add(makeVoxel(72, 0.9, 72, 0xffffff, 0, -0.45, 0, { tex: 'grass', texRepeat: [18, 18], castShadow: false }));
  scene.add(makeVoxel(72.4, 2.8, 72.4, 0xffffff, 0, -2.3, 0, { tex: 'dirt', texRepeat: [18, 2], castShadow: false }));
  scene.add(makeVoxel(73.0, 5.2, 73.0, 0xffffff, 0, -6.3, 0, { tex: 'stone', texRepeat: [16, 2], castShadow: false }));

  // Lapisan bawah pulau melayang (floating diorama feel)
  scene.add(makeVoxel(58, 3.6, 58, 0xd8dde8, 0, -10.5, 0, { tex: 'stone', texRepeat: [10, 1], castShadow: false }));

  // Variasi petak rumput bertekstur checkerboard halus (zona tengah)
  for (let gx = -30; gx <= 30; gx += 4) {
    for (let gz = -30; gz <= 30; gz += 4) {
      if ((Math.abs(gx) + Math.abs(gz)) % 8 === 0) {
        scene.add(makeVoxel(3.9, 0.04, 3.9, 0xffffff, gx, 0.01, gz, { tex: 'grass_alt', castShadow: false }));
      }
    }
  }

  // Jalan batu bertekstur menghubungkan seluruh bioma
  const pathTiles = [];
  // Utara-Selatan utama (Menara Selatan -> Kamp -> Altar Utara)
  for (let z = -22; z <= 34; z += 1.65) pathTiles.push([0, z]);
  // Timur-Barat utama (Reruntuhan Barat -> Kamp -> Hutan Timur)
  for (let x = -34; x <= 34; x += 1.65) pathTiles.push([x, 4]);
  // Jalur ke Reruntuhan Barat (Kira)
  for (let x = -19; x <= 0; x += 1.65) pathTiles.push([x, -3]);
  // Jalur ke Danau Tenggara
  for (let x = 2; x <= 14; x += 1.65) pathTiles.push([x, 12.5]);
  // Jalur luar timur menuju hutan dalam
  for (let z = -16; z <= 4; z += 1.65) pathTiles.push([18.5, z]);

  pathTiles.forEach(([px, pz], i) => {
    const shade = i % 2 ? 0xf5f7fb : 0xe3e7f0;
    scene.add(makeVoxel(1.58, 0.08, 1.58, shade, px, 0.03, pz, { tex: 'path', bump: true, bumpScale: 0.04, castShadow: false }));
  });

  // Lentera jalan untuk suasana hangat
  [[1.8, 14.5], [-1.8, 18.5], [6.5, 5.8], [-6.5, 2.2], [1.8, -4.5], [-1.8, -7.2], [16.5, 5.8]].forEach(([lx, lz]) => {
    scene.add(buildLanternPost(lx, lz));
    addBoxCollider(lx, lz, 0.4, 0.4);
  });

  // Danau Tenggara diperbesar dengan air beranimasi, pantai pasir, dermaga kayu & teratai
  scene.add(makeVoxel(13.5, 0.14, 9.2, 0xffffff, 18.5, 0.01, 18.5, { tex: 'water', texRepeat: [4, 3], roughness: 0.18, metalness: 0.25, castShadow: false }));
  // Tepi pasir
  scene.add(makeVoxel(14.7, 0.18, 0.9, 0xffffff, 18.5, 0.04, 13.5, { tex: 'sand', texRepeat: [6, 1], castShadow: false }));
  scene.add(makeVoxel(14.7, 0.18, 0.9, 0xffffff, 18.5, 0.04, 23.5, { tex: 'sand', texRepeat: [6, 1], castShadow: false }));
  scene.add(makeVoxel(0.9, 0.18, 10.4, 0xffffff, 11.4, 0.04, 18.5, { tex: 'sand', texRepeat: [1, 4], castShadow: false }));
  scene.add(makeVoxel(0.9, 0.18, 10.4, 0xffffff, 25.6, 0.04, 18.5, { tex: 'sand', texRepeat: [1, 4], castShadow: false }));
  // Dermaga kayu
  scene.add(makeVoxel(2.2, 0.22, 4.6, 0xe8cfb5, 16.5, 0.14, 15.2, { tex: 'crate', texRepeat: [1, 2], edges: true }));
  // Teratai di air
  [[15.2, 19.6], [20.5, 17.4], [22.2, 20.8], [18.8, 21.4]].forEach(([lx, lz]) => {
    scene.add(makeVoxel(0.85, 0.05, 0.85, 0x4ca353, lx, 0.09, lz, { castShadow: false }));
    scene.add(makeVoxel(0.24, 0.14, 0.24, 0xffb3c6, lx + 0.12, 0.15, lz - 0.08, { castShadow: false }));
  });

  // Altar Utara (Boss Arena diperbesar & lebih megah)
  scene.add(makeVoxel(19.5, 0.18, 14.5, 0xffffff, 0, 0.06, -13.5, { tex: 'mossy_stone', texRepeat: [6, 4], bump: true, castShadow: false, edges: true }));
  scene.add(makeVoxel(13.5, 0.14, 9.2, 0xffffff, 0, 0.15, -13.5, { tex: 'altar', texRepeat: [4, 3], castShadow: false }));
  // Cincin rune menyala di tengah altar
  scene.add(makeVoxel(4.8, 0.08, 4.8, 0x3bb4d6, 0, 0.22, -13.5, { tex: 'anomaly', emissive: 0x0088aa, emissiveIntensity: 0.78, castShadow: false }));

  // Pilar Sanctuary
  [[-8.5, -19.5], [8.5, -19.5], [-8.5, -7.5], [8.5, -7.5]].forEach(([px, pz]) => {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    p.add(makeVoxel(1.5, 0.65, 1.5, 0xffffff, 0, 0.32, 0, { tex: 'mossy_stone', bump: true, edges: true }));
    p.add(makeVoxel(1.05, 3.6, 1.05, 0xffffff, 0, 2.4, 0, { tex: 'stone', bump: true, edges: true }));
    p.add(makeVoxel(1.5, 0.55, 1.5, 0xffffff, 0, 4.4, 0, { tex: 'mossy_stone', bump: true, edges: true }));
    p.add(makeVoxel(0.5, 0.5, 0.5, 0x58e6ff, 0, 4.95, 0, { emissive: 0x00b4d8, emissiveIntensity: 1.15, castShadow: false }));
    scene.add(p);
    addBoxCollider(px, pz, 1.5, 1.5);
  });

  // Brazier api biru-emas di jalan masuk altar
  [[-3.6, -6.5], [3.6, -6.5], [-4.8, -21.5], [4.8, -21.5]].forEach(([bx, bz], i) => {
    const br = buildBrazierVoxel(bx, bz, i < 2 ? 0xff9436 : 0x58e6ff);
    scene.add(br);
    braziers.push(br);
    addBoxCollider(bx, bz, 0.8, 0.8);
  });

  // Reruntuhan Barat (area Kira + perluasan Barat Laut)
  const ruins = [
    [-13, -2, 1.25, 3.1, 1.25],
    [-13, -6, 1.25, 3.1, 1.25],
    [-13, -4, 1.25, 0.85, 5.2], // arch lintel
    [-17.5, 1.5, 1.7, 2.0, 4.6],
    [-10, -8.5, 1.8, 2.3, 1.25],
    // Reruntuhan luar tambahan
    [-24.5, -6.5, 1.6, 3.4, 1.6],
    [-24.5, -11.5, 1.6, 3.4, 1.6],
    [-24.5, -9, 1.4, 0.85, 6.2], // arch luar
    [-21.5, 10.5, 3.8, 1.8, 1.4],
    [-27.5, -2.5, 1.8, 2.6, 4.0]
  ];
  ruins.forEach(([rx, rz, rw, rh, rd], idx) => {
    if (idx === 2) {
      scene.add(makeVoxel(rw, rh, rd, 0xffffff, rx, 3.525, rz, { tex: 'ruin', bump: true, edges: true }));
    } else if (idx === 7) {
      scene.add(makeVoxel(rw, rh, rd, 0xffffff, rx, 3.825, rz, { tex: 'ruin', bump: true, edges: true }));
    } else {
      scene.add(makeVoxel(rw, rh, rd, idx % 2 ? 0xeae4d8 : 0xffffff, rx, rh / 2, rz, { tex: idx % 2 ? 'mossy_stone' : 'ruin', bump: true, edges: true }));
      // Batu tutup agar puncak tembok rapi (bukan untuk tiang gapura)
      if ([3, 4, 8, 9].includes(idx)) scene.add(makeVoxel(rw + 0.2, 0.24, rd + 0.2, 0xffffff, rx, rh + 0.12, rz, { tex: 'mossy_stone', edges: true }));
      addBoxCollider(rx, rz, rw, rd);
    }
  });

  // Menara Pengawas Rusak di Padang Rumput Selatan-Barat
  scene.add(buildWatchtowerVoxel(-13.5, 20.5));
  addBoxCollider(-13.5, 20.5, 3.2, 3.2);

  // Pembatas: hutan lebat di keempat sisi pulau
  buildBorderForest();

  // Api Unggun Kamp, Utara, dan Pos Selatan
  const cf1 = buildCampfireVoxel(0, 8);
  scene.add(cf1);
  campfires.push({ id: 'camp_base', name: 'Api Unggun Kamp', x: 0, z: 8, mesh: cf1 });
  addBoxCollider(0, 8, 1.2, 1.2);

  const cf2 = buildCampfireVoxel(-4.2, -3.5);
  scene.add(cf2);
  campfires.push({ id: 'camp_north', name: 'Api Unggun Utara', x: -4.2, z: -3.5, mesh: cf2 });
  addBoxCollider(-4.2, -3.5, 1.2, 1.2);

  const cf3 = buildCampfireVoxel(16.5, -10.5);
  scene.add(cf3);
  campfires.push({ id: 'camp_east', name: 'Api Unggun Timur', x: 16.5, z: -10.5, mesh: cf3 });
  addBoxCollider(16.5, -10.5, 1.2, 1.2);

  // Tenda di kamp utama & pos pengawas selatan
  scene.add(buildTentVoxel(-4.2, 10.2, 0.45));
  addBoxCollider(-4.2, 10.2, 2.4, 2.4);
  scene.add(buildTentVoxel(-8.5, 22.8, -0.55));
  addBoxCollider(-8.5, 22.8, 2.4, 2.4);

  // Pohon pinus bertingkat & pohon daun emas seperti referensi HUTAN_BARA.jpeg
  const treeSpots = [
    // Sekitar kamp & zona tengah (mix pinus gelap & pohon daun musim gugur hangat)
    [-10, 14, 1.15, 'pine', 0x265c4a], [-15, 11, 1.05, 'autumn'], [-17, 6, 1.2, 'pine', 0x204f3f],
    [-17, -11, 1.1, 'pine', 0x285e4c], [-14, -15, 1.0, 'autumn'],
    [7, 13, 1.08, 'pine', 0x245746], [16, 4, 1.2, 'autumn'], [17, -2, 1.05, 'pine', 0x1f4d3d],
    [15, -9, 1.15, 'pine', 0x2a614e], [12, -16, 1.02, 'autumn'],
    [10.5, 7.2, 0.92, 'pine', 0x285e4c], [13.8, -5.2, 0.95, 'pine', 0x204f3f],
    [-7.5, 4.2, 0.88, 'autumn'],
    // Hutan Timur Dalam
    [24, 10, 1.25, 'pine', 0x1f4d3d], [27.5, 8, 1.15, 'autumn'], [25, -3.5, 1.3, 'pine', 0x1a4235],
    [28.5, -10.5, 1.2, 'pine', 0x245746], [23.5, -16.5, 1.1, 'pine', 0x204f3f], [27, -22, 1.25, 'autumn'],
    [20.5, -24, 1.05, 'pine', 0x265c4a], [14.5, -26.5, 1.2, 'pine', 0x1f4d3d],
    // Hutan & Bukit Barat Luar
    [-26, 16, 1.2, 'pine', 0x245746], [-28.5, 9.5, 1.1, 'autumn'], [-29, -15.5, 1.3, 'pine', 0x1a4235],
    [-23, -21, 1.15, 'pine', 0x265c4a], [-16.5, -25.5, 1.25, 'autumn'], [-22, 24.5, 1.15, 'pine', 0x204f3f],
    // Padang Selatan
    [6.5, 22.5, 1.1, 'pine', 0x265c4a], [3.2, 27.5, 1.0, 'autumn'], [-5.2, 27.8, 1.2, 'pine', 0x204f3f],
    [-16.5, 27.5, 1.1, 'pine', 0x245746], [27.5, 24.5, 1.2, 'autumn'], [29, 15.5, 1.05, 'pine', 0x265c4a]
  ];
  treeSpots.forEach(([tx, tz, ts, kind, tc]) => {
    const tree = kind === 'autumn' ? buildAutumnTreeVoxel(tx, tz, ts) : buildPineTreeVoxel(tx, tz, ts, tc || 0x265c4a);
    scene.add(tree);
    swayingTrees.push(tree);
    addBoxCollider(tx, tz, 0.9 * ts, 0.9 * ts);
  });

  // Gerbang batu kuno berukir spiral (ikonik HUTAN_BARA.jpeg) di sisi barat-utara hutan
  scene.add(buildAncientGateVoxel(-22.5, -18.5, 0.65));
  addBoxCollider(-22.5, -18.5, 5.2, 2.2);

  // Batang kayu tumbang & bangku kayu di sekitar api unggun kamp
  const fallenLogs = [
    [2.3, 7.6, -0.45, false],
    [-2.5, 6.2, 0.55, false],
    [5.8, 10.6, 0.3, true],
    [-6.2, 13.8, -0.7, true],
    [13.2, -11.4, 0.6, true],
    [-8.5, -2.1, 0.25, false]
  ];
  fallenLogs.forEach(([lx, lz, rot, hollow]) => {
    scene.add(buildFallenLogVoxel(lx, lz, rot, hollow));
    addBoxCollider(lx, lz, 1.6, 0.8);
  });

  // Jamur bara bercahaya & jamur hutan di dekat pohon, batu, dan api unggun
  [
    [1.8, 6.3, true], [-1.9, 9.4, true], [4.6, 11.4, true], [-5.2, 8.6, true],
    [12.2, 5.6, true], [-11.8, 12.2, true], [14.8, -8.2, true], [-15.2, -3.5, true],
    [-8.2, 16.4, false], [10.4, 15.8, false], [-20.5, 13.5, true]
  ].forEach(([mx, mz, glow]) => {
    scene.add(buildMushroomCluster(mx, mz, glow));
  });

  // Pakis & semak rimbun khas hutan
  [
    [3.8, 6.2, 1.0], [-4.5, 7.2, 1.1], [8.5, 3.2, 1.2], [-9.2, 11.5, 1.0],
    [15.4, 1.8, 1.15], [-16.2, 3.8, 1.1], [11.2, -12.5, 1.0], [-12.4, -14.2, 1.2],
    [4.2, 24.2, 1.1], [-6.8, 25.4, 1.0]
  ].forEach(([fx, fz, fs]) => scene.add(buildFernCluster(fx, fz, fs)));
  [
    [-8.5, 12.8, 1.0], [9.2, 11.8, 1.1], [-14.5, 8.2, 0.95], [14.2, -1.5, 1.0],
    [-19.5, -13.5, 1.1], [19.8, -8.5, 1.05], [7.5, 19.5, 0.9]
  ].forEach(([bx, bz, bs]) => scene.add(buildBushVoxel(bx, bz, bs, 0x355e3a)));

  // Gugusan batu berlumut
  [[-19, 16, 1.1], [23, 2, 1.2], [-20, -17, 1.3], [14, -22, 1.0], [9, 25, 1.1], [-27, 22, 1.2]].forEach(([rx, rz, rs]) => {
    scene.add(buildRockCluster(rx, rz, rs));
    addBoxCollider(rx, rz, 1.4 * rs, 1.2 * rs);
  });

  // Rumpun bunga warna-warni di padang rumput
  [
    [5, 10, 0xffe066], [-6.5, 8.2, 0xff99aa], [8, 1.2, 0x99e6ff], [-9, 18.5, 0xffe066],
    [12, 10.5, 0xffb3c6], [22, 8.5, 0xffe066], [-18, 12.5, 0x99e6ff], [4, 21, 0xff99aa],
    [-4, 22.5, 0xffe066], [20, -5, 0x99e6ff], [-11, -12, 0xffb3c6]
  ].forEach(([fx, fz, fc]) => {
    scene.add(buildFlowerPatch(fx, fz, fc));
  });

  // Kristal Anomali Dekoratif
  [
    [-14, -10.5, 0x58e6ff], [13, 1.2, 0x58e6ff], [-9, -15, 0x9b72ff], [9.5, -14.5, 0x9b72ff],
    [-25.5, -16, 0x9b72ff], [26.5, -17.5, 0x58e6ff], [-21.5, -24.5, 0x58e6ff], [24.5, 7.5, 0x9b72ff]
  ].forEach(([cx, cz, col]) => {
    const cr = buildCrystalCluster(cx, cz, col);
    scene.add(cr);
    crystals.push(cr);
  });

  // Peti kayu yang dapat dihancurkan (lebih banyak untuk eksplorasi)
  const crateSpots = [
    [3.4, 9.5], [10.2, 1.8], [13.5, 4.2], [-8.8, 1.2], [-11.5, -6.2], [5.8, -4.5],
    [-11.0, 19.2], [21.5, 11.2], [22.8, -1.8], [-22.5, -7.2], [11.5, -23.5], [4.5, 19.5]
  ];
  crateSpots.forEach(([cx, cz]) => {
    const m = buildCrateVoxel(cx, cz);
    scene.add(m);
    breakables.push({ x: cx, z: cz, hp: 2, mesh: m, alive: true, flash: 0 });
  });

  // Awan Voxel melayang lebih luas
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Group();
    c.add(makeVoxel(5.2, 0.95, 2.5, 0xffffff, 0, 0, 0, { castShadow: false, opacity: 0.72 }));
    c.add(makeVoxel(2.9, 0.85, 2.0, 0xf2f6ff, -0.5, 0.72, 0, { castShadow: false, opacity: 0.72 }));
    c.position.set(-48 + i * 10.5, 15 + (i % 3) * 2.4, -34 + (i % 4) * 20);
    scene.add(c);
    clouds.push({ mesh: c, speed: 0.35 + (i % 3) * 0.14 });
  }

  // Kunang-kunang / partikel cahaya ambien melayang di lembah
  for (let i = 0; i < 28; i++) {
    const col = i % 3 === 0 ? 0x58e6ff : 0xffe484;
    const f = makeVoxel(0.14, 0.14, 0.14, col, 0, 0, 0, { emissive: col, emissiveIntensity: 1.5, castShadow: false, receiveShadow: false });
    const baseX = (Math.random() - 0.5) * 58;
    const baseZ = (Math.random() - 0.5) * 58;
    const baseY = 0.8 + Math.random() * 2.6;
    f.position.set(baseX, baseY, baseZ);
    scene.add(f);
    fireflies.push({ mesh: f, baseX, baseY, baseZ, phase: Math.random() * Math.PI * 2, spd: 0.6 + Math.random() * 0.9 });
  }
}
