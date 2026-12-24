'use strict';

// === Wilayah baru di luar lembah, jalannya terbuka tiap misi utama selesai ===
// Terima: lf:region_unlocked {regionId}, lf:miniboss_summon_ready {regionId, spawnPointId}
// Kirim:  lf:region_entered {regionId}, lf:miniboss_defeated {regionId, bossId}
// Menambah wilayah: tambah satu entri di bawah ini dan syaratnya di wilayah-jembatan.js.

const LF_Dunia_WILAYAH = [
  { id: 'region_1_hutan', nama: 'Lembah Balok', terbukaAwal: true,
    summon: { id: 'summon_hutan', x: 22, z: -4 },
    boss: { id: 'miniboss_hutan', nama: 'PENJAGA HUTAN', hp: 220, dmg: 14, skala: 0.6 } },
  { id: 'region_2_reruntuhan', nama: 'Reruntuhan Jauh',
    arah: [-1, 0], geser: 4, lantai: 'ruin', hiasan: 'ruin',
    summon: { id: 'summon_reruntuhan', x: -66, z: 4 },
    boss: { id: 'miniboss_reruntuhan', nama: 'PENJAGA RERUNTUHAN', hp: 320, dmg: 18, skala: 0.75 } },
  { id: 'region_3_altar', nama: 'Altar Timur',
    arah: [1, 0], geser: 4, lantai: 'mossy_stone', hiasan: 'stone',
    summon: { id: 'summon_altar', x: 66, z: 4 },
    boss: { id: 'miniboss_altar', nama: 'PENJAGA ALTAR', hp: 420, dmg: 20, skala: 0.85 } },
  { id: 'region_4_selatan', nama: 'Pulau Selatan',
    arah: [0, 1], geser: 0, lantai: 'sand', hiasan: 'mossy_stone',
    summon: { id: 'summon_selatan', x: 0, z: 66 },
    boss: { id: 'miniboss_selatan', nama: 'PENJAGA SELATAN', hp: 520, dmg: 22, skala: 0.95 } }
];

// Kotak area: jalur [29..48] dari pusat lembah, pulau [44..80]
LF_Dunia_WILAYAH.filter(w => w.arah).forEach(w => {
  const [ax, az] = w.arah;
  const kotak = (dari, sampai, lebar) => ax
    ? { minX: Math.min(ax * dari, ax * sampai), maxX: Math.max(ax * dari, ax * sampai), minZ: w.geser - lebar, maxZ: w.geser + lebar }
    : { minX: w.geser - lebar, maxX: w.geser + lebar, minZ: Math.min(az * dari, az * sampai), maxZ: Math.max(az * dari, az * sampai) };
  w.jalur = kotak(29, 48, 3);
  w.area = kotak(44, 80, 18);
});

const LF_Dunia_KUNCI_KALAH = 'lf_dunia_miniboss_v1';
const LF_Dunia_terbuka = new Set(LF_Dunia_WILAYAH.filter(w => w.terbukaAwal).map(w => w.id));
const LF_Dunia_siapSummon = new Set();
const LF_Dunia_kalah = new Set();
try { JSON.parse(localStorage.getItem(LF_Dunia_KUNCI_KALAH) || '[]').forEach(id => LF_Dunia_kalah.add(id)); } catch (_) {}
let LF_Dunia_wilayahKini = null;
let LF_Dunia_jedaPesan = 0;

const LF_Dunia_cari = (id) => LF_Dunia_WILAYAH.find(w => w.id === id);
const LF_Dunia_didalam = (k, x, z, r = 0) => x >= k.minX + r && x <= k.maxX - r && z >= k.minZ + r && z <= k.maxZ - r;
// Lembah awal = semua yang bukan pulau baru
const LF_Dunia_wilayahDari = (x, z) =>
  LF_Dunia_WILAYAH.find(w => w.area && LF_Dunia_didalam(w.area, x, z)) || LF_Dunia_WILAYAH[0];

