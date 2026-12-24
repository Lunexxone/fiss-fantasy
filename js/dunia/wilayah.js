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
    suasana: { bg: 0xc9a77c, fog: 0xbf9a70, hemiSky: 0xffe0b0, hemiGnd: 0x5a4632, hemiInt: 0.55,
      sunCol: 0xffc27a, sunInt: 0.9, sunPos: [-30, 26, 18], rimCol: 0x8a7a66, rimInt: 0.3, altarInt: 0 },
    musuh: [['rusher', 4], ['shooter', 2]] },
  { id: 'region_3_altar_bos', nama: 'Altar Bos Kuno',
    pusat: [-62, -62], spawn: { x: -62, z: -48 }, lantai: 'mossy_stone', hiasan: 'stone',
    masuk: [[0, 1]],
    suasana: { bg: 0x241538, fog: 0x2b1a42, hemiSky: 0x8a62c8, hemiGnd: 0x1c1228, hemiInt: 0.55,
      sunCol: 0xc79bff, sunInt: 0.7, sunPos: [18, 34, -16], rimCol: 0xff5ac8, rimInt: 0.45, altarInt: 0 },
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
    x: -34, z: 4, sumbu: 'x', dek: [-45, -35], jalur: { minX: -48, maxX: -29, minZ: 1, maxZ: 7 } },
  { id: 'gate_reruntuhan_altar', dari: 'region_2_reruntuhan', ke: 'region_3_altar_bos',
    x: -62, z: -16, sumbu: 'z', dek: [-44, -14], jalur: { minX: -65, maxX: -59, minZ: -48, maxZ: -10 } },
  { id: 'gate_hutan_selatan', dari: 'region_1_hutan', ke: 'region_4_selatan',
    x: 0, z: 34, sumbu: 'z', dek: [35, 45], jalur: { minX: -3, maxX: 3, minZ: 29, maxZ: 48 } }
];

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
// Di atas jembatan (bukan lembah, bukan pulau) wilayah aktif tidak berubah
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

// Batas jalan: lembah + jembatan dan pulau yang sudah terbuka (dipakai resolveCollisions)
function LF_Dunia_jagaBatas(ent, radius) {
  const tepi = WORLD_HALF - 1;
  const kotak = [{ minX: -tepi, maxX: tepi, minZ: -tepi, maxZ: tepi }];
  LF_Dunia_WILAYAH.forEach(w => { if (w.area && LF_Dunia_terbuka.has(w.id)) kotak.push(w.area); });
  LF_Dunia_GERBANG.forEach(g => { if (LF_Dunia_gerbangBuka(g)) kotak.push(g.jalur); });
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

// --- Pulau dan altar (dibangun sebelum optimasi supaya baloknya ikut digabung) ---
function LF_Dunia_bangunPulau() {
  LF_Dunia_WILAYAH.filter(w => w.area).forEach(w => {
    const [x, z] = w.pusat;
    scene.add(makeVoxel(36, 0.9, 36, 0xffffff, x, -0.45, z, { tex: 'grass', texRepeat: [9, 9], castShadow: false }));
    scene.add(makeVoxel(36.4, 3, 36.4, 0xffffff, x, -2.4, z, { tex: 'dirt', texRepeat: [9, 1], castShadow: false }));
    scene.add(makeVoxel(30, 4, 30, 0xffffff, x, -5.9, z, { tex: 'stone', texRepeat: [6, 1], castShadow: false }));
    scene.add(makeVoxel(16, 0.08, 16, 0xffffff, x, 0.03, z, { tex: w.lantai, texRepeat: [5, 5], castShadow: false, edges: true }));
    // Pilar di keliling arena
    [[-13, -13], [13, -13], [-13, 13], [13, 13], [-14, 0], [14, 0], [0, -14], [0, 14]].forEach(([dx, dz], i) => {
      if (w.masuk.some(([mx, mz]) => dx * mx > 10 || dz * mz > 10)) return;
      const tinggi = 2 + (i % 3);
      scene.add(makeVoxel(1.4, tinggi, 1.4, 0xffffff, x + dx, tinggi / 2, z + dz, { tex: w.hiasan, edges: true }));
      addBoxCollider(x + dx, z + dz, 1.4, 1.4);
    });
  });

  // Altar Mini-Boss: panggung berundak dengan empat obor kristal
  const { x, z } = LF_Dunia_ALTAR;
  scene.add(makeVoxel(9, 0.12, 9, 0xffffff, x, 0.08, z, { tex: 'altar', texRepeat: [3, 3], castShadow: false, edges: true }));
  scene.add(makeVoxel(3.6, 0.08, 3.6, 0x9b72ff, x, 0.18, z, { tex: 'anomaly', emissive: 0x5a2ca0, emissiveIntensity: 0.8, castShadow: false }));
  [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([dx, dz]) => {
    scene.add(makeVoxel(1, 3.4, 1, 0xffffff, x + dx, 1.7, z + dz, { tex: 'mossy_stone', edges: true }));
    scene.add(makeVoxel(0.5, 0.5, 0.5, 0xc77dff, x + dx, 3.7, z + dz, { emissive: 0x7b2cbf, emissiveIntensity: 1.2, castShadow: false }));
    addBoxCollider(x + dx, z + dz, 1, 1);
  });
}

// --- Aura altar, jembatan, dan gerbang (tanpa lampu tambahan) ---
const LF_Dunia_aura = (() => {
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
  return aura;
})();

const LF_Dunia_penanda = {};
LF_Dunia_GERBANG.forEach(g => {
  const ax = g.sumbu === 'x';
  // jauh = posisi sepanjang jalan, samping = geseran dari tengah jalan
  const titik = (jauh, samping) => ax ? [jauh, g.z + samping] : [g.x + samping, jauh];
  const balok = (induk, panjang, tinggi, lebar, warna, jauh, samping, y, opsi) => {
    const [x, z] = titik(jauh, samping);
    induk.add(makeVoxel(ax ? panjang : lebar, tinggi, ax ? lebar : panjang, warna, x, y, z, opsi));
  };
  const posisi = ax ? g.x : g.z;
  const tengah = (g.dek[0] + g.dek[1]) / 2, panjang = g.dek[1] - g.dek[0];

  // Jembatan dan portal: hanya tampil saat terbuka
  const jalan = new THREE.Group();
  balok(jalan, panjang, 0.5, 6, 0xffffff, tengah, 0, -0.22, { tex: 'path', castShadow: false, edges: true });
  [-3, 3].forEach(s => balok(jalan, panjang, 0.5, 0.35, 0x8a6a4a, tengah, s, 0.25, { tex: 'crate', castShadow: false }));
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4),
    new THREE.MeshBasicMaterial({ color: 0x47e08e, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  portal.position.set(g.x, 2.1, g.z);
  portal.rotation.y = ax ? Math.PI / 2 : 0;
  jalan.add(portal);

  // Segel: palang kayu dan bilah merah
  const segel = new THREE.Group();
  [0.5, 1.3, 2.1].forEach(y => balok(segel, 0.5, 0.45, 8, 0x8a4b32, posisi, 0, y, { tex: 'crate', edges: true }));
  balok(segel, 0.2, 0.25, 8, 0xff3b4e, posisi, 0, 3, { emissive: 0xff3b4e, emissiveIntensity: 1, castShadow: false });

  const matTiang = new THREE.MeshBasicMaterial();
  [-4.2, 4.2].forEach(s => {
    const [x, z] = titik(posisi, s);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), matTiang);
    t.position.set(x, 2.3, z);
    scene.add(t);
  });

  scene.add(jalan, segel);
  LF_Dunia_penanda[g.id] = { jalan, segel, matTiang };
});

