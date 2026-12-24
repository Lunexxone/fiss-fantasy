'use strict';

// === Layar perpindahan wilayah ===
const LF_Transisi_MIN_MS = 1400; // lama tampil minimum agar tidak berkedip
const LF_Transisi_PUDAR_MS = 350; // samakan dengan css/transisi.css
const LF_Transisi_state = { aktif: false, mulai: 0 };
const LF_Transisi_el = (id) => document.getElementById(id);
const LF_Transisi_tunggu = (ms) => new Promise(r => setTimeout(r, ms));
const LF_Transisi_aktif = () => LF_Transisi_state.aktif;

// Selesai setelah layar menutup penuh, sehingga aman membongkar dunia
function LF_Transisi_mulai(nama, lore) {
  LF_Transisi_state.aktif = true;
  LF_Transisi_state.mulai = performance.now();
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
  await LF_Transisi_tunggu(Math.max(0, LF_Transisi_MIN_MS - (performance.now() - LF_Transisi_state.mulai)));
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
  LF_Transisi_el('lf-transisi-galat').hidden = false;
  LF_Transisi_el('lf-transisi-kembali').hidden = !bisaKembali;
  return new Promise(selesai => {
    const pilih = (hasil) => () => {
      el.classList.remove('gagal');
      LF_Transisi_el('lf-transisi-galat').hidden = true;
      selesai(hasil);
    };
    LF_Transisi_el('lf-transisi-ulang').onclick = pilih('ulang');
    LF_Transisi_el('lf-transisi-kembali').onclick = pilih('kembali');
  });
}
