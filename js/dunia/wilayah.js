'use strict';

// === Logika 7 wilayah berantai, gerbang tersegel/terbuka, & 3 Altar (Mini-Boss I, II, Bos Utama) ===
// Data wilayah, gerbang, dan altar berada di js/dunia/wilayah-data.js.
// Builder diorama 7 wilayah berada di js/dunia/wilayah-bangun.js.
// Terima: lf:main_quest_completed {questId, completedRegionId, unlockedRegionId}
//         lf:region_unlocked {regionId, gateId, altarRegionId}
//         lf:altar_summon_ready {regionId, altarId}
// Kirim:  lf:region_entered {regionId}, lf:gate_interact_attempt {fromRegionId, toRegionId, unlocked},
//         lf:miniboss_defeated {regionId, bossId}

// Titik tiba: 5.5 unit ke arah dalam dari gerbang
const LF_Dunia_titikTiba = (u) => ({ x: u.x - u.luar[0] * 5.5, z: u.z - u.luar[1] * 5.5 });

const LF_Dunia_KUNCI_KALAH = 'lf_dunia_miniboss_v1';
const LF_Dunia_terbuka = new Set(LF_Dunia_WILAYAH.filter(w => w.terbukaAwal).map(w => w.id));
const LF_Dunia_siapSummon = new Set();
const LF_Dunia_kalah = new Set();
try { JSON.parse(localStorage.getItem(LF_Dunia_KUNCI_KALAH) || '[]').forEach(id => LF_Dunia_kalah.add(id)); } catch (_) {}
let LF_Dunia_wilayahKini = null;
const LF_Dunia_dekatGerbang = new Set();

const LF_Dunia_kirim = (nama, detail) => window.dispatchEvent(new CustomEvent(nama, { detail }));
const LF_Dunia_cari = (id) => LF_Dunia_WILAYAH.find(w => w.id === id);
const LF_Dunia_altarDi = (regionId) => LF_Dunia_ALTAR_LIST.find(a => a.regionId === regionId) || null;
const LF_Dunia_didalam = (k, x, z, r = 0) => x >= k.minX + r && x <= k.maxX - r && z >= k.minZ + r && z <= k.maxZ - r;
const LF_Dunia_gerbangBuka = (g) => LF_Dunia_terbuka.has(g.dari) && LF_Dunia_terbuka.has(g.ke);

function LF_Dunia_wilayahDari(x, z) {
  const pulau = LF_Dunia_WILAYAH.find(w => w.area && LF_Dunia_didalam(w.area, x, z));
  if (pulau) return pulau;
  const lembah = Math.abs(x) <= WORLD_HALF && Math.abs(z) <= WORLD_HALF;
  return (!lembah && LF_Dunia_cari(LF_Dunia_wilayahKini)) || LF_Dunia_WILAYAH[0];
}
const LF_Dunia_aktif = () => (gameState === 'title' ? null : LF_Dunia_cari(LF_Dunia_wilayahKini));

// Dipakai js/dunia/peta.js: suasana dan pusat bayangan matahari
const LF_Dunia_suasana = () => {
  const w = LF_Dunia_aktif();
  if (!w) return null;
  if (w.suasana) return w.suasana;
  if (w.id === 'region_1_hutan' && typeof currentMood !== 'undefined' && currentMood <= 1 && w.suasanaDiorama) {
    return w.suasanaDiorama;
  }
  return null;
};
const LF_Dunia_pusatCahaya = () => (LF_Dunia_aktif() || LF_Dunia_WILAYAH[0]).pusat;

// --- Helper kontur tunggal (dipakai builder diorama, fisika ketinggian, & spawn musuh) ---
function LF_Dunia_sungaiKabut(dx, dz) {
  return dz > -8 && Math.abs(dx - Math.sin(dz * 0.16) * 2.5) < 2.2;
}

function LF_Dunia_tinggiTerasKabut(dx, dz) {
  if (LF_Dunia_sungaiKabut(dx, dz)) return -0.25;
  // Koridor datar menuju gerbang utara (gate_2_3) & gerbang timur (gate_1_2 di dx=+17.5, dz=0)
  if (Math.abs(dx) <= 3.2 && dz <= -11.5) return 0.0;
  if (dx >= 12.0 && Math.abs(dz) <= 3.2) return 0.0;
  // Teras gazebo di barat laut
  if (dx >= -12.5 && dx <= -4.5 && dz >= -14.5 && dz <= -7.5) return 1.6;
  const distBack = Math.max(0, -dz - 2);
  if (distBack > 10 && Math.abs(dx) < 8) return 1.6;
  if (distBack > 6 && Math.abs(dx) < 12) return 1.2;
  if (distBack > 2 && Math.abs(dx) < 14) return 0.6;
  if (Math.abs(dx) > 13 && dz < 4) return 0.6;
  return 0.0;
}

