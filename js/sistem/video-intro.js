'use strict';

// Video intro (pra-terbangun): tombol Mulai -> video -> intro_wake
const LF_VideoIntro_SUMBER = ['assets/video/intro.mp4']; // tambahkan 'assets/video/intro.webm' bila ada
// Isi sesuai VO: [detikMulai, detikSelesai, 'teks']. Kosong = tombol Teks disembunyikan.
const LF_VideoIntro_CAPTION = [];
const LF_VideoIntro_JEDA_TOMBOL = 1500; // ms sebelum Esc/Space berlaku
const LF_VideoIntro_BATAS_MACET = 10;   // detik tanpa kemajuan -> lanjut tanpa video

const LF_VideoIntro_state = { aktif: false, lanjut: null, sumber: 0, mulai: 0, macet: 0, posisi: 0, timer: 0, diblokir: false, redam: false, teks: true };

function LF_VideoIntro_el(id) { return document.getElementById('lf-videointro' + (id ? '-' + id : '')); }

function LF_VideoIntro_putar(lanjut) {
  const s = LF_VideoIntro_state;
  if (s.aktif) return;
  const root = LF_VideoIntro_el(), video = LF_VideoIntro_el('video');
  if (!root || !video) { lanjut(); return; }
  Object.assign(s, { aktif: true, lanjut, sumber: 0, mulai: performance.now(), macet: 0, posisi: 0, diblokir: false });
  if (document.activeElement) document.activeElement.blur();
  s.redam = !SFX.muted;
  if (s.redam) SFX.toggleMute(); // redam SFX dunia selama video
  window.dispatchEvent(new CustomEvent('lf:intro_control_lock', { detail: { locked: true } }));
  root.hidden = false;
  root.classList.remove('keluar');
  LF_VideoIntro_el('cc').hidden = LF_VideoIntro_CAPTION.length === 0;
  LF_VideoIntro_el('suara').hidden = true;
  video.muted = !s.redam; // hormati pengaturan suara pemain
  if (video.muted) LF_VideoIntro_el('suara').hidden = false;
  s.timer = setInterval(LF_VideoIntro_awasi, 1000);
  LF_VideoIntro_muat();
}

function LF_VideoIntro_muat() {
  const video = LF_VideoIntro_el('video');
  video.src = LF_VideoIntro_SUMBER[LF_VideoIntro_state.sumber];
  LF_VideoIntro_coba();
}

function LF_VideoIntro_coba() {
  const video = LF_VideoIntro_el('video');
  const janji = video.play();
  if (!janji) return;
  janji.catch((err) => {
    if (!LF_VideoIntro_state.aktif || err.name !== 'NotAllowedError') return; // file rusak ditangani onerror
    LF_VideoIntro_el('suara').hidden = false;
    if (!video.muted) { video.muted = true; LF_VideoIntro_coba(); }
    else LF_VideoIntro_state.diblokir = true; // tunggu ketukan pemain
  });
}

function LF_VideoIntro_awasi() {
  const s = LF_VideoIntro_state, video = LF_VideoIntro_el('video');
  if (s.diblokir || document.hidden) return;
  s.macet = video.currentTime > s.posisi ? 0 : s.macet + 1;
  s.posisi = video.currentTime;
  if (s.macet >= LF_VideoIntro_BATAS_MACET) LF_VideoIntro_selesai('gagal');
}

// alasan: 'tamat' | 'lewati' | 'gagal'
function LF_VideoIntro_selesai(alasan) {
  const s = LF_VideoIntro_state;
  if (!s.aktif) return;
  s.aktif = false;
  clearInterval(s.timer);
  const root = LF_VideoIntro_el(), video = LF_VideoIntro_el('video');
  video.pause();
  root.classList.add('keluar');
  setTimeout(() => {
    if (s.aktif) return;
    root.hidden = true;
    video.removeAttribute('src');
    video.load();
  }, 600);
  if (s.redam) SFX.toggleMute();
  s.lanjut(); // -> intro_wake
  // lf:intro_skip baru diproses setelah prolog aktif, lalu berujung ke lf:intro_finished
  if (alasan === 'lewati') window.dispatchEvent(new CustomEvent('lf:intro_skip'));
}

(function LF_VideoIntro_pasang() {
  const s = LF_VideoIntro_state, video = LF_VideoIntro_el('video');
  if (!video) return;
  video.addEventListener('ended', () => LF_VideoIntro_selesai('tamat'));
  video.addEventListener('error', () => {
    if (!s.aktif) return;
    if (++s.sumber < LF_VideoIntro_SUMBER.length) LF_VideoIntro_muat();
    else LF_VideoIntro_selesai('gagal');
  });
  video.addEventListener('timeupdate', () => {
    const t = video.currentTime;
    const baris = s.teks && LF_VideoIntro_CAPTION.find(c => t >= c[0] && t < c[1]);
    LF_VideoIntro_el('caption').textContent = baris ? baris[2] : '';
  });
  LF_VideoIntro_el('lewati').onclick = () => LF_VideoIntro_selesai('lewati');
  LF_VideoIntro_el('suara').onclick = () => {
    LF_VideoIntro_el('suara').hidden = true;
    s.diblokir = false;
    s.posisi = s.macet = 0;
    video.muted = false;
    video.currentTime = 0;
    LF_VideoIntro_coba();
  };
  LF_VideoIntro_el('cc').onclick = () => {
    s.teks = !s.teks;
    LF_VideoIntro_el('cc').textContent = s.teks ? 'Teks: ON' : 'Teks: OFF';
    if (!s.teks) LF_VideoIntro_el('caption').textContent = '';
  };
  // Fase capture: tombol tidak tembus ke game selama video
  window.addEventListener('keydown', (e) => {
    if (!s.aktif) return;
    e.stopImmediatePropagation();
    if (e.key === 'Tab' || e.key === 'Enter') return; // navigasi tombol overlay tetap jalan
    e.preventDefault();
    if ((e.key === 'Escape' || e.key === ' ') && !e.repeat && performance.now() - s.mulai > LF_VideoIntro_JEDA_TOMBOL) {
      LF_VideoIntro_selesai('lewati');
    }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (s.aktif && !document.hidden && !s.diblokir) LF_VideoIntro_coba();
  });
})();