// Batas jalan: lembah + jalur dan pulau yang sudah terbuka (dipakai resolveCollisions)
function LF_Dunia_jagaBatas(ent, radius) {
  const tepi = WORLD_HALF - 1;
  const kotak = [{ minX: -tepi, maxX: tepi, minZ: -tepi, maxZ: tepi }];
  LF_Dunia_WILAYAH.forEach(w => { if (w.area && LF_Dunia_terbuka.has(w.id)) kotak.push(w.jalur, w.area); });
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

// --- Pulau baru (dibangun sebelum optimasi supaya baloknya ikut digabung) ---
function LF_Dunia_bangunPulau() {
  LF_Dunia_WILAYAH.filter(w => w.area).forEach(w => {
    const { minX, maxX, minZ, maxZ } = w.area;
    const x = (minX + maxX) / 2, z = (minZ + maxZ) / 2;
    scene.add(makeVoxel(36, 0.9, 36, 0xffffff, x, -0.45, z, { tex: 'grass', texRepeat: [9, 9], castShadow: false }));
    scene.add(makeVoxel(36.4, 3, 36.4, 0xffffff, x, -2.4, z, { tex: 'dirt', texRepeat: [9, 1], castShadow: false }));
    scene.add(makeVoxel(30, 4, 30, 0xffffff, x, -5.9, z, { tex: 'stone', texRepeat: [6, 1], castShadow: false }));
    scene.add(makeVoxel(16, 0.08, 16, 0xffffff, w.summon.x, 0.03, w.summon.z, { tex: w.lantai, texRepeat: [5, 5], castShadow: false, edges: true }));
    // Pilar di keliling arena
    [[-13, -13], [13, -13], [-13, 13], [13, 13], [-14, 0], [14, 0], [0, -14], [0, 14]].forEach(([dx, dz], i) => {
      if (dx * w.arah[0] < -10 || dz * w.arah[1] < -10) return; // sisi pintu masuk dikosongkan
      const tinggi = 2 + (i % 3);
      scene.add(makeVoxel(1.4, tinggi, 1.4, 0xffffff, x + dx, tinggi / 2, z + dz, { tex: w.hiasan, edges: true }));
      addBoxCollider(x + dx, z + dz, 1.4, 1.4);
    });
  });
}

// --- Jalan, gerbang, dan aura summon (tanpa lampu tambahan) ---
const LF_Dunia_penanda = {};
LF_Dunia_WILAYAH.forEach(w => {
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
  scene.add(aura);
  LF_Dunia_penanda[w.id] = { aura };
  if (!w.arah) return;

  const [ax, az] = w.arah;
  // Titik pada jalur: jarak dari pusat lembah, geseran ke samping
  const titik = (jauh, samping) => ax ? [ax * jauh, w.geser + samping] : [w.geser + samping, az * jauh];
  const balok = (induk, panjang, tinggi, lebar, warna, jauh, samping, y, opsi) => {
    const [x, z] = titik(jauh, samping);
    induk.add(makeVoxel(ax ? panjang : lebar, tinggi, ax ? lebar : panjang, warna, x, y, z, opsi));
  };

  // Jembatan batu: baru muncul saat wilayah terbuka
  const jalan = new THREE.Group();
  balok(jalan, 10, 0.5, 6, 0xffffff, 40, 0, -0.22, { tex: 'path', castShadow: false, edges: true });
  [-3, 3].forEach(s => balok(jalan, 10, 0.5, 0.35, 0x8a6a4a, 39, s, 0.25, { tex: 'crate', castShadow: false }));

  // Gerbang kayu menutup celah hutan selama terkunci
  const pintu = new THREE.Group();
  [0.5, 1.3, 2.1].forEach(y => balok(pintu, 0.5, 0.45, 8, 0x8a4b32, 34, 0, y, { tex: 'crate', edges: true }));

  const matTiang = new THREE.MeshBasicMaterial();
  [-4.2, 4.2].forEach(s => {
    const [x, z] = titik(34, s);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.6, 0.7), matTiang);
    t.position.set(x, 2.3, z);
    scene.add(t);
  });

  scene.add(jalan, pintu);
  Object.assign(LF_Dunia_penanda[w.id], { jalan, pintu, matTiang });
});