// Ketinggian permukaan pijakan tunggal untuk pemain, musuh, drop, proyektil, & telegraph
function LF_Dunia_tinggiTanah(x, z) {
  const id = LF_Dunia_wilayahKini || (typeof LF_Dunia_dimuat !== 'undefined' && LF_Dunia_dimuat) || 'region_1_hutan';
  const w = LF_Dunia_cari(id);
  if (!w) return 0;

  if (id === 'region_1_hutan') {
    // Dermaga kayu di danau tenggara
    if (x >= 15.3 && x <= 17.7 && z >= 12.8 && z <= 17.6) return 0.25;
    // Altar Utara (Boss Arena awal)
    if (Math.abs(x) <= 2.4 && Math.abs(z + 13.5) <= 2.4) return 0.26;
    if (Math.abs(x) <= 6.75 && Math.abs(z + 13.5) <= 4.6) return 0.22;
    if (Math.abs(x) <= 9.75 && Math.abs(z + 13.5) <= 7.25) return 0.15;
    // Jembatan gerbang barat (gate_1_2)
    if (x <= -32.8 && Math.abs(z - 4) <= 3.1) return 0.08;
    // Jalan batu utama
    if (Math.abs(x) <= 0.85 && z >= -22.8 && z <= 34.8) return 0.07;
    if (Math.abs(z - 4) <= 0.85 && x >= -34.8 && x <= 34.8) return 0.07;
    if (Math.abs(z + 3) <= 0.85 && x >= -19.8 && x <= 0.8) return 0.07;
    return 0;
  }

  const dx = x - w.pusat[0];
  const dz = z - w.pusat[1];

  if (id === 'region_2_lembah_kabut') {
    // Dua jembatan kayu melintasi sungai
    if (Math.abs(dx - 1.5) <= 2.7 && Math.abs(dz - 4.0) <= 1.5) return 0.34;
    if (Math.abs(dx + 1.2) <= 2.5 && Math.abs(dz + 2.6) <= 1.35) return 0.34;
    // Koridor gerbang timur & utara
    if (dx >= 15.5 && Math.abs(dz - 4.0) <= 3.1) return 0.08;
    if (dz <= -15.5 && Math.abs(dx) <= 3.1) return 0.08;
    // Undakan jalan batu tengah (dx dalam [-1.4, 1.4])
    const baseH = LF_Dunia_tinggiTerasKabut(dx, dz);
    if (Math.abs(dx) <= 1.4 && dz >= -16.5 && dz <= 4.0) {
      return Math.max(0.14, baseH + 0.14);
    }
    if (Math.abs(dz - 4.0) <= 1.15 && Math.abs(dx) <= 16.5) {
      return Math.max(0.14, baseH + 0.14);
    }
    return Math.max(0, baseH);
  }

  if (id === 'region_3_reruntuhan') {
    // Lantai pola rune berpendar 3x3
    if (Math.abs(dx) <= 3.65 && Math.abs(dz) <= 3.65) return 0.14;
    // Bingkai undakan batu mengelilingi cekungan rune
    const onCurbX = Math.abs(dx) <= 5.6 && Math.abs(Math.abs(dz) - 6.2) <= 0.65;
    const onCurbZ = Math.abs(dz) <= 5.6 && Math.abs(Math.abs(dx) - 6.2) <= 0.65;
    if (onCurbX || onCurbZ) return 0.32;
    if (Math.abs(dx) <= 13 && Math.abs(dz) <= 13) return 0.11;
    return 0;
  }

  if (id === 'region_4_jurang_abu') {
    // Jembatan lengkung batu di tengah jurang (east-west)
    if (Math.abs(dx) <= 5.9 && Math.abs(dz) <= 2.3) {
      return Math.cos((dx / 6.2) * (Math.PI / 2)) * 0.7 + 0.2;
    }
    // Jembatan batu utara menuju gerbang gate_4_5
    if (Math.abs(dx) <= 2.8 && dz <= -1.8 && dz >= -18.5) return 0.18;
    // Tebing abu kiri/kanan
    if (Math.abs(dx) >= 4.9 && Math.abs(dx) <= 17.1 && Math.abs(dz) <= 17.1) return 0.165;
    return 0.08;
  }

  if (id === 'region_5_hutan_kristal') {
    // Dua jembatan kayu melintasi sungai kristal
    if (Math.abs(dx + 7.5) <= 1.4 && Math.abs(dz - 5.0) <= 2.4) return 0.36;
    if (Math.abs(dx - 7.5) <= 1.4 && Math.abs(dz - 5.0) <= 2.4) return 0.36;
    // Jalan batu utama & konektor gerbang timur
    if (Math.abs(dx) <= 1.6 && dz >= -6.5 && dz <= 15.5) return 0.15;
    if (Math.abs(dz - 5.0) <= 1.5 && Math.abs(dx) <= 15.0) return 0.15;
    if (dx >= 0 && dx <= 17.5 && Math.abs(dz) <= 1.6) return 0.15;
    if (Math.abs(dx) <= 17.1 && Math.abs(dz) <= 17.1) return 0.075;
    return 0;
  }

  if (id === 'region_6_gerbang_sumpah') {
    // Pelataran atas monumental
    if (Math.abs(dx) <= 13.0 && dz >= -14.0 && dz <= 2.0) {
      if (Math.abs(dx) <= 3.25 && dz >= -7.45 && dz <= -0.95) return 2.87;
      return 2.8;
    }
    // Tangga batu lebar monumental (7 undakan dari dz=8.5 ke dz=1.9)
    if (Math.abs(dx) <= 6.15 && dz >= 1.3 && dz <= 9.15) {
      let maxH = 0;
      for (let i = 0; i < 7; i++) {
        const cz = 8.5 - i * 1.1;
        if (Math.abs(dz - cz) <= 0.65) {
          maxH = Math.max(maxH, 0.41 + i * 0.4);
        }
      }
      if (maxH > 0) return maxH;
    }
    // Jalan batu pelataran depan (menghubungkan gate_5_6 <-> tangga <-> gate_6_7)
    if (Math.abs(dz - 11.0) <= 1.65 && Math.abs(dx) <= 18.0) return 0.12;
    if (Math.abs(dx) <= 3.2 && dz >= 8.5 && dz <= 12.6) return 0.12;
    return 0;
  }

  if (id === 'region_7_altar_bos') {
    const r = Math.hypot(dx, dz);
    if (Math.abs(dx) <= 2.2 && Math.abs(dz) <= 2.2) return 1.02;
    if (r <= 5.25) return 0.96;
    if (r <= 8.55) return 0.64;
    if (r <= 11.55) return 0.28;
    if (dx <= -10.5 && Math.abs(dz) <= 2.2) return 0.16;
    return 0;
  }

  return 0;
}

