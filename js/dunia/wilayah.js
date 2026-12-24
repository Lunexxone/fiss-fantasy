'use strict';

// === Wilayah, gerbang terkunci, dan titik summon mini-boss ===
// Terima: lf:region_unlocked {regionId}, lf:miniboss_summon_ready {regionId, spawnPointId}
// Kirim:  lf:region_entered {regionId}, lf:miniboss_defeated {regionId, bossId}
// Area di luar ketiga kotak = hub (kamp), selalu terbuka.

const LF_Dunia_WILAYAH = [
  { id: 'region_1_hutan', nama: 'Hutan Timur', terbukaAwal: true,
    area: { minX: 10, maxX: 99, minZ: -99, maxZ: 99 },
    gerbang: [[10, -30, 10, 30]], portal: { x: 10, z: 4 },
    summon: { id: 'summon_hutan', x: 22, z: -4 },
    boss: { id: 'miniboss_hutan', nama: 'PENJAGA HUTAN', hp: 220, dmg: 14, skala: 0.6 } },
  { id: 'region_2_reruntuhan', nama: 'Reruntuhan Barat',
    area: { minX: -99, maxX: -12, minZ: -99, maxZ: 99 },
    gerbang: [[-12, -30, -12, 30]], portal: { x: -12, z: 4 },
    summon: { id: 'summon_reruntuhan', x: -20, z: -2 },
    boss: { id: 'miniboss_reruntuhan', nama: 'PENJAGA RERUNTUHAN', hp: 320, dmg: 18, skala: 0.75 } },
  { id: 'region_3_altar', nama: 'Altar Utara',
    area: { minX: -10, maxX: 10, minZ: -99, maxZ: -6.5 },
    gerbang: [[-10, -6.5, 10, -6.5], [-10, -30, -10, -6.5], [10, -30, 10, -6.5]], portal: { x: 0, z: -6.5 },
    summon: { id: 'summon_altar', x: 0, z: -13.5 },
    // Golem dimunculkan oleh js/cerita/, di sini hanya penanda dan event kalahnya
    boss: { id: 'golem_anomali', dariCerita: true } }
];

const LF_Dunia_KUNCI_KALAH = 'lf_dunia_miniboss_v1';
const LF_Dunia_terbuka = new Set(LF_Dunia_WILAYAH.filter(w => w.terbukaAwal).map(w => w.id));
const LF_Dunia_siapSummon = new Set();
const LF_Dunia_kalah = new Set();
try { JSON.parse(localStorage.getItem(LF_Dunia_KUNCI_KALAH) || '[]').forEach(id => LF_Dunia_kalah.add(id)); } catch (_) {}
let LF_Dunia_wilayahKini = null;
let LF_Dunia_jedaPesan = 0;

const LF_Dunia_cari = (id) => LF_Dunia_WILAYAH.find(w => w.id === id);
const LF_Dunia_wilayahDari = (x, z) => LF_Dunia_WILAYAH.find(w =>
  x > w.area.minX && x < w.area.maxX && z > w.area.minZ && z < w.area.maxZ) || null;
const LF_Dunia_terkunci = (x, z) => {
  const w = LF_Dunia_wilayahDari(x, z);
  return !!w && !LF_Dunia_terbuka.has(w.id);
};

// --- Penanda visual (tanpa lampu tambahan agar tetap ringan) ---
const LF_Dunia_penanda = {};
LF_Dunia_WILAYAH.forEach(w => {
  const matTiang = new THREE.MeshBasicMaterial();
  const matDinding = new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
  const dinding = new THREE.Group();

  w.gerbang.forEach(([x1, z1, x2, z2]) => {
    const panjang = Math.hypot(x2 - x1, z2 - z1);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(panjang, 1.8), matDinding);
    d.position.set((x1 + x2) / 2, 0.9, (z1 + z2) / 2);
    if (x1 === x2) d.rotation.y = Math.PI / 2;
    dinding.add(d);
  });

  // Dua tiang portal di jalan masuk
  const tegak = w.gerbang[0][0] === w.gerbang[0][2];
  [-1.6, 1.6].forEach(g => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), matTiang);
    t.position.set(w.portal.x + (tegak ? 0 : g), 2.3, w.portal.z + (tegak ? g : 0));
    scene.add(t);
  });

  const aura = new THREE.Group();
  const matAura = new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const cincin = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.5, 4), matAura);
  cincin.rotation.x = -Math.PI / 2;
  cincin.position.y = 0.32;
  const sinar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), matAura);
  sinar.position.y = 3.5;
  aura.add(cincin, sinar);
  aura.position.set(w.summon.x, 0, w.summon.z);
  aura.visible = false;

  scene.add(dinding, aura);
  LF_Dunia_penanda[w.id] = { matTiang, dinding, aura };
});

function LF_Dunia_segarkanGerbang() {
  LF_Dunia_WILAYAH.forEach(w => {
    const buka = LF_Dunia_terbuka.has(w.id);
    LF_Dunia_penanda[w.id].dinding.visible = !buka;
    LF_Dunia_penanda[w.id].matTiang.color.setHex(buka ? 0x47e08e : 0xff3b4e);
  });
}
LF_Dunia_segarkanGerbang();