function LF_Dunia_segarkanGerbang() {
  LF_Dunia_GERBANG.forEach(g => {
    const buka = LF_Dunia_gerbangBuka(g);
    const p = LF_Dunia_penanda[g.id];
    p.jalan.visible = buka;
    p.segel.visible = !buka;
    p.matTiang.color.setHex(buka ? 0x47e08e : 0xff3b4e);
  });
}
LF_Dunia_segarkanGerbang();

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
  const g = LF_Dunia_GERBANG.find(x => Math.hypot(player.x - x.x, player.z - x.z) < 4);
  if (g) {
    const label = LF_Dunia_gerbangBuka(g) ? '[E] Gerbang terbuka: jalan terus' : '[E] Periksa segel gerbang';
    return { type: 'lf_dunia', label, aksi: () => LF_Dunia_cobaGerbang(g) };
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
    e.hpEl.remove();
  }
}

function LF_Dunia_masukWilayah(w) {
  const lama = LF_Dunia_wilayahKini;
  LF_Dunia_wilayahKini = w.id;
  // Musuh pulau (termasuk mini-boss dan panggilannya) tidak ikut pindah
  LF_Dunia_hapusMusuh(e => (e.wilayah && e.wilayah !== w.id) || (e.minion && lama === LF_Dunia_ALTAR.regionId));
  if (w.area && !enemies.some(e => e.wilayah === w.id)) {
    const [x, z] = w.pusat;
    w.musuh.forEach(([tipe, jumlah]) => {
      const sebelum = enemies.length;
      spawnGroup(tipe, jumlah, { minX: x - 11, maxX: x + 11, minZ: z - 11, maxZ: z + 11 });
      enemies.slice(sebelum).forEach(e => { e.wilayah = w.id; });
    });
  }
  LF_Dunia_kirim('lf:region_entered', { regionId: w.id });
}

// --- Dipanggil dari js/sistem/ui-input.js saat bangkit ---
function LF_Dunia_bangkit() {
  const w = LF_Dunia_cari(LF_Dunia_wilayahKini) || LF_Dunia_WILAYAH[0];
  LF_Dunia_hapusMusuh(e => e.wilayah || (e.minion && w.area));
  LF_Dunia_wilayahKini = null;
  player.x = w.spawn.x;
  player.z = w.spawn.z;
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
  LF_Dunia_aura.visible = LF_Dunia_siapSummon.has(LF_Dunia_ALTAR.id) && !LF_Dunia_kalah.has(LF_Dunia_ALTAR.boss.id);
  LF_Dunia_aura.rotation.y = performance.now() * 0.002;
  if (gameState !== 'playing') return;

  const kini = LF_Dunia_wilayahDari(player.x, player.z);
  if (kini.id !== LF_Dunia_wilayahKini) LF_Dunia_masukWilayah(kini);

  // Sinyal sekali tiap kali mendekati gerbang
  LF_Dunia_GERBANG.forEach(g => {
    const dekat = Math.hypot(player.x - g.x, player.z - g.z) < 4;
    if (dekat && !LF_Dunia_dekatGerbang.has(g.id)) { LF_Dunia_dekatGerbang.add(g.id); LF_Dunia_cobaGerbang(g); }
    else if (!dekat) LF_Dunia_dekatGerbang.delete(g.id);
  });

  const lawan = enemies.find(e => e.miniboss);
  const golem = enemies.some(e => e.type === 'boss' && !e.miniboss);
  document.getElementById('boss-name-text').textContent = !golem && lawan ? lawan.miniboss.nama : 'GOLEM ANOMALI';
  document.getElementById('boss-bar-wrap').classList.toggle('show', golem || !!lawan);
}
