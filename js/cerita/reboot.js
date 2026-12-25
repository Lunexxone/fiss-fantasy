'use strict';

// Alur 4 wilayah reboot. Dimuat setelah js/dunia/ dan js/sistem/ karena membungkus beberapa fungsinya.
// ID cerita -> ID dunia saat ini. Bila dunia sudah memakai ID cerita, ID cerita dipakai langsung.
const LF_Cerita_WILAYAH = {
  region_1_bara: 'region_1_hutan',
  region_2_sunyi: 'region_2_lembah_kabut',
  region_3_gema: 'region_3_reruntuhan',
  region_4_altar: 'region_4_jurang_abu'
};
const LF_Cerita_idDunia = (id) => (LF_Dunia_cari(id) ? id : LF_Cerita_WILAYAH[id]);
const LF_Cerita_idCerita = (id) => (LF_Cerita_WILAYAH[id] ? id
  : Object.keys(LF_Cerita_WILAYAH).find(k => LF_Cerita_WILAYAH[k] === id) || null);
const LF_Cerita_KUNCI = 'lf_cerita_reboot_v1';
const LF_Cerita_baru = () => ({ done: {}, masuk: {}, gema: null, akhir: null });
let LF_Cerita_state = LF_Cerita_baru();
let LF_Cerita_penanda = [];

const LF_Cerita_kirim = (nama, detail) => window.dispatchEvent(new CustomEvent(nama, { detail }));
const LF_Cerita_baris = (key) => LF_Cerita_NASKAH[key].map(([speaker, text]) => ({ speaker, text }));
const LF_Cerita_bicara = (key, selesai) => Dialogue.start(LF_Cerita_baris(key), selesai || null);

function LF_Cerita_simpan() {
  try { localStorage.setItem(LF_Cerita_KUNCI, JSON.stringify(LF_Cerita_state)); } catch (_) {}
  Story.updateHUD();
  saveGame(true);
}

function LF_Cerita_buka(ceritaId) {
  const regionId = LF_Cerita_idDunia(ceritaId);
  LF_Cerita_kirim('lf:region_unlocked', { regionId, ceritaId });
}

function LF_Cerita_tuntas(questId, ceritaId, berikut) {
  LF_Cerita_kirim('lf:quest_completed', { questId, regionId: LF_Cerita_idDunia(ceritaId) });
  if (berikut) LF_Cerita_buka(berikut);
  SFX.chime();
  LF_Cerita_simpan();
}

// spawnPointId = id altar dunia bila ada; event altar lama ikut dikirim agar altar menyala
function LF_Cerita_siapSummon(ceritaId, cadangan) {
  const regionId = LF_Cerita_idDunia(ceritaId);
  const altar = LF_Dunia_altarDi(regionId);
  const spawnPointId = altar ? altar.id : cadangan;
  LF_Cerita_kirim('lf:miniboss_summon_ready', { regionId, spawnPointId });
  if (altar) LF_Cerita_kirim('lf:altar_summon_ready', { regionId, altarId: spawnPointId });
}

function LF_Cerita_pilihan(speaker, text, daftar, selesai) {
  let dipilih = null;
  Dialogue.start([{
    speaker, text,
    choices: daftar.map(([nilai, key]) => ({
      label: LF_Cerita_NASKAH[key].label,
      action: () => { dipilih = nilai; },
      reply: [{ speaker, text: LF_Cerita_NASKAH[key].jawab }]
    }))
  }], () => { if (dipilih) selesai(dipilih); });
}

// Sekali baca: tandai, simpan, lalu jalankan lanjutan
function LF_Cerita_catat(kunci, naskah, petunjuk, lalu) {
  LF_Cerita_bicara(naskah, () => {
    if (LF_Cerita_state.done[kunci]) return;
    LF_Cerita_state.done[kunci] = true;
    if (petunjuk) Story.addClue(petunjuk);
    if (lalu) lalu();
    LF_Cerita_simpan();
  });
}

