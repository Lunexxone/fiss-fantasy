'use strict';

// === Loader wilayah: hanya satu wilayah ada di scene pada satu waktu ===
// Kirim: lf:region_transition_start {fromRegionId, toRegionId, label}, lf:region_loaded {regionId},
//        lf:region_entered {regionId}, lf:region_transition_end {regionId}

const LF_Dunia_LORE = Object.fromEntries(
  Object.entries(LF_Dunia_LORE_7).map(([id, data]) => [id, data.lore])
);
let LF_Dunia_dimuat = null;   // id wilayah yang objeknya sedang ada di scene
let LF_Dunia_objek = [];      // objek scene milik wilayah itu
const LF_Dunia_simpanan = {}; // progres per wilayah selama sesi ini
const LF_Dunia_daftarIsi = () => [colliders, breakables, campfires, clouds, crystals, swayingTrees, braziers, fireflies, worldAnimProps];
const LF_Dunia_ingatan = (id) => LF_Dunia_simpanan[id] ||
  (LF_Dunia_simpanan[id] = { musuh: [], drop: [], aktor: [], peti: new Set() });

npcs.forEach(n => { n.mesh.userData.lfWilayah = 'region_1_bara'; });

// js/cerita/rune.js masih menandai rune dengan id lama
const LF_Dunia_idAktor = (o) => (o.userData.lfWilayah === 'region_1_hutan' ? 'region_1_bara' : o.userData.lfWilayah);

// Buang geometri dan material khusus. Material/tekstur cache tetap dipakai bersama.
function LF_Dunia_buang(objek) {
  const cache = new Set(matCache.values()).add(edgeLineMat);
  objek.forEach(o => {
    scene.remove(o);
    o.traverse(c => {
      if (c.geometry) c.geometry.dispose();
      if (c.material && !cache.has(c.material)) c.material.dispose();
    });
  });
}

function LF_Dunia_kosongkanEfek() {
  [projectiles, particles, telegraphs].forEach(daftar => {
    daftar.forEach(p => scene.remove(p.mesh));
    daftar.length = 0;
  });
  fxTexts.forEach(f => f.el.remove());
  fxTexts.length = 0;
}

function LF_Dunia_bongkar() {
  const id = LF_Dunia_dimuat;
  if (!id) return;
  const ingat = LF_Dunia_ingatan(id);
  breakables.forEach(b => { if (!b.alive) ingat.peti.add(`${b.x},${b.z}`); });
  ingat.drop = drops.splice(0);
  ingat.drop.forEach(d => scene.remove(d.mesh));
  // NPC dan rune: dilepas, bukan dibuang (statusnya dipakai cerita)
  ingat.aktor = scene.children.filter(o => LF_Dunia_idAktor(o) === id);
  ingat.aktor.forEach(o => scene.remove(o));

  const w = LF_Dunia_cari(id);
  if (w.area) {
    LF_Dunia_hapusMusuh(() => true);
  } else {
    // Musuh cerita di lembah disimpan agar quest tidak macet; panggilan bos tidak ikut
    LF_Dunia_hapusMusuh(e => e.minion);
    ingat.musuh = enemies.splice(0);
    ingat.musuh.forEach(e => { scene.remove(e.mesh); e.hpEl.style.display = 'none'; });
  }
  LF_Dunia_kosongkanEfek();
  LF_Dunia_buang(LF_Dunia_objek);
  LF_Dunia_objek = [];
  LF_Dunia_penanda = {};
  LF_Dunia_aura = null;
  LF_Dunia_daftarIsi().forEach(a => { a.length = 0; });
  LF_Dunia_dimuat = null;
}

