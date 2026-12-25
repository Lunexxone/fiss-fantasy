'use strict';

// NPC pertama: Penjaga Bara Tua. Nama tampilan dibuat berbeda dari pemain ('RAKA')
// supaya potret & suara ketikan tidak bentrok. Ganti di sini bila ingin nama lain
// (jangan lupa ubah juga name di js/karakter/npc.js dan potret di cerita/dialog.js).
const RAKA_NPC = 'RAKA TUA';
function interactRaka() {
  const d = LF_Cerita_state.done;
  Story.rakaMet = true;
  LF_Cerita_bicara(d.jejak ? 'quest_bara_usai' : 'quest_bara_ingat');
}