// Area air/jurang terlarang untuk spawn musuh
function LF_Dunia_posisiTidakAman(x, z) {
  const id = LF_Dunia_wilayahKini || 'region_1_hutan';
  const w = LF_Dunia_cari(id);
  if (!w) return false;
  if (id === 'region_1_hutan') return x > 10.5 && x < 26.5 && z > 12.5 && z < 24.5;
  const dx = x - w.pusat[0];
  const dz = z - w.pusat[1];
  if (id === 'region_2_lembah_kabut') {
    const onB1 = Math.abs(dx - 1.5) <= 2.6 && Math.abs(dz - 4.0) <= 1.4;
    const onB2 = Math.abs(dx + 1.2) <= 2.4 && Math.abs(dz + 2.6) <= 1.2;
    return LF_Dunia_sungaiKabut(dx, dz) && !onB1 && !onB2;
  }
  if (id === 'region_4_jurang_abu') {
    const onMainBridge = Math.abs(dx) <= 5.6 && Math.abs(dz) <= 2.2;
    const onNorthPath = Math.abs(dx) <= 2.6 && dz <= -1.8 && dz >= -18;
    return Math.abs(dx) < 5.0 && !onMainBridge && !onNorthPath;
  }
  if (id === 'region_5_hutan_kristal') {
    const onRiver = Math.abs(dz - 5.0) < 2.2 && Math.abs(dx) > 3.0;
    const onB1 = Math.abs(dx + 7.5) <= 1.3 && Math.abs(dz - 5.0) <= 2.4;
    const onB2 = Math.abs(dx - 7.5) <= 1.3 && Math.abs(dz - 5.0) <= 2.4;
    return onRiver && !onB1 && !onB2;
  }
  if (id === 'region_6_gerbang_sumpah') {
    return Math.abs(dx) <= 13.0 && dz >= -14.0 && dz <= 2.0;
  }
  return false;
}

