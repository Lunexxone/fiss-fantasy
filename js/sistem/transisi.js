'use strict';

// === Layar perpindahan wilayah ===
const LF_Transisi_MIN_MS = 1400; // lama tampil minimum agar tidak berkedip
const LF_Transisi_PUDAR_MS = 350; // samakan dengan css/transisi.css
const LF_Transisi_state = { aktif: false, mulai: 0, min: LF_Transisi_MIN_MS, lewati: false };
const LF_Transisi_el = (id) => document.getElementById(id);
const LF_Transisi_tunggu = (ms) => new Promise(r => setTimeout(r, ms));
const LF_Transisi_aktif = () => LF_Transisi_state.aktif;

// Selesai setelah layar menutup penuh, sehingga aman membongkar dunia
function LF_Transisi_mulai(nama, lore) {
  LF_Transisi_state.aktif = true;
  LF_Transisi_state.mulai = performance.now();
  LF_Transisi_state.min = LF_Transisi_MIN_MS;
  LF_Transisi_state.lewati = false;
  LF_Transisi_el('lf-transisi-babak').textContent = '';
  LF_Transisi_el('lf-transisi-catatan').textContent = '';
  LF_Transisi_el('lf-transisi-lewati').hidden = false;
  const el = LF_Transisi_el('lf-transisi');
  LF_Transisi_el('lf-transisi-nama').textContent = nama;
  LF_Transisi_el('lf-transisi-lore').textContent = lore;
  LF_Transisi_el('lf-transisi-galat').hidden = true;
  el.hidden = false;
  void el.offsetWidth; // paksa reflow agar fade-in berjalan
  el.classList.add('tampil');
  if (document.pointerLockElement) document.exitPointerLock();
  return LF_Transisi_tunggu(LF_Transisi_PUDAR_MS + 50);
}

async function LF_Transisi_selesai() {
  // Lewati hanya memotong waktu baca; wilayah sudah selesai dimuat saat fungsi ini dipanggil
  while (!LF_Transisi_state.lewati && performance.now() - LF_Transisi_state.mulai < LF_Transisi_state.min) {
    await LF_Transisi_tunggu(50);
  }
  const el = LF_Transisi_el('lf-transisi');
  el.classList.remove('tampil');
  await LF_Transisi_tunggu(LF_Transisi_PUDAR_MS);
  el.hidden = true;
  LF_Transisi_state.aktif = false;
}

// Menampilkan pesan gagal; hasil: 'ulang' atau 'kembali'
function LF_Transisi_gagal(pesan, bisaKembali) {
  LF_Transisi_state.aktif = true;
  const el = LF_Transisi_el('lf-transisi');
  el.hidden = false;
  el.classList.add('tampil', 'gagal');
  LF_Transisi_el('lf-transisi-pesan').textContent = pesan;
  LF_Transisi_el('lf-transisi-lewati').hidden = true;
  LF_Transisi_el('lf-transisi-catatan').textContent =
    typeof LF_Transisi_LOAD_ERROR === 'string' ? LF_Transisi_LOAD_ERROR : '';
  LF_Transisi_el('lf-transisi-galat').hidden = false;
  LF_Transisi_el('lf-transisi-kembali').hidden = !bisaKembali;
  return new Promise(selesai => {
    let sisa = 10, timer = 0;
    const tombol = LF_Transisi_el('lf-transisi-kembali');
    tombol.textContent = 'Kembali';
    const pilih = (hasil) => () => {
      clearInterval(timer);
      LF_Transisi_el('lf-transisi-lewati').hidden = false;
      el.classList.remove('gagal');
      LF_Transisi_el('lf-transisi-galat').hidden = true;
      selesai(hasil);
    };
    LF_Transisi_el('lf-transisi-ulang').onclick = pilih('ulang');
    tombol.onclick = pilih('kembali');
    // Fallback otomatis: hanya bila ada wilayah asal, agar tidak mengulang tanpa henti
    if (bisaKembali) timer = setInterval(() => {
      tombol.textContent = `Kembali (${--sisa})`;
      if (sisa <= 0) pilih('kembali')();
    }, 1000);
  });
}

function LF_Transisi_lewati() {
  if (LF_Transisi_state.aktif) LF_Transisi_state.lewati = true;
}
LF_Transisi_el('lf-transisi-lewati').onclick = LF_Transisi_lewati;
window.addEventListener('keydown', (e) => {
  if (LF_Transisi_state.aktif && !e.repeat && ['Escape', 'Enter', ' '].includes(e.key)) LF_Transisi_lewati();
});
