'use strict';

// === Naskah layar transisi & catatan jurnal untuk 7 wilayah. ===
// Mengambil baris lore & sapaan langsung dari LF_Dunia_LORE_7 (js/dunia/wilayah-data.js).
const LF_Transisi_NASKAH = Object.fromEntries(
  Object.entries(LF_Dunia_LORE_7).map(([id, d]) => [id, {
    judul: d.judul,
    lore: d.lore,
    first_enter: d.sapaan,
    kembali: d.kembali,
    respawn: d.respawn,
    gate_locked: d.gate_locked,
    rune_incomplete: d.rune_incomplete,
    summon_ready: d.summon_ready
  }])
);
const LF_Transisi_LOAD_ERROR = 'Jalan tertutup kabut. Bara masih menyala, mari coba sekali lagi.';
const LF_Transisi_KUNCI = 'lf_transisi_dikunjungi';
const LF_Transisi_dikunjungi = new Set();
try {
  if (!localStorage.getItem(SAVE_KEY)) localStorage.removeItem(LF_Transisi_KUNCI); // permainan baru
  JSON.parse(localStorage.getItem(LF_Transisi_KUNCI) || '[]').forEach(id => LF_Transisi_dikunjungi.add(id));
} catch (_) {}

function LF_Transisi_tandai(id) {
  LF_Transisi_dikunjungi.add(id);
  try { localStorage.setItem(LF_Transisi_KUNCI, JSON.stringify([...LF_Transisi_dikunjungi])); } catch (_) {}
}

function LF_Transisi_kondisi(id) {
  const a = typeof LF_Dunia_altarDi === 'function' ? LF_Dunia_altarDi(id) : null;
  if (id === LF_Dunia_ALTAR.regionId) {
    if (Story.runes.length < 3 && Story.chapter < 3) return 'rune_incomplete';
    if (LF_Dunia_siapSummon.has(LF_Dunia_ALTAR.id) && !LF_Dunia_kalah.has(LF_Dunia_ALTAR.boss.id)) return 'summon_ready';
  } else if (a && LF_Dunia_siapSummon.has(a.id) && !LF_Dunia_kalah.has(a.boss.id)) {
    return 'kembali';
  }
  return LF_Transisi_dikunjungi.has(id) ? 'kembali' : 'first_enter';
}

// Kartu jurnal: tidak menghentikan permainan
let LF_Transisi_timerKartu = 0;
function LF_Transisi_kartu(id, kondisi) {
  const n = LF_Transisi_NASKAH[id];
  if (!n || !n[kondisi]) return;
  const el = LF_Transisi_el('lf-jurnal-kartu');
  LF_Transisi_el('lf-jurnal-judul').textContent = `${n.judul} · Babak ${Story.chapter}`;
  LF_Transisi_el('lf-jurnal-lore').textContent = n.lore;
  LF_Transisi_el('lf-jurnal-isi').textContent = n[kondisi];
  el.hidden = false;
  clearTimeout(LF_Transisi_timerKartu);
  LF_Transisi_timerKartu = setTimeout(() => { el.hidden = true; }, 7000);
}
LF_Transisi_el('lf-jurnal-tutup').onclick = (e) => { e.currentTarget.blur(); LF_Transisi_el('lf-jurnal-kartu').hidden = true; };

window.addEventListener('lf:region_transition_start', (e) => {
  const id = e.detail.toRegionId, n = LF_Transisi_NASKAH[id];
  LF_Transisi_el('lf-jurnal-kartu').hidden = true;
  if (!n) return;
  LF_Transisi_el('lf-transisi-nama').textContent = n.judul;
  LF_Transisi_el('lf-transisi-babak').textContent = `Babak ${Story.chapter}`;
  LF_Transisi_el('lf-transisi-lore').textContent = n.lore;
  LF_Transisi_el('lf-transisi-catatan').textContent = n[LF_Transisi_kondisi(id)] || '';
  LF_Transisi_state.min = 4000;
});
window.addEventListener('lf:region_transition_end', (e) => LF_Transisi_tandai(e.detail.regionId));

window.addEventListener('lf:gate_interact_attempt', (e) => {
  if (!e.detail.unlocked) LF_Transisi_kartu(e.detail.toRegionId, 'gate_locked');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#btn-respawn') || player.hp > 0) return;
  setTimeout(() => LF_Transisi_kartu(LF_Dunia_wilayahKini, 'respawn'), 0);
}, true);

// Wilayah awal tidak lewat layar transisi: sapa saat pemain pertama kali bebas bergerak
const LF_Transisi_sapaAwal = setInterval(() => {
  const id = 'region_1_hutan';
  if (LF_Transisi_dikunjungi.has(id)) return clearInterval(LF_Transisi_sapaAwal);
  if (gameState !== 'playing' || LF_Dunia_wilayahKini !== id || Dialogue.active ||
      LF_Transisi_aktif() || LF_Karakter_terkunci()) return;
  clearInterval(LF_Transisi_sapaAwal);
  LF_Transisi_kartu(id, 'first_enter');
  LF_Transisi_tandai(id);
}, 1000);