// Batas jalan: hanya wilayah aktif + mulut gerbangnya yang terbuka (dipakai resolveCollisions)
function LF_Dunia_jagaBatas(ent, radius) {
  if (!LF_Dunia_wilayahKini && gameState === 'playing') return;
  const w = LF_Dunia_cari(LF_Dunia_wilayahKini) || LF_Dunia_WILAYAH[0];
  const tepi = WORLD_HALF - 1;
  const kotak = [w.area || { minX: -tepi, maxX: tepi, minZ: -tepi, maxZ: tepi }];
  LF_Dunia_GERBANG.forEach(g => {
    const u = g.ujung[w.id];
    if (!u || !LF_Dunia_gerbangBuka(g)) return;
    const t = LF_Dunia_titikTiba(u), ax = u.luar[0] !== 0;
    const ux = u.x + u.luar[0], uz = u.z + u.luar[1];
    kotak.push({
      minX: ax ? Math.min(t.x, ux) : u.x - 2.8, maxX: ax ? Math.max(t.x, ux) : u.x + 2.8,
      minZ: ax ? u.z - 2.8 : Math.min(t.z, uz), maxZ: ax ? u.z + 2.8 : Math.max(t.z, uz)
    });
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

// --- Dispatcher builder pulau untuk ke-6 wilayah luar ---
function LF_Dunia_bangunPulau(wil) {
  switch (wil.id) {
    case 'region_2_lembah_kabut': LF_Dunia_bangunLembahKabut(wil); return;
    case 'region_3_reruntuhan': LF_Dunia_bangunReruntuhanRune(wil); return;
    case 'region_4_jurang_abu': LF_Dunia_bangunJurangAbu(wil); return;
    case 'region_5_hutan_kristal': LF_Dunia_bangunHutanKristal(wil); return;
    case 'region_6_gerbang_sumpah': LF_Dunia_bangunGerbangSumpah(wil); return;
    case 'region_7_altar_bos': LF_Dunia_bangunAltarBos7(wil); return;
    default: LF_Dunia_bangunLembahKabut(wil);
  }
}

// --- Aura altar dan gerbang ---
let LF_Dunia_aura = null;
let LF_Dunia_penanda = {};

function LF_Dunia_bangunAura(regionId) {
  const a = LF_Dunia_altarDi(regionId);
  if (!a) return;
  const aura = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: a.warna || 0xc77dff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const cincin = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.5, 4), mat);
  cincin.rotation.x = -Math.PI / 2;
  cincin.position.y = 0.22;
  const sinar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), mat);
  sinar.position.y = 3.5;
  aura.add(cincin, sinar);
  const ay = a.regionId === 'region_7_altar_bos' ? 0.98 : (a.regionId === 'region_3_reruntuhan' ? 0.14 : 0.15);
  aura.position.set(a.x, ay, a.z);
  aura.visible = false;
  scene.add(aura);
  LF_Dunia_aura = aura;
}

