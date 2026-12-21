'use strict';

function triggerChapter2() {
  Story.chapter = 2;
  Story.questId = 'talk_kira';
  setChapterLighting(2);
  Story.updateHUD();
  showChapterBanner('BABAK 2', 'GEMA SENJA');
  SFX.chime();
  toast('Langit berubah menjadi senja oranye!');
  saveGame(true);
}

function triggerChapter3Boss() {
  Story.chapter = 3;
  Story.questId = 'defeat_boss';
  setChapterLighting(3);
  Story.updateHUD();
  showChapterBanner('BABAK 3', 'JANTUNG ANOMALI');
  SFX.slam();

  const boss = spawnEnemy('boss', 0, -13.5);
  document.getElementById('boss-bar-wrap').classList.add('show');

  Dialogue.start([
    { speaker: 'GOLEM ANOMALI', text: 'KRZZZT... PENGGANGGU ALTAR... KEMBALIKAN BALOK INTI!' },
    { speaker: 'RAKA', text: 'Itulah sumber gema anomali! Ayo akhiri malam ini!' }
  ], () => {
    saveGame(true);
  }, { x: boss.x, z: boss.z, zoom: 11.8 });
}