// --- Titik interaksi; off = geseran dari pusat wilayah dunia ---
const LF_Cerita_TITIK = [
  { id: 'jejak', wil: 'region_1_bara', off: [-18, 5], warna: 0xffa04d, label: 'Periksa jejak tepi',
    aksi: () => LF_Cerita_catat('jejak', 'quest_bara_jejak', 'Segel I: kau pernah datang ke Tepi Bara untuk menyegel sesuatu.',
      () => LF_Cerita_tuntas('quest_bara', 'region_1_bara', 'region_2_sunyi')) },
  { id: 'lentera1', wil: 'region_2_sunyi', off: [7, 9], warna: 0xffc14d, label: 'Nyalakan Lentera Ingatan I',
    aksi: () => LF_Cerita_catat('lentera1', 'lantern_1_cliff', 'Lentera I: di tebing, kau menyuruh orang mundur dari retakan.') },
  { id: 'lentera2', wil: 'region_2_sunyi', off: [-9, 6], warna: 0xffc14d, label: 'Nyalakan Lentera Ingatan II',
    aksi: () => LF_Cerita_catat('lentera2', 'lantern_2_water', 'Lentera II: seseorang memintamu jangan menyegel semuanya.') },
  { id: 'penjaga', wil: 'region_2_sunyi', off: [0, -8], warna: 0x8fc2b5, label: 'Bicara dengan Penjaga Lembah',
    aksi: () => {
      const d = LF_Cerita_state.done;
      if (!d.lentera1 || !d.lentera2) return LF_Cerita_bicara('guardian_wait');
      if (d.penjaga) return toast('Penjaga Lembah mengangguk pelan.');
      LF_Cerita_pilihan('PENJAGA LEMBAH', LF_Cerita_NASKAH.guardian_pre_fight,
        [['suara', 'guardian_a'], ['ingat', 'guardian_b']], () => {
          d.penjaga = true;
          Story.addClue('Segel II: Penjaga Lembah membuka jalan ke Reruntuhan Gema.');
          LF_Cerita_siapSummon('region_2_sunyi', 'guardian_lembah');
          LF_Cerita_tuntas('quest_sunyi', 'region_2_sunyi', 'region_3_gema');
        });
    } },
  { id: 'batu1', wil: 'region_3_gema', off: [-9, 8], warna: 0xffe08a, label: 'Baca prasasti arsip I',
    aksi: () => LF_Cerita_catat('batu1', 'archive_stone_1', 'Arsip I: Retakan lahir dari duka yang ditolak bersama.') },
  { id: 'batu2', wil: 'region_3_gema', off: [9, 8], warna: 0xffe08a, label: 'Baca prasasti arsip II',
    aksi: () => LF_Cerita_catat('batu2', 'archive_stone_2', 'Arsip II: ingatanmu sendiri adalah kunci segelnya.') },
  { id: 'gema', wil: 'region_3_gema', off: [0, 9], warna: 0x58e6ff, label: 'Dengarkan Gema Retak',
    aksi: () => {
      const d = LF_Cerita_state.done;
      if (!d.batu1 || !d.batu2) return LF_Cerita_bicara('archive_wait');
      if (d.gema) return toast('Gema itu sudah mendapat jawabannya.');
      LF_Cerita_pilihan('GEMA RETAK', LF_Cerita_NASKAH.echo_pre_fight,
        [['pulih', 'echo_a'], ['diam', 'echo_b']], (nilai) => {
          d.gema = true;
          LF_Cerita_state.gema = nilai;
          Story.addClue('Segel III: Gema Retak telah dijawab. Altar Sunyi terbuka.');
          LF_Cerita_siapSummon('region_3_gema', 'echo_gema');
          LF_Cerita_tuntas('quest_gema', 'region_3_gema', 'region_4_altar');
        });
    } },
  { id: 'inti', wil: 'region_4_altar', off: [0, -10], warna: 0xff4fa3, label: 'Hadapi Inti Retakan',
    aksi: () => {
      const s = LF_Cerita_state;
      if (!s.done.jejak || !s.done.penjaga || !s.done.gema) return LF_Cerita_bicara('altar_wait');
      if (s.akhir) return toast(s.akhir === 'harmoni' ? 'Harmoni Baru bergema di altar.' : 'Segel Keras tetap diam.');
      Dialogue.start(LF_Cerita_baris(s.gema === 'diam' ? 'ending_pre_b' : 'ending_pre_a'), () =>
        LF_Cerita_pilihan('INTI RETAKAN', LF_Cerita_NASKAH.ending_choice,
          [['harmoni', 'ending_choice_harmony'], ['segel', 'ending_choice_seal']], (nilai) => {
            s.akhir = nilai;
            const judul = nilai === 'harmoni' ? 'HARMONI BARU' : 'SEGEL KERAS';
            showChapterBanner('AKHIR', judul);
            Story.addClue(`Akhir dipilih: ${judul}.`);
            LF_Cerita_tuntas('quest_altar', 'region_4_altar');
          }));
    } }
];

const LF_Cerita_posisi = (t) => {
  const w = LF_Dunia_cari(LF_Cerita_idDunia(t.wil));
  return { x: w.pusat[0] + t.off[0], z: w.pusat[1] + t.off[1] };
};
const LF_Cerita_aktif = () => LF_Cerita_Intro.fase === 'free_roam';

function LF_Cerita_interaksi() {
  if (!LF_Cerita_aktif()) return null;
  const t = LF_Cerita_TITIK.find(k => {
    if (LF_Cerita_idDunia(k.wil) !== LF_Dunia_wilayahKini) return false;
    const p = LF_Cerita_posisi(k);
    return Math.hypot(player.x - p.x, player.z - p.z) < 2.4;
  });
  return t ? { type: 'lf_dunia', label: `[E] ${t.label}`, aksi: t.aksi } : null;
}

function LF_Cerita_hapusPenanda() {
  LF_Cerita_penanda.forEach(m => { scene.remove(m); m.geometry.dispose(); });
  LF_Cerita_penanda = [];
}