function LF_Dunia_bangunGerbang(regionId) {
  LF_Dunia_GERBANG.forEach(g => {
    const u = g.ujung[regionId];
    if (!u) return;
    const [lx, lz] = u.luar, ax = lx !== 0;
    const titik = (maju, samping) => ax ? [u.x + lx * maju, u.z + samping] : [u.x + samping, u.z + lz * maju];
    const balok = (induk, panjang, tinggi, lebar, warna, maju, samping, y, opsi) => {
      const [x, z] = titik(maju, samping);
      induk.add(makeVoxel(ax ? panjang : lebar, tinggi, ax ? lebar : panjang, warna, x, y, z, opsi));
    };

    const jalan = new THREE.Group();
    // Dek jembatan terangkat sedikit agar tidak z-fighting dengan rumput/tanah dasar
    const majuDek = regionId === 'region_1_hutan' ? 3.5 : 2.8;
    const panjangDek = regionId === 'region_1_hutan' ? 8.2 : 7.0;
    balok(jalan, panjangDek, 0.42, 6.0, 0xffffff, majuDek, 0, -0.13, { tex: 'path', castShadow: false, edges: true });
    // Pagar samping sejajar tepat dengan tiang gerbang
    [-3.05, 3.05].forEach(s => balok(jalan, panjangDek, 0.56, 0.36, 0x8a6a4a, majuDek, s, 0.34, { tex: 'crate', castShadow: false, edges: true }));
    // Bidang portal tipis pas di dalam bingkai tiang
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 4.1),
      new THREE.MeshBasicMaterial({ color: 0x47e08e, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    portal.position.set(u.x, 2.15, u.z);
    portal.rotation.y = ax ? Math.PI / 2 : 0;
    jalan.add(portal);

    const segel = new THREE.Group();
    [0.55, 1.35, 2.15].forEach(y => balok(segel, 0.48, 0.46, 6.2, 0x8a4b32, 0, 0, y, { tex: 'crate', edges: true }));
    balok(segel, 0.24, 0.28, 6.2, 0xff3b4e, 0, 0, 3.0, { emissive: 0xff3b4e, emissiveIntensity: 1, castShadow: false });

    // Bingkai tiang + balok ambang atas menyatu rapi dengan pagar jembatan
    const matTiang = new THREE.MeshBasicMaterial();
    [-3.35, 3.35].forEach(s => {
      const [x, z] = titik(0, s);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), matTiang);
      t.position.set(x, 2.3, z);
      scene.add(t);
    });
    const [axX, axZ] = titik(0, 0);
    const ambang = new THREE.Mesh(new THREE.BoxGeometry(ax ? 0.76 : 7.4, 0.52, ax ? 7.4 : 0.76), matTiang);
    ambang.position.set(axX, 4.5, axZ);
    scene.add(ambang);

    scene.add(jalan, segel);
    LF_Dunia_penanda[g.id] = { jalan, segel, matTiang };
  });
  LF_Dunia_segarkanGerbang();
}

function LF_Dunia_segarkanGerbang() {
  LF_Dunia_GERBANG.forEach(g => {
    const buka = LF_Dunia_gerbangBuka(g);
    const p = LF_Dunia_penanda[g.id];
    if (!p) return;
    p.jalan.visible = buka;
    p.segel.visible = !buka;
    p.matTiang.color.setHex(buka ? 0x47e08e : 0xff3b4e);
  });
}

// Minimap: skala melebar setelah ada wilayah baru yang terbuka
const LF_Dunia_jangkauanPeta = () => (LF_Dunia_terbuka.size > 1 ? 160 : WORLD_HALF);

function LF_Dunia_gambarPeta(ctx, toX, toY) {
  const kotak = (k) => ctx.fillRect(toX(k.minX), toY(k.minZ), toX(k.maxX) - toX(k.minX), toY(k.maxZ) - toY(k.minZ));
  ctx.fillStyle = '#3f6b3a';
  LF_Dunia_WILAYAH.forEach(w => { if (w.area && LF_Dunia_terbuka.has(w.id)) kotak(w.area); });
  // Gambar jalur penghubung tepat dari pintu ke pintu antar wilayah
  ctx.lineWidth = 3;
  LF_Dunia_GERBANG.forEach(g => {
    if (!LF_Dunia_gerbangBuka(g)) return;
    const u1 = g.ujung[g.dari], u2 = g.ujung[g.ke];
    ctx.strokeStyle = '#6c8765';
    ctx.beginPath();
    ctx.moveTo(toX(u1.x), toY(u1.z));
    ctx.lineTo(toX(g.x), toY(u1.z));
    ctx.lineTo(toX(g.x), toY(u2.z));
    ctx.lineTo(toX(u2.x), toY(u2.z));
    ctx.stroke();
  });
  LF_Dunia_GERBANG.forEach(g => {
    ctx.fillStyle = LF_Dunia_gerbangBuka(g) ? '#47e08e' : '#ff3b4e';
    ctx.fillRect(toX(g.x) - 2, toY(g.z) - 2, 4, 4);
  });
  LF_Dunia_ALTAR_LIST.forEach(a => {
    if (!LF_Dunia_terbuka.has(a.regionId)) return;
    ctx.fillStyle = '#' + (a.warna || 0xc77dff).toString(16).padStart(6, '0');
    ctx.fillRect(toX(a.x) - 2.5, toY(a.z) - 2.5, 5, 5);
  });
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
  const a = LF_Dunia_ALTAR_LIST.find(x => x.regionId === d.regionId && x.id === d.altarId);
  if (a) LF_Dunia_siapSummon.add(a.id);
});