// --- Event masuk ---
window.addEventListener('lf:region_unlocked', (e) => {
  const w = LF_Dunia_cari(e.detail && e.detail.regionId);
  if (!w || LF_Dunia_terbuka.has(w.id)) return;
  LF_Dunia_terbuka.add(w.id);
  LF_Dunia_segarkanGerbang();
  if (gameState === 'playing') toast(`Gerbang ${w.nama} terbuka!`);
});

window.addEventListener('lf:miniboss_summon_ready', (e) => {
  const d = e.detail || {};
  const w = LF_Dunia_cari(d.regionId);
  if (w && d.spawnPointId === w.summon.id) LF_Dunia_siapSummon.add(w.id);
});

// --- Dipanggil dari js/main.js ---
// Tahan pemain di batas wilayah terkunci; tetap bisa menyusur sepanjang batas
function LF_Dunia_batasiGerak(px, pz) {
  const masuk = (x, z) => LF_Dunia_terkunci(x, z) && LF_Dunia_wilayahDari(x, z) !== LF_Dunia_wilayahDari(px, pz);
  if (!masuk(player.x, player.z)) return;
  if (!masuk(player.x, pz)) player.z = pz;
  else if (!masuk(px, player.z)) player.x = px;
  else { player.x = px; player.z = pz; }
  player.vx = player.vz = 0;
}

function LF_Dunia_kalahkan(e) {
  const w = e.miniboss ? LF_Dunia_cari(e.miniboss.regionId) : LF_Dunia_cari('region_3_altar');
  LF_Dunia_kalah.add(w.id);
  try { localStorage.setItem(LF_Dunia_KUNCI_KALAH, JSON.stringify([...LF_Dunia_kalah])); } catch (_) {}
  window.dispatchEvent(new CustomEvent('lf:miniboss_defeated', { detail: { regionId: w.id, bossId: w.boss.id } }));
}

function LF_Dunia_updateWilayah(dt) {
  const t = performance.now() * 0.002;
  LF_Dunia_WILAYAH.forEach(w => {
    const aura = LF_Dunia_penanda[w.id].aura;
    aura.visible = LF_Dunia_siapSummon.has(w.id) && !LF_Dunia_kalah.has(w.id);
    aura.rotation.y = t;
  });
  if (gameState !== 'playing') return;

  const kini = LF_Dunia_wilayahDari(player.x, player.z);
  const idKini = kini ? kini.id : null;
  if (idKini !== LF_Dunia_wilayahKini) {
    LF_Dunia_wilayahKini = idKini;
    if (idKini) window.dispatchEvent(new CustomEvent('lf:region_entered', { detail: { regionId: idKini } }));
  }

  // Penanda terkunci saat mendekati gerbang
  LF_Dunia_jedaPesan -= dt;
  if (LF_Dunia_jedaPesan <= 0) {
    const dekat = LF_Dunia_WILAYAH.find(w => !LF_Dunia_terbuka.has(w.id) && w.gerbang.some(([x1, z1, x2, z2]) =>
      Math.hypot(player.x - Math.max(x1, Math.min(x2, player.x)), player.z - Math.max(z1, Math.min(z2, player.z))) < 1.2));
    if (dekat) {
      toast(`🔒 ${dekat.nama} terkunci. Selesaikan misi wilayah sebelumnya.`);
      LF_Dunia_jedaPesan = 4;
    }
  }

  // Munculkan mini-boss hanya di titik summon wilayah yang terbuka
  LF_Dunia_WILAYAH.forEach(w => {
    if (w.boss.dariCerita || !LF_Dunia_siapSummon.has(w.id) || !LF_Dunia_terbuka.has(w.id) || LF_Dunia_kalah.has(w.id)) return;
    if (enemies.some(e => e.miniboss && e.miniboss.regionId === w.id)) return;
    const e = spawnEnemy('boss', w.summon.x, w.summon.z);
    e.miniboss = { regionId: w.id, bossId: w.boss.id, nama: w.boss.nama };
    e.hp = e.maxHp = w.boss.hp;
    e.dmg = w.boss.dmg;
    e.radius *= w.boss.skala;
    e.mesh.scale.setScalar(w.boss.skala);
    toast(`${w.boss.nama} muncul di ${w.nama}!`);
  });

  // Mini-boss pulang kalau ditinggal jauh; bar HP hanya saat bertarung
  let lawan = null;
  enemies.forEach(e => {
    if (!e.miniboss) return;
    const rumah = LF_Dunia_cari(e.miniboss.regionId).summon;
    if (e.aggro && idKini !== e.miniboss.regionId && Math.hypot(player.x - rumah.x, player.z - rumah.z) > 18) {
      e.aggro = false;
      e.state = 'chase';
      e.hp = e.maxHp;
      e.x = rumah.x; e.z = rumah.z;
      e.mesh.position.set(rumah.x, 0, rumah.z);
    }
    if (e.aggro) lawan = e;
  });
  const golem = enemies.some(e => e.type === 'boss' && !e.miniboss);
  document.getElementById('boss-name-text').textContent = !golem && lawan ? lawan.miniboss.nama : 'GOLEM ANOMALI';
  document.getElementById('boss-bar-wrap').classList.toggle('show', golem || !!lawan);
}
