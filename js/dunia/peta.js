'use strict';

// === 4. World & Lighting ===
const WORLD_HALF = 21; // walkable bounds ~ [-19.5, 19.5]
const colliders = []; // { x, z, r } or { minX, maxX, minZ, maxZ }
const breakables = []; // crates
const campfires = [];
const clouds = [];
const crystals = [];

function addBoxCollider(x, z, w, d) {
  colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
}

// Lighting objects for dynamic chapter mood shifts
const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x4f6342, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1cc, 1.15);
sunLight.position.set(22, 34, 18);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 95;
const sc = 28;
sunLight.shadow.camera.left = -sc;
sunLight.shadow.camera.right = sc;
sunLight.shadow.camera.top = sc;
sunLight.shadow.camera.bottom = -sc;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x88bfff, 0.32);
rimLight.position.set(-18, 12, -20);
scene.add(rimLight);

const altarLight = new THREE.PointLight(0x45d9ff, 0, 18, 1.4);
altarLight.position.set(0, 3.2, -13);
scene.add(altarLight);

const LIGHTING_PRESETS = {
  1: { // Siang hangat (Babak 1)
    bg: 0x8cc9e8, fog: 0x8cc9e8,
    hemiSky: 0xd4f0ff, hemiGnd: 0x526b42, hemiInt: 0.78,
    sunCol: 0xfff2cc, sunInt: 1.2, sunPos: [20, 34, 18],
    rimCol: 0x99d0ff, rimInt: 0.25, altarInt: 0.6
  },
  2: { // Senja oranye panjang (Babak 2)
    bg: 0xd98a6c, fog: 0xd48361,
    hemiSky: 0xffb38a, hemiGnd: 0x452d36, hemiInt: 0.62,
    sunCol: 0xff914d, sunInt: 1.25, sunPos: [-30, 15, 14],
    rimCol: 0x6c80c9, rimInt: 0.38, altarInt: 1.5
  },
  3: { // Malam biru tua (Babak 3 - Boss)
    bg: 0x18233c, fog: 0x1b2845,
    hemiSky: 0x4a6aa8, hemiGnd: 0x161b29, hemiInt: 0.48,
    sunCol: 0x8eb8ff, sunInt: 0.62, sunPos: [16, 26, -16],
    rimCol: 0x45d9ff, rimInt: 0.4, altarInt: 3.4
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
  scene.background.lerp(new THREE.Color(targetMood.bg), k);
  scene.fog.color.lerp(new THREE.Color(targetMood.fog), k);
  hemiLight.color.lerp(new THREE.Color(targetMood.hemiSky), k);
  hemiLight.groundColor.lerp(new THREE.Color(targetMood.hemiGnd), k);
  hemiLight.intensity += (targetMood.hemiInt - hemiLight.intensity) * k;
  sunLight.color.lerp(new THREE.Color(targetMood.sunCol), k);
  sunLight.intensity += (targetMood.sunInt - sunLight.intensity) * k;
  sunLight.position.lerp(new THREE.Vector3(...targetMood.sunPos), k);
  rimLight.color.lerp(new THREE.Color(targetMood.rimCol), k);
  rimLight.intensity += (targetMood.rimInt - rimLight.intensity) * k;
  altarLight.intensity += (targetMood.altarInt - altarLight.intensity) * k;
}

function buildWorld() {
  // Main diorama slab (grass top + soil/stone layers underneath)
  scene.add(makeVoxel(44, 0.8, 44, 0x5c9c4a, 0, -0.4, 0, { castShadow: false }));
  scene.add(makeVoxel(44.2, 2.2, 44.2, 0x735138, 0, -1.9, 0, { castShadow: false }));
  scene.add(makeVoxel(44.5, 4.0, 44.5, 0x4b5263, 0, -5.0, 0, { castShadow: false }));

  // Checkerboard subtle voxel grass tiles for tactile toy-block feel
  for (let gx = -20; gx <= 20; gx += 2) {
    for (let gz = -20; gz <= 20; gz += 2) {
      if ((Math.abs(gx) + Math.abs(gz)) % 4 === 0) {
        scene.add(makeVoxel(2, 0.04, 2, 0x67a852, gx, 0.01, gz, { castShadow: false }));
      }
    }
  }

  // Stone paths connecting Camp -> East Grove -> West Ruins -> North Altar
  const pathTiles = [];
  for (let z = -14; z <= 12; z += 1.6) pathTiles.push([0, z]);
  for (let x = -12; x <= 12; x += 1.6) pathTiles.push([x, 4]);
  for (let x = -11; x <= 0; x += 1.6) pathTiles.push([x, -3]);
  pathTiles.forEach(([px, pz], i) => {
    scene.add(makeVoxel(1.55, 0.08, 1.55, i % 2 ? 0x9aa0ad : 0x8b92a1, px, 0.03, pz, { castShadow: false }));
  });

  // Small voxel pond in south-east corner
  scene.add(makeVoxel(6.8, 0.14, 5.2, 0x3b8ec2, 12.5, 0.01, 12.5, { roughness: 0.25, metalness: 0.2, castShadow: false }));
  scene.add(makeVoxel(7.4, 0.2, 0.5, 0xb8a378, 12.5, 0.04, 9.75, { castShadow: false }));
  scene.add(makeVoxel(7.4, 0.2, 0.5, 0xb8a378, 12.5, 0.04, 15.25, { castShadow: false }));
  scene.add(makeVoxel(0.5, 0.2, 5.8, 0xb8a378, 9.0, 0.04, 12.5, { castShadow: false }));
  scene.add(makeVoxel(0.5, 0.2, 5.8, 0xb8a378, 16.0, 0.04, 12.5, { castShadow: false }));

  // North Sanctuary Altar (Boss Arena floor)
  scene.add(makeVoxel(15.5, 0.16, 11.5, 0x565e70, 0, 0.05, -12.5, { castShadow: false, edges: true }));
  scene.add(makeVoxel(11.5, 0.12, 7.5, 0x454c5e, 0, 0.14, -12.5, { castShadow: false }));
  // Glowing rune ring
  scene.add(makeVoxel(4.4, 0.08, 4.4, 0x3bb4d6, 0, 0.21, -12.5, { emissive: 0x0088aa, emissiveIntensity: 0.7, castShadow: false }));

  // Sanctuary pillars
  [[-7, -17.5], [7, -17.5], [-7, -7.5], [7, -7.5]].forEach(([px, pz]) => {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    p.add(makeVoxel(1.4, 0.6, 1.4, 0x676f82, 0, 0.3, 0, { edges: true }));
    p.add(makeVoxel(1.0, 3.2, 1.0, 0x7b8396, 0, 2.2, 0, { edges: true }));
    p.add(makeVoxel(1.4, 0.5, 1.4, 0x676f82, 0, 4.0, 0, { edges: true }));
    p.add(makeVoxel(0.45, 0.45, 0.45, 0x58e6ff, 0, 4.5, 0, { emissive: 0x00b4d8, emissiveIntensity: 1.0, castShadow: false }));
    scene.add(p);
    addBoxCollider(px, pz, 1.4, 1.4);
  });

  // West Ruins (Kira's area)
  const ruins = [
    [-13, -2, 1.2, 3.2, 1.2],
    [-13, -6, 1.2, 2.6, 1.2],
    [-13, -4, 1.2, 0.8, 5.2], // arch lintel (placed high below)
    [-16.5, 1.5, 1.6, 1.8, 4.5],
    [-10, -8.5, 1.8, 2.2, 1.2]
  ];
  ruins.forEach(([rx, rz, rw, rh, rd], idx) => {
    if (idx === 2) {
      scene.add(makeVoxel(rw, rh, rd, 0x9c9586, rx, 3.3, rz, { edges: true }));
    } else {
      scene.add(makeVoxel(rw, rh, rd, idx % 2 ? 0x8f8879 : 0xa39c8c, rx, rh / 2, rz, { edges: true }));
      addBoxCollider(rx, rz, rw, rd);
    }
  });

  // Cliff perimeter accents (decorative boundary rocks)
  for (let i = -20; i <= 20; i += 4) {
    if (Math.abs(i) < 4) continue;
    const h1 = 1.4 + (Math.abs(i * 7) % 15) / 10;
    scene.add(makeVoxel(2.2, h1, 1.6, 0x626978, i, h1 / 2, -20.8, { edges: true }));
    scene.add(makeVoxel(2.2, h1 * 0.7, 1.4, 0x5c6373, i, h1 * 0.35, 20.8, { edges: true }));
  }

  // Base Campfire (South-Center) & North Checkpoint Campfire
  const cf1 = buildCampfireVoxel(0, 8);
  scene.add(cf1);
  campfires.push({ id: 'camp_base', name: 'Api Unggun Kamp', x: 0, z: 8, mesh: cf1 });
  addBoxCollider(0, 8, 1.2, 1.2);

  const cf2 = buildCampfireVoxel(-4.2, -3.5);
  scene.add(cf2);
  campfires.push({ id: 'camp_north', name: 'Api Unggun Utara', x: -4.2, z: -3.5, mesh: cf2 });
  addBoxCollider(-4.2, -3.5, 1.2, 1.2);

  // Tent
  scene.add(buildTentVoxel(-4.2, 10.2, 0.45));
  addBoxCollider(-4.2, 10.2, 2.4, 2.4);

  // Trees around the valley
  const treeSpots = [
    [-10, 14, 1.15, 0x3a7d44], [-15, 11, 1.0, 0x2f6b3a], [-17, 6, 1.2, 0x3e8747],
    [-17, -11, 1.1, 0x357040], [-14, -15, 1.0, 0x2f6b3a],
    [7, 13, 1.05, 0x3e8747], [16, 4, 1.2, 0x357040], [17, -2, 1.05, 0x2f6b3a],
    [15, -9, 1.15, 0x3a7d44], [12, -16, 1.0, 0x2f6b3a],
    [10.5, 7.2, 0.9, 0x458f4b], [13.8, -5.2, 0.95, 0x3a7d44],
    [-7.5, 4.2, 0.85, 0x458f4b]
  ];
  treeSpots.forEach(([tx, tz, ts, tc]) => {
    scene.add(buildTreeVoxel(tx, tz, ts, tc));
    addBoxCollider(tx, tz, 0.9 * ts, 0.9 * ts);
  });

  // Decorative Anomaly Crystals
  [[-14, -10.5, 0x58e6ff], [13, 1.2, 0x58e6ff], [-9, -15, 0x9b72ff], [9.5, -14.5, 0x9b72ff]].forEach(([cx, cz, col]) => {
    const cr = buildCrystalCluster(cx, cz, col);
    scene.add(cr);
    crystals.push(cr);
  });

  // Breakable wooden crates containing survival materials
  const crateSpots = [
    [3.4, 9.5], [10.2, 1.8], [13.5, 4.2], [-8.8, 1.2], [-11.5, -6.2], [5.8, -4.5]
  ];
  crateSpots.forEach(([cx, cz]) => {
    const m = buildCrateVoxel(cx, cz);
    scene.add(m);
    breakables.push({ x: cx, z: cz, hp: 2, mesh: m, alive: true, flash: 0 });
  });

  // Floating Voxel Clouds (ambient diorama charm)
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.add(makeVoxel(4.5, 0.9, 2.2, 0xffffff, 0, 0, 0, { castShadow: false, opacity: 0.72 }));
    c.add(makeVoxel(2.6, 0.8, 1.8, 0xf2f6ff, -0.4, 0.7, 0, { castShadow: false, opacity: 0.72 }));
    c.position.set(-28 + i * 11, 13 + (i % 2) * 2.5, -22 + (i % 3) * 14);
    scene.add(c);
    clouds.push({ mesh: c, speed: 0.35 + (i % 3) * 0.12 });
  }
}