// Bangun terrain, prop, cahaya, dan gerbang satu wilayah. Melempar error bila gagal.
function LF_Dunia_muat(id) {
  const w = LF_Dunia_cari(id);
  if (!w) throw new Error(`Wilayah tidak dikenal: ${id}`);
  LF_Dunia_bongkar();
  const sebelum = new Set(scene.children);
  const baru = () => scene.children.filter(o => !sebelum.has(o) && o !== LF_lampuApi);
  try {
    if (window.LF_Dunia_ujiGagal === id) throw new Error('Simulasi gagal muat');
    if (w.area) LF_Dunia_bangunPulau(w);
    else { buildWorld(); LF_Dunia_hiasHutanBara(); }
    LF_Dunia_bangunLandmark(w);
    LF_Dunia_catatPijakan(baru()); // sebelum balok digabung, agar tiap balok masih utuh
    LF_Optimasi_dunia(baru());
    if (LF_Dunia_altarDi(id)) LF_Dunia_bangunAura(id);
    const sebelumGerbang = new Set(scene.children);
    LF_Dunia_bangunGerbang(id);
    LF_Dunia_tambahPijakan(scene.children.filter(o => !sebelumGerbang.has(o)));
  } catch (err) {
    LF_Dunia_buang(baru());
    LF_Dunia_penanda = {};
    LF_Dunia_aura = null;
    LF_Dunia_daftarIsi().forEach(a => { a.length = 0; });
    throw err;
  }
  LF_Dunia_objek = baru();
  LF_Dunia_dimuat = id;

  const ingat = LF_Dunia_ingatan(id);
  breakables.forEach(b => {
    if (ingat.peti.has(`${b.x},${b.z}`)) { b.alive = false; scene.remove(b.mesh); }
  });
  ingat.drop.forEach(d => { scene.add(d.mesh); drops.push(d); });
  ingat.aktor.forEach(o => scene.add(o));
  ingat.musuh.forEach(e => { scene.add(e.mesh); enemies.push(e); });
  ingat.drop = []; ingat.aktor = []; ingat.musuh = [];
  LF_Dunia_kirim('lf:region_loaded', { regionId: id });
}

// Pemain dan kamera diletakkan setelah wilayah siap
function LF_Dunia_tempatkan(x, z, arah) {
  Object.assign(player, { x, z, vx: 0, vz: 0, moveX: 0, moveZ: 0, dodgeTimer: 0, attackTimer: 0, animBlend: 0 });
  player.invuln = Math.max(player.invuln, 1.2);
  if (arah !== undefined) { player.rotY = player.targetRotY = camYaw = arah; }
  player.y = LF_Dunia_tinggiTanah(x, z, 1.5);
  if (player.y === null) player.y = LF_Dunia_tinggiTanah(x, z, 6) || 0;
  player.mesh.position.set(x, player.y, z);
  player.mesh.visible = true;
  camTarget.set(x, 0, z);
}

async function LF_Dunia_pindah(toId, { gerbang, posisi } = {}) {
  if (LF_Transisi_aktif()) return;
  const tujuan = LF_Dunia_cari(toId);
  if (!tujuan) return;
  const asalId = LF_Dunia_dimuat;
  const asalPos = { x: player.x, z: player.z };
  const layar = LF_Transisi_mulai(tujuan.nama, LF_Dunia_LORE[toId] || ''); // mengunci seketika
  keys.clear();
  joyReset();
  document.getElementById('interact-prompt').classList.remove('show');
  document.getElementById('boss-bar-wrap').classList.remove('show');
  LF_Dunia_kirim('lf:region_transition_start', { fromRegionId: asalId, toRegionId: toId, label: tujuan.nama });
  await layar;

  let id = toId;
  for (;;) {
    try {
      LF_Dunia_muat(id);
      const u = id === toId && gerbang && gerbang.ujung[id];
      const t = u ? LF_Dunia_titikTiba(u)
        : id === toId && posisi ? posisi
        : id === asalId ? (gerbang ? LF_Dunia_titikTiba(gerbang.ujung[id]) : asalPos)
        : LF_Dunia_cari(id).spawn;
      LF_Dunia_wilayahKini = id;
      LF_Dunia_tempatkan(t.x, t.z, u ? Math.atan2(-u.luar[0], -u.luar[1]) : undefined);
      const w = LF_Dunia_cari(id);
      LF_Dunia_spawnMusuh(w);
      LF_Dunia_dekatGerbang.clear();
      updateLighting(1); // suasana baru langsung terpasang, tanpa memudar dari yang lama
      break;
    } catch (err) {
      console.error('[LF_Dunia] gagal memuat', id, err);
      const bisaKembali = !!asalId && id !== asalId;
      const pilihan = await LF_Transisi_gagal(`${LF_Dunia_cari(id).nama} gagal dimuat.`, bisaKembali);
      if (pilihan === 'kembali') id = asalId;
    }
  }

  await LF_Transisi_selesai();
  LF_Dunia_kirim('lf:region_entered', { regionId: id });
  LF_Dunia_kirim('lf:region_transition_end', { regionId: id });
}