function LF_Dunia_segarkanGerbang() {
  LF_Dunia_WILAYAH.filter(w => w.arah).forEach(w => {
    const buka = LF_Dunia_terbuka.has(w.id);
    const p = LF_Dunia_penanda[w.id];
    p.jalan.visible = buka;
    p.pintu.visible = !buka;
    p.matTiang.color.setHex(buka ? 0x47e08e : 0xff3b4e);
  });
}
LF_Dunia_segarkanGerbang();

// Minimap: skala melebar setelah ada wilayah baru yang terbuka
const LF_Dunia_jangkauanPeta = () => (LF_Dunia_terbuka.size > 1 ? 82 : WORLD_HALF);

function LF_Dunia_gambarPeta(ctx, toX, toY) {
  LF_Dunia_WILAYAH.forEach(w => {
    if (!w.area || !LF_Dunia_terbuka.has(w.id)) return;
    ctx.fillStyle = '#3f6b3a';
    [w.jalur, w.area].forEach(k => ctx.fillRect(toX(k.minX), toY(k.minZ), toX(k.maxX) - toX(k.minX), toY(k.maxZ) - toY(k.minZ)));
  });
}

// --- Event masuk ---
window.addEventListener('lf:region_unlocked', (e) => {
  const w = LF_Dunia_cari(e.detail && e.detail.regionId);
  if (!w || LF_Dunia_terbuka.has(w.id)) return;
  LF_Dunia_terbuka.add(w.id);
  LF_Dunia_segarkanGerbang();
  if (gameState === 'playing') toast(`Jalan ke ${w.nama} terbuka!`);
});

window.addEventListener('lf:miniboss_summon_ready', (e) => {
  const d = e.detail || {};
  const w = LF_Dunia_cari(d.regionId);
  if (w && d.spawnPointId === w.summon.id) LF_Dunia_siapSummon.add(w.id);
});

// --- Dipanggil dari js/main.js ---
function LF_Dunia_kalahkan(e) {
  // Golem (cerita) berada di lembah
  const regionId = e.miniboss ? e.miniboss.regionId : 'region_1_hutan';
  const bossId = e.miniboss ? e.miniboss.bossId : 'golem_anomali';
  LF_Dunia_kalah.add(bossId);
  try { localStorage.setItem(LF_Dunia_KUNCI_KALAH, JSON.stringify([...LF_Dunia_kalah])); } catch (_) {}
  window.dispatchEvent(new CustomEvent('lf:miniboss_defeated', { detail: { regionId, bossId } }));
}

function LF_Dunia_updateWilayah(dt) {
  const t = performance.now() * 0.002;
  LF_Dunia_WILAYAH.forEach(w => {
    const aura = LF_Dunia_penanda[w.id].aura;
    aura.visible = LF_Dunia_siapSummon.has(w.id) && !LF_Dunia_kalah.has(w.boss.id);
    aura.rotation.y = t;
  });
  if (gameState !== 'playing') return;

  const kini = LF_Dunia_wilayahDari(player.x, player.z);
  const idKini = kini.id;
  if (idKini !== LF_Dunia_wilayahKini) {
    LF_Dunia_wilayahKini = idKini;
    window.dispatchEvent(new CustomEvent('lf:region_entered', { detail: { regionId: idKini } }));
  }

  // Penanda terkunci saat mendekati gerbang
  LF_Dunia_jedaPesan -= dt;
  if (LF_Dunia_jedaPesan <= 0) {
      const dekat = LF_Dunia_WILAYAH.find(w => w.arah && !LF_Dunia_terbuka.has(w.id) &&
      Math.hypot(player.x - (w.arah[0] ? w.arah[0] * 33 : w.geser), player.z - (w.arah[0] ? w.geser : w.arah[1] * 33)) < 3.5);
    if (dekat) {
      toast(`🔒 ${dekat.nama} belum terbuka. Selesaikan misi utama berikutnya.`);
      LF_Dunia_jedaPesan = 4;
    }
  }

  // Munculkan mini-boss hanya di titik summon wilayah yang terbuka
  LF_Dunia_WILAYAH.forEach(w => {
    if (!LF_Dunia_siapSummon.has(w.id) || !LF_Dunia_terbuka.has(w.id) || LF_Dunia_kalah.has(w.boss.id)) return;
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