// --- Gerbang dan altar ---
function LF_Dunia_cobaGerbang(g) {
  const balik = LF_Dunia_wilayahKini === g.ke;
  const unlocked = LF_Dunia_gerbangBuka(g);
  LF_Dunia_kirim('lf:gate_interact_attempt', {
    fromRegionId: balik ? g.ke : g.dari, toRegionId: balik ? g.dari : g.ke, unlocked
  });
  if (!unlocked) toast(`Gerbang ke ${LF_Dunia_cari(g.ke).nama} masih tersegel. Selesaikan misi utama.`);
}

const LF_Dunia_gerbangDekat = (r) => LF_Dunia_GERBANG.find(g => {
  const u = g.ujung[LF_Dunia_wilayahKini];
  return u && Math.hypot(player.x - u.x, player.z - u.z) < r;
});
const LF_Dunia_seberang = (g) => (LF_Dunia_wilayahKini === g.ke ? g.dari : g.ke);

const LF_Dunia_bossHidup = () => enemies.some(e => e.miniboss);
const LF_Dunia_bisaPanggil = (a) => {
  if (!a) return false;
  return LF_Dunia_wilayahKini === a.regionId && LF_Dunia_terbuka.has(a.regionId) &&
    LF_Dunia_siapSummon.has(a.id) && !LF_Dunia_kalah.has(a.boss.id) && !LF_Dunia_bossHidup();
};

function LF_Dunia_panggilBoss(a) {
  if (!LF_Dunia_bisaPanggil(a)) return;
  const { x, z, regionId, boss } = a;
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
  const a = LF_Dunia_altarDi(LF_Dunia_wilayahKini);
  if (!a || Math.hypot(player.x - a.x, player.z - a.z) >= 5.5 || LF_Dunia_bossHidup() || LF_Dunia_kalah.has(a.boss.id)) return null;
  return LF_Dunia_bisaPanggil(a)
    ? { type: 'lf_dunia', label: `[E] Panggil ${a.boss.nama}`, aksi: () => LF_Dunia_panggilBoss(a) }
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

function LF_Dunia_spawnMusuh(w) {
  if (!w.area || !w.musuh || !w.musuh.length) return;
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
  player.y = LF_Dunia_tinggiTanah(player.x, player.z);
  player.mesh.position.set(player.x, player.y, player.z);
  LF_Dunia_spawnMusuh(w);
  LF_Dunia_kirim('lf:region_entered', { regionId: w.id });
  return w;
}

// --- Dipanggil dari js/pertarungan/aksi.js ---
function LF_Dunia_kalahkan(e) {
  if (!e.miniboss) return;
  const { regionId, bossId } = e.miniboss;
  LF_Dunia_kalah.add(bossId);
  try { localStorage.setItem(LF_Dunia_KUNCI_KALAH, JSON.stringify([...LF_Dunia_kalah])); } catch (_) {}
  LF_Dunia_kirim('lf:miniboss_defeated', { regionId, bossId });
}

// --- Dipanggil dari js/main.js ---
function LF_Dunia_updateWilayah() {
  const aKini = LF_Dunia_altarDi(LF_Dunia_wilayahKini);
  if (LF_Dunia_aura && aKini) {
    LF_Dunia_aura.visible = LF_Dunia_siapSummon.has(aKini.id) && !LF_Dunia_kalah.has(aKini.boss.id);
    LF_Dunia_aura.rotation.y = performance.now() * 0.002;
  }
  if (gameState !== 'playing' || LF_Transisi_aktif()) return;

  if (!LF_Dunia_wilayahKini) {
    const tujuan = LF_Dunia_wilayahDari(player.x, player.z);
    if (tujuan.id !== LF_Dunia_dimuat) { LF_Dunia_pindah(tujuan.id, { posisi: { x: player.x, z: player.z } }); return; }
    LF_Dunia_wilayahKini = tujuan.id;
    LF_Dunia_kirim('lf:region_entered', { regionId: tujuan.id });
  }

  const pintu = LF_Dunia_gerbangDekat(2.2);
  if (pintu && LF_Dunia_gerbangBuka(pintu) && !Dialogue.active && !modalOpen()) {
    LF_Dunia_pindah(LF_Dunia_seberang(pintu), { gerbang: pintu });
    return;
  }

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
