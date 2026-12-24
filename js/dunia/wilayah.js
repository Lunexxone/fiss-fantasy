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
      minX: ax ? Math.min(t.x, ux) : u.x - 3, maxX: ax ? Math.max(t.x, ux) : u.x + 3,
      minZ: ax ? u.z - 3 : Math.min(t.z, uz), maxZ: ax ? u.z + 3 : Math.max(t.z, uz)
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
  cincin.position.y = 0.32;
  const sinar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), mat);
  sinar.position.y = 3.5;
  aura.add(cincin, sinar);
  aura.position.set(a.x, a.regionId === 'region_7_altar_bos' ? 0.95 : 0, a.z);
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
    balok(jalan, 7, 0.5, 6, 0xffffff, 2.5, 0, -0.22, { tex: 'path', castShadow: false, edges: true });
    [-3, 3].forEach(s => balok(jalan, 7, 0.5, 0.35, 0x8a6a4a, 2.5, s, 0.25, { tex: 'crate', castShadow: false }));
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4),
      new THREE.MeshBasicMaterial({ color: 0x47e08e, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    portal.position.set(u.x, 2.1, u.z);
    portal.rotation.y = ax ? Math.PI / 2 : 0;
    jalan.add(portal);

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
  LF_Dunia_GERBANG.forEach(g => { if (LF_Dunia_gerbangBuka(g)) kotak(g.jalur); });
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
