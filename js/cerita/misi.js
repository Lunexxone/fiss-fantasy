'use strict';

// Quest / Story State
const Story = {
  chapter: 1,
  questId: 'talk_bima',
  rushersKilled: 0,
  coresCollected: 0,
  runes: [],
  rakaMet: false,
  bossDefeated: false,
  bimaBonusGiven: false,
  kiraBonusGiven: false,
  clues: ['Terbangun di Tepi Bara. Ingatanmu pecah.'],
  updateHUD() { LF_Cerita_hud(); },
  addClue(text) {
    if (!this.clues.includes(text)) {
      this.clues.push(text);
      toast('Petunjuk baru dicatat di Jurnal!');
    }
  }
};

function showChapterBanner(sub, main) {
  const el = document.getElementById('chapter-banner');
  document.getElementById('banner-sub').textContent = sub;
  document.getElementById('banner-main').textContent = main;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function interactNPC(npc) {
  if (npc.id === 'raka') return interactRaka(npc);
  Dialogue.start([{ speaker: npc.id === 'bima' ? 'TETUA BIMA' : 'KIRA', text: 'Ingatanku juga kabur... Bicaralah dengan Raka Tua di dekat bara.' }]);
}