function LF_Cerita_pasangPenanda(duniaId) {
  LF_Cerita_hapusPenanda();
  LF_Cerita_TITIK.filter(t => LF_Cerita_idDunia(t.wil) === duniaId).forEach(t => {
    const p = LF_Cerita_posisi(t);
    const y = LF_Dunia_tinggiTanah(p.x, p.z, 6) || 0;
    const m = makeVoxel(0.45, 0.9, 0.45, t.warna, p.x, y + 1, p.z,
      { emissive: t.warna, emissiveIntensity: 0.9, edges: true, castShadow: false });
    scene.add(m);
    LF_Cerita_penanda.push(m);
  });
}

function LF_Cerita_hud() {
  const s = LF_Cerita_state, d = s.done;
  const n = (...k) => k.filter(x => d[x]).length;
  const [judul, isi] = s.akhir ? ['Lembah Tersusun', 'Jelajahi lembah dengan bebas.']
    : d.gema ? ['Altar Sunyi', 'Hadapi Inti Retakan di altar utara.']
    : d.penjaga ? ['Arsip Gema', `Baca prasasti (${n('batu1', 'batu2')}/2), lalu dengarkan Gema Retak.`]
    : d.jejak ? ['Lembah Sunyi', `Nyalakan Lentera Ingatan (${n('lentera1', 'lentera2')}/2), lalu temui Penjaga.`]
    : ['Bara yang Belum Padam', 'Periksa jejak di tepi barat [E].'];
  document.getElementById('chapter-tag').textContent = `SEGEL ${n('jejak', 'penjaga', 'gema')}/3`;
  document.getElementById('quest-title').textContent = judul;
  document.getElementById('quest-desc').textContent = isi;
}

// Teks layar transisi & nama wilayah, dipasang saat main dimulai
function LF_Cerita_pasangNama() {
  Object.keys(LF_Cerita_WILAYAH).forEach(cid => {
    const id = LF_Cerita_idDunia(cid);
    const t = LF_Cerita_NASKAH[`region_trans_${cid.split('_')[2]}`];
    LF_Dunia_cari(id).nama = t.judul;
    LF_Transisi_NASKAH[id] = { judul: t.judul, lore: t.lore, first_enter: t.first, kembali: t.kembali };
  });
}

function LF_Cerita_mulaiReboot(lanjut) {
  LF_Cerita_state = LF_Cerita_baru();
  try {
    if (lanjut) Object.assign(LF_Cerita_state, JSON.parse(localStorage.getItem(LF_Cerita_KUNCI) || '{}'));
    else {
      localStorage.removeItem(LF_Cerita_KUNCI);
      localStorage.removeItem(LF_Dunia_KUNCI_KALAH);
      LF_Dunia_kalah.clear();
      Story.clues = ['Terbangun di Tepi Bara. Ingatanmu pecah.'];
    }
  } catch (_) {}
  Story.questId = 'lf_reboot';
  Story.chapter = 1;
  setChapterLighting(1);
  LF_Cerita_pasangNama();
  const d = LF_Cerita_state.done;
  if (d.jejak) LF_Cerita_buka('region_2_sunyi');
  if (d.penjaga) { LF_Cerita_buka('region_3_gema'); LF_Cerita_siapSummon('region_2_sunyi', 'guardian_lembah'); }
  if (d.gema) { LF_Cerita_buka('region_4_altar'); LF_Cerita_siapSummon('region_3_gema', 'echo_gema'); }
  Story.updateHUD();
}

// Ambil alih dari jembatan sementara dunia (lihat README: berlaku sampai js/cerita/ mengirim event sendiri)
LF_Dunia_jembatanMisi = () => {};
const LF_Cerita_interaksiDunia = LF_Dunia_interaksi;
LF_Dunia_interaksi = () => LF_Cerita_interaksi() || LF_Cerita_interaksiDunia();

window.addEventListener('lf:region_transition_start', LF_Cerita_hapusPenanda);
window.addEventListener('lf:region_entered', (e) => {
  const duniaId = LF_Cerita_idDunia((e.detail || {}).regionId) || (e.detail || {}).regionId;
  const cid = LF_Cerita_idCerita(duniaId);
  LF_Cerita_pasangPenanda(duniaId);
  const key = cid && `inscription_${cid.split('_')[2]}`;
  if (!LF_Cerita_aktif() || !LF_Cerita_NASKAH[key] || LF_Cerita_state.masuk[cid] || Dialogue.active) return;
  LF_Cerita_bicara(key, () => { LF_Cerita_state.masuk[cid] = true; LF_Cerita_simpan(); });
});
window.addEventListener('lf:miniboss_defeated', (e) => {
  Story.addClue(`Bayangan penjaga di ${(LF_Dunia_cari(e.detail.regionId) || {}).nama || 'lembah'} telah ditenangkan.`);
  LF_Cerita_simpan();
});
window.addEventListener('lf:gate_interact_attempt', (e) => {
  if (!e.detail.unlocked) toast(LF_Cerita_NASKAH.gate_locked_default);
});
