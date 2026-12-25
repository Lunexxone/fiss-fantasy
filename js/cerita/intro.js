'use strict';

// Prolog: intro_wake -> raka_bubble -> quest_open -> free_roam (+ lewati prolog)
function LF_Cerita_baris0(key) { return LF_Cerita_NASKAH[key].map(([speaker, text]) => ({ speaker, text })); }
const LF_Cerita_MONOLOG = LF_Cerita_baris0('intro_wake');
const LF_Cerita_SAPAAN = LF_Cerita_NASKAH.raka_auto_bubble;
const LF_Cerita_JUDUL_MISI = 'Bara yang Belum Padam';
const LF_Cerita_BATAS_BUBBLE = 15; // detik; bubble tidak pernah menahan pemain selamanya

const LF_Cerita_bubble = (() => {
  const el = document.createElement('div');
  el.id = 'lf-cerita-bubble';
  el.className = 'interactive';
  el.innerHTML = '<div class="lf-cerita-nama">Raka Tua</div><p></p><div class="lf-cerita-opsi"></div>';
  document.getElementById('ui-layer').appendChild(el);
  [['pertama', LF_Cerita_NASKAH.quest_bara_opsi_pertama], ['sekitar', LF_Cerita_NASKAH.quest_bara_opsi_sekitar]]
    .forEach(([kunci, label], i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'voxel-btn ' + (i ? 'secondary' : 'accent');
      btn.textContent = `${i + 1}. ${label}`;
      btn.onclick = () => { SFX.pickup(); LF_Cerita_Intro.pilih(kunci); };
      el.querySelector('.lf-cerita-opsi').appendChild(btn);
    });
  return el;
})();

const LF_Cerita_Intro = {
  fase: null, // null | 'intro_wake' | 'raka_bubble' | 'quest_open' | 'free_roam'
  waktu: 0,
  monologSelesai: false,
  baraSiap: false,

  masuk(fase) {
    if (this.fase === fase) return;
    this.fase = fase;
    this.waktu = 0;
    document.body.classList.toggle('lf-prolog', fase === 'intro_wake');
    LF_Cerita_bubble.classList.toggle('show', fase === 'raka_bubble');
    window.dispatchEvent(new CustomEvent('lf:intro_phase_changed', { detail: { phase: fase } }));
    if (fase === 'intro_wake') this.kunci(true);
    if (fase === 'quest_open') this.bukaMisi();
    if (fase === 'free_roam') this.kunci(false);
  },

  kunci(locked) {
    window.dispatchEvent(new CustomEvent('lf:intro_control_lock', { detail: { locked } }));
  },

  mulai() {
    this.fase = null;
    this.monologSelesai = false;
    this.baraSiap = false;
    LF_Cerita_mulaiReboot(false);
    showChapterBanner('BABAK 1', 'TEPI BARA');
    this.masuk('intro_wake');
    SFX.desisBara();
    Dialogue.start(LF_Cerita_MONOLOG, () => { this.monologSelesai = true; this.cekBangun(); });
  },

  cekBangun() {
    if (this.fase === 'intro_wake' && this.monologSelesai && this.baraSiap) this.masuk('raka_bubble');
  },

  pilih(kunci) {
    if (this.fase !== 'raka_bubble') return;
    if (kunci === 'pertama') {
      LF_Cerita_bubble.classList.remove('show');
      Dialogue.start(LF_Cerita_baris0('quest_bara_jawab'), () => this.masuk('quest_open'));
    } else {
      this.masuk('quest_open');
    }
  },

  bukaMisi() {
    Story.addClue(`Misi "${LF_Cerita_JUDUL_MISI}": periksa jejak di tepi barat.`);
    showChapterBanner('MISI BARU', LF_Cerita_JUDUL_MISI.toUpperCase());
    SFX.chime();
  },

  selesai() {
    if (this.fase === 'free_roam') return;
    this.masuk('free_roam');
    window.dispatchEvent(new CustomEvent('lf:intro_finished'));
    saveGame(true);
  },

  lewati() {
    if (!this.fase || this.fase === 'free_roam') return;
    if (Dialogue.active) {
      Dialogue.queue = [];
      Dialogue.onComplete = null;
      Dialogue.close();
    }
    this.masuk('quest_open');
    this.selesai();
  },

  // Dipakai tombol Lanjutkan: save lama tidak memutar prolog lagi
  lanjutkan() {
    this.fase = null;
    LF_Cerita_mulaiReboot(true);
    this.masuk('free_roam');
  }
};

function LF_Cerita_update(dt) {
  const intro = LF_Cerita_Intro;
  if (gameState !== 'playing') return;
  if (!Dialogue.active && !modalOpen()) intro.waktu += dt;

  if (intro.fase === 'quest_open' && !Dialogue.active && intro.waktu > 1.2) intro.selesai();
  if (intro.fase !== 'raka_bubble') return;

  // Mencoba bergerak = "periksa sekitar dulu"
  if (!Dialogue.active && !modalOpen() && (getMoveInputVector().len > 0 || intro.waktu > LF_Cerita_BATAS_BUBBLE)) {
    intro.pilih('sekitar');
    intro.selesai();
    return;
  }

  const teks = LF_Cerita_bubble.querySelector('p');
  const n = Math.min(LF_Cerita_SAPAAN.length, Math.floor(intro.waktu / 0.028));
  if (teks.textContent.length !== n) {
    teks.textContent = LF_Cerita_SAPAAN.slice(0, n);
    if (n % 3 === 0) SFX.type(RAKA_NPC);
  }
}

// Jurnal: status dibaca dari Story, jadi format save tidak berubah
function LF_Cerita_renderJurnal(wrap) {
  if (LF_Cerita_Intro.fase !== 'quest_open' && LF_Cerita_Intro.fase !== 'free_roam') return;
  const d = LF_Cerita_state.done;
  const baris = [[d.jejak, 'Segel I: jejak Tepi Bara'], [d.penjaga, 'Segel II: Penjaga Lembah'],
    [d.gema, 'Segel III: Gema Retak'], [LF_Cerita_state.akhir, 'Tentukan nasib Inti Retakan']];
  const div = document.createElement('div');
  div.className = 'journal-entry lf-cerita-misi';
  div.innerHTML = `<strong>${LF_Cerita_JUDUL_MISI}</strong><ul>${baris
    .map(([ok, nama]) => `<li class="${ok ? 'ok' : ''}">${ok ? '■' : '□'} ${nama}</li>`).join('')}</ul>`;
  wrap.prepend(div);
}

window.addEventListener('lf:checkpoint_ready', () => {
  LF_Cerita_Intro.baraSiap = true;
  SFX.chimeCheckpoint();
  LF_Cerita_Intro.cekBangun();
});
window.addEventListener('lf:intro_skip', () => LF_Cerita_Intro.lewati());
window.addEventListener('lf:raka_prompt_state', (e) => {
  document.body.classList.toggle('lf-dekat-raka', !!e.detail.near);
});

window.addEventListener('keydown', (e) => {
  if (LF_Cerita_Intro.fase !== 'raka_bubble' || Dialogue.active || modalOpen() || e.repeat) return;
  if (e.key === '1') LF_Cerita_Intro.pilih('pertama');
  if (e.key === '2') LF_Cerita_Intro.pilih('sekitar');
});
